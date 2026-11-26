import express from 'express';
import { prisma } from '../prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// ========================================================
// PUBLIC: Get Q&A for a Product (with optional search)
// GET /api/qa/product/:productId
// ========================================================
router.get('/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { search } = req.query;

    const where = { productId };

    if (search && search.trim()) {
      where.question = { contains: search.trim(), mode: 'insensitive' };
    }

    const questions = await prisma.productQuestion.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        answers: {
          include: {
            user: { select: { id: true, name: true } },
            merchant: { select: { id: true, businessName: true, logo: true } },
          },
          orderBy: [{ upvotes: 'desc' }, { createdAt: 'desc' }],
        },
      },
      orderBy: [{ upvotes: 'desc' }, { createdAt: 'desc' }],
    });

    res.json(questions);
  } catch (err) {
    console.error('Error fetching product Q&A:', err);
    res.status(500).json({ error: 'Failed to fetch questions and answers.' });
  }
});

// ========================================================
// AUTHENTICATED: Ask a question about a product
// POST /api/qa/product/:productId
// ========================================================
router.post('/product/:productId', protect, async (req, res) => {
  try {
    const { productId } = req.params;
    const { question } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question text is required.' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { merchant: true },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const newQuestion = await prisma.productQuestion.create({
      data: {
        productId,
        userId: req.user.id,
        question: question.trim(),
        upvotes: 0,
      },
      include: {
        user: { select: { id: true, name: true } },
        answers: true,
      },
    });

    // Notify merchant about the new question
    if (product.merchant?.userId) {
      await prisma.notification.create({
        data: {
          userId: product.merchant.userId,
          title: `New Q&A on ${product.name}`,
          message: `Buyer asked: "${question.trim().slice(0, 90)}..."`,
          type: 'ALERT',
          link: `/products/${productId}#product-qa`,
        },
      }).catch(() => {});
    }

    res.status(201).json({ success: true, question: newQuestion });
  } catch (err) {
    console.error('Error posting question:', err);
    res.status(500).json({ error: 'Failed to post question.' });
  }
});

// ========================================================
// AUTHENTICATED: Submit an answer to a question
// POST /api/qa/question/:questionId/answer
// ========================================================
router.post('/question/:questionId/answer', protect, async (req, res) => {
  try {
    const { questionId } = req.params;
    const { answer } = req.body;

    if (!answer || !answer.trim()) {
      return res.status(400).json({ error: 'Answer content cannot be empty.' });
    }

    const question = await prisma.productQuestion.findUnique({
      where: { id: questionId },
      include: { product: { include: { merchant: true } } },
    });

    if (!question) {
      return res.status(404).json({ error: 'Question not found.' });
    }

    // Determine Author Role:
    // 1. Is user the merchant who listed this product or an admin?
    let authorRole = 'BUYER';
    let merchantId = null;

    if (
      question.product.merchant?.userId === req.user.id ||
      req.user.role === 'ADMIN'
    ) {
      authorRole = 'VERIFIED_MERCHANT';
      merchantId = question.product.merchantId;
    } else {
      // 2. Check if user purchased this product before (Verified Buyer)
      const hasPurchased = await prisma.orderItem.findFirst({
        where: {
          order: { userId: req.user.id, status: { in: ['DELIVERED', 'SHIPPED', 'CONFIRMED'] } },
          variant: { productId: question.productId },
        },
      });

      if (hasPurchased) {
        authorRole = 'VERIFIED_BUYER';
      }
    }

    const newAnswer = await prisma.productAnswer.create({
      data: {
        questionId,
        userId: req.user.id,
        answer: answer.trim(),
        authorRole,
        merchantId,
        upvotes: 0,
      },
      include: {
        user: { select: { id: true, name: true } },
        merchant: { select: { id: true, businessName: true, logo: true } },
      },
    });

    // Notify the user who asked the question
    if (question.userId !== req.user.id) {
      await prisma.notification.create({
        data: {
          userId: question.userId,
          title: `Answer posted for your question!`,
          message: `On "${question.product.name}": ${answer.trim().slice(0, 80)}...`,
          type: 'ALERT',
          link: `/products/${question.productId}#product-qa`,
        },
      }).catch(() => {});
    }

    res.status(201).json({ success: true, answer: newAnswer });
  } catch (err) {
    console.error('Error posting answer:', err);
    res.status(500).json({ error: 'Failed to post answer.' });
  }
});

// ========================================================
// AUTHENTICATED: Upvote a question or answer
// POST /api/qa/:type/:id/upvote
// ========================================================
router.post('/:type/:id/upvote', protect, async (req, res) => {
  try {
    const { type, id } = req.params;

    if (type === 'question') {
      const updated = await prisma.productQuestion.update({
        where: { id },
        data: { upvotes: { increment: 1 } },
      });
      return res.json({ success: true, upvotes: updated.upvotes });
    } else if (type === 'answer') {
      const updated = await prisma.productAnswer.update({
        where: { id },
        data: { upvotes: { increment: 1 } },
      });
      return res.json({ success: true, upvotes: updated.upvotes });
    } else {
      return res.status(400).json({ error: 'Invalid upvote type.' });
    }
  } catch (err) {
    console.error('Error upvoting Q&A:', err);
    res.status(500).json({ error: 'Failed to record upvote.' });
  }
});

export default router;
