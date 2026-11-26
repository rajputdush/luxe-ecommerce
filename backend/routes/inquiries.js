import express from 'express';
import { prisma } from '../prisma.js';
import { protect, sellerOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// ========================================================
// BUYER: Create a new inquiry to a merchant
// POST /api/inquiries
// ========================================================
router.post('/', protect, async (req, res) => {
  try {
    const { merchantId, subject, message, productId, orderId } = req.body;

    if (!merchantId || !subject || !message) {
      return res.status(400).json({ error: 'Merchant ID, subject, and message are required.' });
    }

    const merchant = await prisma.merchant.findUnique({
      where: { id: merchantId },
      include: { user: true },
    });

    if (!merchant) {
      return res.status(404).json({ error: 'Merchant not found.' });
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        userId: req.user.id,
        merchantId,
        productId: productId || null,
        orderId: orderId || null,
        subject,
        message,
        status: 'OPEN',
        messages: {
          create: {
            senderId: req.user.id,
            senderRole: req.user.role || 'CUSTOMER',
            senderName: req.user.name,
            content: message,
          },
        },
      },
      include: {
        messages: true,
        product: { select: { id: true, name: true, images: true, price: true } },
        merchant: { select: { id: true, businessName: true, logo: true } },
      },
    });

    // Notify Merchant
    if (merchant.userId) {
      await prisma.notification.create({
        data: {
          userId: merchant.userId,
          title: `New Inquiry from ${req.user.name}`,
          message: `Subject: ${subject} — "${message.slice(0, 80)}..."`,
          type: 'MESSAGE',
          link: '/seller?tab=messages',
        },
      }).catch(() => {});
    }

    res.status(201).json({ success: true, inquiry });
  } catch (err) {
    console.error('Error creating inquiry:', err);
    res.status(500).json({ error: 'Failed to create inquiry.' });
  }
});

// ========================================================
// BUYER: Get all inquiries initiated by logged-in user
// GET /api/inquiries/my
// ========================================================
router.get('/my', protect, async (req, res) => {
  try {
    const inquiries = await prisma.inquiry.findMany({
      where: { userId: req.user.id },
      include: {
        merchant: { select: { id: true, businessName: true, logo: true } },
        product: { select: { id: true, name: true, images: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(inquiries);
  } catch (err) {
    console.error('Error fetching user inquiries:', err);
    res.status(500).json({ error: 'Failed to fetch inquiries.' });
  }
});

// ========================================================
// SELLER: Get all inquiries received by the logged-in merchant
// GET /api/inquiries/merchant
// ========================================================
router.get('/merchant', protect, sellerOrAdmin, async (req, res) => {
  try {
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.user.id },
    });

    if (!merchant && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'No active merchant profile associated with account.' });
    }

    const where = req.user.role === 'ADMIN' && !merchant ? {} : { merchantId: merchant.id };

    const inquiries = await prisma.inquiry.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
        product: { select: { id: true, name: true, images: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(inquiries);
  } catch (err) {
    console.error('Error fetching merchant inquiries:', err);
    res.status(500).json({ error: 'Failed to fetch merchant inquiries.' });
  }
});

// ========================================================
// BOTH: Send a reply inside an inquiry thread
// POST /api/inquiries/:id/reply
// ========================================================
router.post('/:id/reply', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Reply content cannot be empty.' });
    }

    const inquiry = await prisma.inquiry.findUnique({
      where: { id },
      include: { merchant: true, user: true },
    });

    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }

    const isCustomer = inquiry.userId === req.user.id;
    const isSeller = inquiry.merchant.userId === req.user.id || req.user.role === 'ADMIN';

    if (!isCustomer && !isSeller) {
      return res.status(403).json({ error: 'Not authorized to reply to this inquiry.' });
    }

    const senderRole = isSeller ? 'SELLER' : 'CUSTOMER';
    const newStatus = isSeller ? 'REPLIED' : 'OPEN';

    const [newMessage, updatedInquiry] = await prisma.$transaction([
      prisma.inquiryMessage.create({
        data: {
          inquiryId: id,
          senderId: req.user.id,
          senderRole,
          senderName: isSeller ? inquiry.merchant.businessName : req.user.name,
          content: content.trim(),
        },
      }),
      prisma.inquiry.update({
        where: { id },
        data: { status: newStatus, updatedAt: new Date() },
      }),
    ]);

    // Send notification to the opposite party
    const targetUserId = isSeller ? inquiry.userId : inquiry.merchant.userId;
    if (targetUserId) {
      await prisma.notification.create({
        data: {
          userId: targetUserId,
          title: isSeller
            ? `Response from ${inquiry.merchant.businessName}`
            : `Client Reply on: ${inquiry.subject}`,
          message: content.trim().slice(0, 100),
          type: 'MESSAGE',
          link: isSeller
            ? '/profile?tab=messages'
            : '/seller?tab=messages',
        },
      }).catch(() => {});
    }

    res.json({ success: true, message: newMessage, status: newStatus });
  } catch (err) {
    console.error('Error replying to inquiry:', err);
    res.status(500).json({ error: 'Failed to post reply.' });
  }
});

export default router;
