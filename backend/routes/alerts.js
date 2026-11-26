import express from 'express';
import { prisma } from '../prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// ========================================================
// POST: Subscribe / Toggle Alert (BACK_IN_STOCK or PRICE_DROP)
// POST /api/alerts/subscribe
// ========================================================
router.post('/subscribe', protect, async (req, res) => {
  try {
    const { productId, alertType = 'PRICE_DROP', targetPrice } = req.body;

    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required.' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const existingAlert = await prisma.productAlert.findUnique({
      where: {
        userId_productId_alertType: {
          userId: req.user.id,
          productId,
          alertType,
        },
      },
    });

    if (existingAlert) {
      // Toggle off / delete if already active
      await prisma.productAlert.delete({
        where: { id: existingAlert.id },
      });
      return res.json({
        success: true,
        isSubscribed: false,
        message: `Alert cancelled for ${product.name}.`,
      });
    }

    // Create new alert
    const alert = await prisma.productAlert.create({
      data: {
        userId: req.user.id,
        productId,
        alertType,
        targetPrice: targetPrice ? parseFloat(targetPrice) : null,
      },
    });

    // Confirmation notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title:
          alertType === 'BACK_IN_STOCK'
            ? 'Back-in-Stock Alert Set'
            : 'Price Drop Watch Activated',
        message:
          alertType === 'BACK_IN_STOCK'
            ? `We will alert you as soon as ${product.name} returns to warehouse inventory.`
            : `Tracking price drops for ${product.name}. You'll be notified of promotional discounts.`,
        type: 'ALERT',
        link: `/products/${productId}`,
      },
    }).catch(() => {});

    res.json({
      success: true,
      isSubscribed: true,
      alert,
      message:
        alertType === 'BACK_IN_STOCK'
          ? `Alert set! You'll be notified when ${product.name} is back in stock.`
          : `Price tracker activated for ${product.name}!`,
    });
  } catch (err) {
    console.error('Error toggling alert:', err);
    res.status(500).json({ error: 'Failed to set product alert.' });
  }
});

// ========================================================
// GET: My active alerts
// GET /api/alerts/my
// ========================================================
router.get('/my', protect, async (req, res) => {
  try {
    const alerts = await prisma.productAlert.findMany({
      where: { userId: req.user.id, isActive: true },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            images: true,
            category: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(alerts);
  } catch (err) {
    console.error('Error fetching alerts:', err);
    res.status(500).json({ error: 'Failed to fetch alert subscriptions.' });
  }
});

// ========================================================
// GET: User Notifications
// GET /api/alerts/notifications
// ========================================================
router.get('/notifications', protect, async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

// ========================================================
// PUT: Mark notification read
// PUT /api/alerts/notifications/:id/read
// ========================================================
router.put('/notifications/:id/read', protect, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

// ========================================================
// PUT: Mark all notifications read
// PUT /api/alerts/notifications/read-all
// ========================================================
router.put('/notifications/read-all', protect, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark all as read.' });
  }
});

// ========================================================
// GET: Waitlist & Alert Status for a Product
// GET /api/alerts/status/:productId
// ========================================================
router.get('/status/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    let userId = null;

    // Optional user authentication token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'luxe_jwt_secret_development_only');
        userId = decoded.id;
      } catch {}
    }

    const waitlistCount = await prisma.productAlert.count({
      where: { productId, alertType: 'BACK_IN_STOCK', isActive: true },
    });

    let isWaitlisted = false;
    if (userId) {
      const userAlert = await prisma.productAlert.findFirst({
        where: { userId, productId, alertType: 'BACK_IN_STOCK', isActive: true },
      });
      isWaitlisted = !!userAlert;
    }

    res.json({
      productId,
      isWaitlisted,
      waitlistCount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================================
// POST: Trigger Back-in-Stock Notifications (When Restocked)
// POST /api/alerts/restock-trigger
// ========================================================
router.post('/restock-trigger', protect, async (req, res) => {
  try {
    const { productId, currentStock } = req.body;
    if (!productId) return res.status(400).json({ error: 'Product ID required' });

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });

    // Find all waitlisted users
    const subscribers = await prisma.productAlert.findMany({
      where: { productId, alertType: 'BACK_IN_STOCK', isActive: true },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (subscribers.length === 0) {
      return res.json({ success: true, notifiedCount: 0, message: 'No waitlisted clients for this piece' });
    }

    // Create notifications for each subscriber
    for (const sub of subscribers) {
      await prisma.notification.create({
        data: {
          userId: sub.userId,
          title: `Back in Stock: ${product.name}`,
          message: `Your waitlisted luxury piece "${product.name}" has returned to inventory (${currentStock || 'Limited'} units available). Secure yours before it sells out again.`,
          type: 'ALERT',
          link: `/products/${product.id}`,
        },
      }).catch(() => {});
    }

    // Deactivate waitlist alerts to prevent duplicate triggers
    await prisma.productAlert.updateMany({
      where: { productId, alertType: 'BACK_IN_STOCK', isActive: true },
      data: { isActive: false },
    });

    res.json({
      success: true,
      notifiedCount: subscribers.length,
      message: `Dispatched restock alerts to ${subscribers.length} waitlisted clients!`,
    });
  } catch (err) {
    console.error('Error triggering restock alerts:', err);
    res.status(500).json({ error: err.message });
  }
});

// ========================================================
// POST: Create notification / Dispatch alert
// POST /api/alerts
// ========================================================
router.post('/', protect, async (req, res) => {
  try {
    const { title, message, type = 'ORDER', orderId } = req.body;
    const notification = await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: title || 'Official Document Dispatched',
        message: message || 'Document has been dispatched to your email.',
        type: type || 'ORDER',
        link: orderId ? `/orders/${orderId}` : null,
      },
    });
    res.status(201).json({ success: true, notification });
  } catch (err) {
    console.error('Error creating notification:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
