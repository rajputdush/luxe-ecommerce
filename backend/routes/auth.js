import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import prisma from '../prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'luxe_jwt_secret_development_only', { expiresIn: '30d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'CUSTOMER' } = req.body;
    if (role && String(role).toUpperCase() !== 'CUSTOMER') {
      return res.status(400).json({ message: 'Use the dedicated seller application to register as a seller.' });
    }
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: 'CUSTOMER',
      },
      include: { merchant: true },
    });

    const safeUser = { ...user };
    delete safeUser.password;

    res.status(201).json({ user: safeUser, token: generateToken(user.id) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/register-seller - Dedicated seller onboarding & registration
router.post('/register-seller', async (req, res) => {
  try {
    const { name, email, password, businessName, description, logo } = req.body;
    if (!name || !email || !password || !businessName) {
      return res.status(400).json({ message: 'Owner name, email, password, and store name are required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered. Please login or use a different email.' });
    }

    const slug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const hashedPassword = await bcrypt.hash(password, 12);

    const userWithMerchant = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email: email.toLowerCase(),
          password: hashedPassword,
          role: 'SELLER',
        },
      });

      const merchant = await tx.merchant.create({
        data: {
          userId: user.id,
          businessName,
          slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
          description: description || '',
          logo: logo || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=120',
          status: 'PENDING',
          commissionRate: 10,
        },
      });

      return { ...user, merchant };
    });

    const safeUser = { ...userWithMerchant };
    delete safeUser.password;

    res.status(201).json({ user: safeUser, token: generateToken(safeUser.id) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { merchant: true, courier: true },
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const safeUser = { ...user };
    delete safeUser.password;

    res.json({ user: safeUser, token: generateToken(user.id) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        merchant: true,
        courier: true,
        addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
      },
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const safeUser = { ...user };
    delete safeUser.password;
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, phone, avatar, address } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(phone !== undefined && { phone }),
        ...(avatar !== undefined && { avatar }),
        ...(address && { address }),
      },
      include: {
        merchant: true,
        addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
      },
    });

    const safeUser = { ...updated };
    delete safeUser.password;

    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword },
    });

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/auth/account - Delete own account
router.delete('/account', protect, async (req, res) => {
  try {
    const { password } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Validate password before deletion
    if (password) {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Incorrect password confirmation' });
      }
    }

    await prisma.user.delete({ where: { id: req.user.id } });
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// CUSTOMER MULTIPLE ADDRESS MANAGEMENT
// ==========================================

// GET /api/auth/addresses - Get all user addresses
router.get('/addresses', protect, async (req, res) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json(addresses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/addresses - Add new address
router.post('/addresses', protect, async (req, res) => {
  try {
    const { label, fullName, phone, street, city, state, zipCode, country = 'US', isDefault } = req.body;
    if (!fullName || !phone || !street || !city || !state || !zipCode) {
      return res.status(400).json({ message: 'Full name, phone, street, city, state, and zip code are required' });
    }

    const count = await prisma.address.count({ where: { userId: req.user.id } });
    const shouldBeDefault = isDefault || count === 0;

    const address = await prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: req.user.id },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: req.user.id,
          label: label || 'Home',
          fullName,
          phone,
          street,
          city,
          state,
          zipCode,
          country,
          isDefault: shouldBeDefault,
        },
      });
    });

    res.status(201).json(address);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/addresses/:id - Update address
router.put('/addresses/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { label, fullName, phone, street, city, state, zipCode, country, isDefault } = req.body;

    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ message: 'Address not found' });

    const updated = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.address.updateMany({
          where: { userId: req.user.id },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id },
        data: {
          ...(label && { label }),
          ...(fullName && { fullName }),
          ...(phone && { phone }),
          ...(street && { street }),
          ...(city && { city }),
          ...(state && { state }),
          ...(zipCode && { zipCode }),
          ...(country && { country }),
          ...(isDefault !== undefined && { isDefault }),
        },
      });
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/auth/addresses/:id - Delete address
router.delete('/addresses/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ message: 'Address not found' });

    await prisma.address.delete({ where: { id } });

    // If deleted address was default, make the most recent remaining one default
    if (existing.isDefault) {
      const remaining = await prisma.address.findFirst({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
      });
      if (remaining) {
        await prisma.address.update({
          where: { id: remaining.id },
          data: { isDefault: true },
        });
      }
    }

    res.json({ message: 'Address deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/addresses/:id/default - Set address as default
router.put('/addresses/:id/default', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ message: 'Address not found' });

    await prisma.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
      await tx.address.update({
        where: { id },
        data: { isDefault: true },
      });
    });

    res.json({ message: 'Default address updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
