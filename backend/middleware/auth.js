import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';

export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'luxe_jwt_secret_development_only');
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { merchant: true, courier: true },
    });
    if (!user) return res.status(401).json({ message: 'User not found' });

    const safeUser = { ...user };
    delete safeUser.password;
    req.user = safeUser;
    next();
  } catch {
    res.status(401).json({ message: 'Not authorized, token invalid' });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

export const blockUnapprovedSeller = (req, res, next) => {
  if (req.user?.role === 'SELLER' && req.user.merchant?.status !== 'APPROVED') {
    return res.status(403).json({
      code: 'SELLER_PENDING_APPROVAL',
      message: 'Your seller account must be approved before uploading seller media.',
    });
  }
  next();
};

export const sellerOrAdmin = (req, res, next) => {
  if (req.user?.role !== 'SELLER' && req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Seller or Admin access required' });
  }
  if (req.user.role === 'SELLER' && req.user.merchant?.status !== 'APPROVED') {
    return res.status(403).json({
      code: 'SELLER_PENDING_APPROVAL',
      message: 'Your seller account must be approved before you can publish products or upload product images.',
    });
  }
  next();
};
