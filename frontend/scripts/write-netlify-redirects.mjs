import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(scriptDir, '../dist');
const backendUrl = process.env.RAILWAY_BACKEND_URL?.replace(/\/+$/, '');

if (!backendUrl) {
  throw new Error('RAILWAY_BACKEND_URL must be set to the public Railway backend origin before building for Netlify.');
}

await mkdir(distDir, { recursive: true });
await writeFile(
  path.join(distDir, '_redirects'),
  [
    `/api/* ${backendUrl}/api/:splat 200`,
    `/uploads/* ${backendUrl}/uploads/:splat 200`,
    '/* /index.html 200',
    '',
  ].join('\n')
);
