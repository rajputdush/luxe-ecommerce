import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('A terminal is required to enter the admin password securely.');
  }

  return new Promise((resolve, reject) => {
    let password = '';
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Admin bootstrap cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          stdout.write('\n');
          resolve(password);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          password = password.slice(0, -1);
          continue;
        }
        password += character;
      }
    };

    const cleanup = () => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

    stdout.write(prompt);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function getCredentials() {
  const emailFromEnv = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const passwordFromEnv = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (emailFromEnv || passwordFromEnv) {
    if (!emailFromEnv || !passwordFromEnv) {
      throw new Error('Set both BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD, or leave both unset for secure prompts.');
    }
    return { email: emailFromEnv.trim().toLowerCase(), password: passwordFromEnv };
  }

  const input = readline.createInterface({ input: stdin, output: stdout });
  const email = (await input.question('First admin email: ')).trim().toLowerCase();
  input.close();
  const password = await readHidden('First admin password (input hidden): ');
  return { email, password };
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must point to the migrated target database.');

  const currentAdmin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } });
  if (currentAdmin) throw new Error('An admin already exists; bootstrap is one-time and will not modify existing data.');

  const { email, password } = await getCredentials();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid admin email address.');
  if (password.length < 12) throw new Error('Admin passwords must be at least 12 characters long.');

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const adminExists = await tx.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } });
    if (adminExists) throw new Error('An admin already exists; bootstrap is one-time and will not modify existing data.');

    const emailExists = await tx.user.findUnique({ where: { email }, select: { id: true } });
    if (emailExists) throw new Error('That email is already registered; bootstrap will not change the existing account.');

    await tx.user.create({ data: { name: 'Platform Administrator', email, password: passwordHash, role: 'ADMIN' } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  console.log('First administrator created. Store the credentials securely; this command will refuse to run again.');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
