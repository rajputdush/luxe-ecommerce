import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import prisma from './prisma.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import merchantRoutes from './routes/merchants.js';
import uploadRoutes from './routes/upload.js';
import checkoutRoutes from './routes/checkout.js';
import logisticsRoutes from './routes/logistics.js';
import inquiriesRoutes from './routes/inquiries.js';
import qaRoutes from './routes/qa.js';
import walletRoutes from './routes/wallet.js';
import alertsRoutes from './routes/alerts.js';
import returnsRoutes from './routes/returns.js';
import couponsRoutes from './routes/coupons.js';
import wishlistRoutes from './routes/wishlist.js';

dotenv.config();

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET is required when NODE_ENV=production');
  process.exit(1);
}

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/merchants', merchantRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/logistics', logisticsRoutes);
app.use('/api/inquiries', inquiriesRoutes);
app.use('/api/qa', qaRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/returns', returnsRoutes);
app.use('/api/coupons', couponsRoutes);
app.use('/api/wishlist', wishlistRoutes);

// Health check
app.get('/api/health', (req, res) =>
  res.json({
    status: 'OK',
    database: 'PostgreSQL (Prisma)',
    architecture: 'Multi-Seller Marketplace',
    timestamp: new Date().toISOString(),
  })
);

// Connect DB & start server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();
    console.log('✅ PostgreSQL connected via Prisma ORM');
    const server = app.listen(PORT, () => console.log(`🚀 LUXE Marketplace Server running on port ${PORT}`));
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Run: fuser -k ${PORT}/tcp or lsof -ti:${PORT} | xargs kill -9`);
        process.exit(1);
      } else {
        console.error('❌ Server listener error:', err);
      }
    });
  } catch (err) {
    console.error('❌ Database connection error:', err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
