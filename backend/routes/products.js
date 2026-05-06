// import express from 'express';
// import Product from '../models/Product.js';
// import { protect, adminOnly } from '../middleware/auth.js';

// const router = express.Router();

// // GET /api/products - with filtering, sorting, pagination
// router.get('/', async (req, res) => {
//   try {
//     const { category, brand, minPrice, maxPrice, search, sort, page = 1, limit = 12, featured } = req.query;
//     const query = {};

//     if (category) query.category = category;
//     if (brand) query.brand = { $regex: brand, $options: 'i' };
//     if (featured === 'true') query.featured = true;
//     if (minPrice || maxPrice) {
//       query.price = {};
//       if (minPrice) query.price.$gte = Number(minPrice);
//       if (maxPrice) query.price.$lte = Number(maxPrice);
//     }
//     if (search) {
//       query.$or = [
//         { name: { $regex: search, $options: 'i' } },
//         { description: { $regex: search, $options: 'i' } },
//         { tags: { $in: [new RegExp(search, 'i')] } },
//       ];
//     }

//     const sortOptions = {
//       'price-asc': { price: 1 },
//       'price-desc': { price: -1 },
//       newest: { createdAt: -1 },
//       rating: { rating: -1 },
//       popular: { sold: -1 },
//     };

//     const skip = (Number(page) - 1) * Number(limit);
//     const [products, total] = await Promise.all([
//       Product.find(query).sort(sortOptions[sort] || { createdAt: -1 }).skip(skip).limit(Number(limit)),
//       Product.countDocuments(query),
//     ]);

//     res.json({ products, total, pages: Math.ceil(total / limit), page: Number(page) });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // GET /api/products/:id
// router.get('/:id', async (req, res) => {
//   try {
//     const product = await Product.findById(req.params.id).populate('reviews.user', 'name avatar');
//     if (!product) return res.status(404).json({ message: 'Product not found' });
//     res.json(product);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // POST /api/products (admin)
// router.post('/', protect, adminOnly, async (req, res) => {
//   try {
//     const product = await Product.create(req.body);
//     res.status(201).json(product);
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// });

// // PUT /api/products/:id (admin)
// router.put('/:id', protect, adminOnly, async (req, res) => {
//   try {
//     const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
//     if (!product) return res.status(404).json({ message: 'Product not found' });
//     res.json(product);
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// });

// // DELETE /api/products/:id (admin)
// router.delete('/:id', protect, adminOnly, async (req, res) => {
//   try {
//     const product = await Product.findByIdAndDelete(req.params.id);
//     if (!product) return res.status(404).json({ message: 'Product not found' });
//     res.json({ message: 'Product deleted' });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // POST /api/products/:id/reviews
// router.post('/:id/reviews', protect, async (req, res) => {
//   try {
//     const { rating, comment } = req.body;
//     const product = await Product.findById(req.params.id);
//     if (!product) return res.status(404).json({ message: 'Product not found' });

//     const already = product.reviews.find((r) => r.user.toString() === req.user._id.toString());
//     if (already) return res.status(400).json({ message: 'Already reviewed' });

//     product.reviews.push({ user: req.user._id, name: req.user.name, rating: Number(rating), comment });
//     product.calculateRating();
//     await product.save();
//     res.status(201).json(product);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // Seed route for demo data
// router.post('/seed/demo', async (req, res) => {
//   try {
//     await Product.deleteMany({});
//     const products = await Product.insertMany(demoProducts);
//     res.json({ message: `${products.length} products seeded`, products });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// const demoProducts = [
//   { name: 'AirPods Pro Max', description: 'Premium over-ear headphones with active noise cancellation and spatial audio.', price: 549, originalPrice: 599, category: 'Electronics', brand: 'Apple', images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'], stock: 50, featured: true, rating: 4.8, numReviews: 234, tags: ['headphones', 'wireless', 'premium'] },
//   { name: 'MacBook Pro 14"', description: 'M3 chip with 18-hour battery life and Liquid Retina XDR display.', price: 1999, originalPrice: 2199, category: 'Electronics', brand: 'Apple', images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500'], stock: 25, featured: true, rating: 4.9, numReviews: 512, tags: ['laptop', 'professional', 'M3'] },
//   { name: 'Sony WH-1000XM5', description: 'Industry-leading noise canceling headphones with 30-hour battery.', price: 349, originalPrice: 399, category: 'Electronics', brand: 'Sony', images: ['https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500'], stock: 80, featured: true, rating: 4.7, numReviews: 892, tags: ['headphones', 'noise-canceling'] },
//   { name: 'Nike Air Max 270', description: 'Iconic silhouette with the largest Air unit to date for all-day comfort.', price: 150, originalPrice: 175, category: 'Clothing', brand: 'Nike', images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500'], stock: 120, featured: true, rating: 4.5, numReviews: 1205, tags: ['shoes', 'sneakers', 'running'] },
//   { name: 'Levi\'s 501 Original Jeans', description: 'The original straight leg jean. Sits at waist, straight through hip and thigh.', price: 79, originalPrice: 99, category: 'Clothing', brand: 'Levi\'s', images: ['https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=500'], stock: 200, rating: 4.4, numReviews: 3421, tags: ['jeans', 'denim', 'classic'] },
//   { name: 'The Lean Startup', description: 'How Today\'s Entrepreneurs Use Continuous Innovation to Create Radically Successful Businesses.', price: 18, category: 'Books', brand: 'Crown Business', images: ['https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=500'], stock: 500, rating: 4.6, numReviews: 8924, tags: ['business', 'startup', 'entrepreneurship'] },
//   { name: 'Instant Pot Duo 7-in-1', description: '7-in-1 electric pressure cooker, slow cooker, rice cooker, steamer, sauté pan, yogurt maker.', price: 99, originalPrice: 129, category: 'Home & Garden', brand: 'Instant Pot', images: ['https://images.unsplash.com/photo-1585515320310-259814833e62?w=500'], stock: 75, featured: true, rating: 4.7, numReviews: 15432, tags: ['kitchen', 'cooking', 'pressure cooker'] },
//   { name: 'Yoga Mat Premium', description: 'Non-slip, eco-friendly yoga mat with alignment lines. Extra thick 6mm cushioning.', price: 65, originalPrice: 85, category: 'Sports', brand: 'Manduka', images: ['https://images.unsplash.com/photo-1601925228408-ef32af33e45c?w=500'], stock: 150, rating: 4.8, numReviews: 2341, tags: ['yoga', 'fitness', 'exercise'] },
//   { name: 'Samsung 4K Smart TV 65"', description: 'Crystal UHD 4K Smart TV with Tizen OS, Alexa built-in, and Object Tracking Sound.', price: 799, originalPrice: 999, category: 'Electronics', brand: 'Samsung', images: ['https://images.unsplash.com/photo-1593359677879-a4bb92f829e1?w=500'], stock: 30, featured: true, rating: 4.6, numReviews: 1876, tags: ['tv', '4k', 'smart tv'] },
//   { name: 'Dyson V15 Detect', description: 'Laser reveals invisible dust. Automatically adapts suction to the task. Up to 60 minutes run time.', price: 699, originalPrice: 749, category: 'Home & Garden', brand: 'Dyson', images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500'], stock: 45, rating: 4.8, numReviews: 4532, tags: ['vacuum', 'cordless', 'cleaning'] },
//   { name: 'LEGO Technic Bugatti', description: 'Build and display this iconic supercar. 3,599 pieces with working steering and W16 engine.', price: 449, category: 'Toys', brand: 'LEGO', images: ['https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=500'], stock: 60, rating: 4.9, numReviews: 892, tags: ['lego', 'building', 'collectible'] },
//   { name: 'Organic Face Serum', description: 'Vitamin C brightening serum with hyaluronic acid. Reduces dark spots and fine lines in 4 weeks.', price: 45, originalPrice: 60, category: 'Beauty', brand: 'The Ordinary', images: ['https://images.unsplash.com/photo-1570194065650-d99fb4b38012?w=500'], stock: 300, rating: 4.5, numReviews: 6721, tags: ['skincare', 'vitamin c', 'serum'] },
// ];

// export default router;
import express from 'express';
import Product from '../models/Product.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// ✅ SEED must be FIRST — before /:id routes or Express treats "seed" as an id
// POST /api/products/seed/demo
router.post('/seed/demo', async (req, res) => {
  try {
    await Product.deleteMany({});
    const products = await Product.insertMany(demoProducts);
    res.json({ message: `${products.length} products seeded` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products - with filtering, sorting, pagination
router.get('/', async (req, res) => {
  try {
    const { category, brand, minPrice, maxPrice, search, sort, page = 1, limit = 12, featured } = req.query;
    const query = {};

    if (category) query.category = category;
    if (brand) query.brand = { $regex: brand, $options: 'i' };
    if (featured === 'true') query.featured = true;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const sortOptions = {
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      newest: { createdAt: -1 },
      rating: { rating: -1 },
      popular: { sold: -1 },
    };

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(query).sort(sortOptions[sort] || { createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(query),
    ]);

    res.json({ products, total, pages: Math.ceil(total / limit), page: Number(page) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('reviews.user', 'name avatar');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products (admin)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/products/:id (admin)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/products/:id (admin)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products/:id/reviews
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const already = product.reviews.find((r) => r.user.toString() === req.user._id.toString());
    if (already) return res.status(400).json({ message: 'Already reviewed' });

    product.reviews.push({ user: req.user._id, name: req.user.name, rating: Number(rating), comment });
    product.calculateRating();
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const demoProducts = [
  { name: 'AirPods Pro Max', description: 'Premium over-ear headphones with active noise cancellation and spatial audio.', price: 549, originalPrice: 599, category: 'Electronics', brand: 'Apple', images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'], stock: 50, featured: true, rating: 4.8, numReviews: 234, tags: ['headphones', 'wireless', 'premium'] },
  { name: 'MacBook Pro 14"', description: 'M3 chip with 18-hour battery life and Liquid Retina XDR display.', price: 1999, originalPrice: 2199, category: 'Electronics', brand: 'Apple', images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500'], stock: 25, featured: true, rating: 4.9, numReviews: 512, tags: ['laptop', 'professional', 'M3'] },
  { name: 'Sony WH-1000XM5', description: 'Industry-leading noise canceling headphones with 30-hour battery.', price: 349, originalPrice: 399, category: 'Electronics', brand: 'Sony', images: ['https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500'], stock: 80, featured: true, rating: 4.7, numReviews: 892, tags: ['headphones', 'noise-canceling'] },
  { name: 'Nike Air Max 270', description: 'Iconic silhouette with the largest Air unit to date for all-day comfort.', price: 150, originalPrice: 175, category: 'Clothing', brand: 'Nike', images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500'], stock: 120, featured: true, rating: 4.5, numReviews: 1205, tags: ['shoes', 'sneakers', 'running'] },
  { name: 'Levi\'s 501 Original Jeans', description: 'The original straight leg jean. Sits at waist, straight through hip and thigh.', price: 79, originalPrice: 99, category: 'Clothing', brand: 'Levi\'s', images: ['https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=500'], stock: 200, rating: 4.4, numReviews: 3421, tags: ['jeans', 'denim', 'classic'] },
  { name: 'The Lean Startup', description: 'How Today\'s Entrepreneurs Use Continuous Innovation to Create Radically Successful Businesses.', price: 18, category: 'Books', brand: 'Crown Business', images: ['https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=500'], stock: 500, rating: 4.6, numReviews: 8924, tags: ['business', 'startup', 'entrepreneurship'] },
  { name: 'Instant Pot Duo 7-in-1', description: '7-in-1 electric pressure cooker, slow cooker, rice cooker, steamer, sauté pan, yogurt maker.', price: 99, originalPrice: 129, category: 'Home & Garden', brand: 'Instant Pot', images: ['https://images.unsplash.com/photo-1585515320310-259814833e62?w=500'], stock: 75, featured: true, rating: 4.7, numReviews: 15432, tags: ['kitchen', 'cooking', 'pressure cooker'] },
  { name: 'Yoga Mat Premium', description: 'Non-slip, eco-friendly yoga mat with alignment lines. Extra thick 6mm cushioning.', price: 65, originalPrice: 85, category: 'Sports', brand: 'Manduka', images: ['https://images.unsplash.com/photo-1601925228408-ef32af33e45c?w=500'], stock: 150, rating: 4.8, numReviews: 2341, tags: ['yoga', 'fitness', 'exercise'] },
  { name: 'Samsung 4K Smart TV 65"', description: 'Crystal UHD 4K Smart TV with Tizen OS, Alexa built-in, and Object Tracking Sound.', price: 799, originalPrice: 999, category: 'Electronics', brand: 'Samsung', images: ['https://images.unsplash.com/photo-1593359677879-a4bb92f829e1?w=500'], stock: 30, featured: true, rating: 4.6, numReviews: 1876, tags: ['tv', '4k', 'smart tv'] },
  { name: 'Dyson V15 Detect', description: 'Laser reveals invisible dust. Automatically adapts suction to the task. Up to 60 minutes run time.', price: 699, originalPrice: 749, category: 'Home & Garden', brand: 'Dyson', images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500'], stock: 45, rating: 4.8, numReviews: 4532, tags: ['vacuum', 'cordless', 'cleaning'] },
  { name: 'LEGO Technic Bugatti', description: 'Build and display this iconic supercar. 3,599 pieces with working steering and W16 engine.', price: 449, category: 'Toys', brand: 'LEGO', images: ['https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=500'], stock: 60, rating: 4.9, numReviews: 892, tags: ['lego', 'building', 'collectible'] },
  { name: 'Organic Face Serum', description: 'Vitamin C brightening serum with hyaluronic acid. Reduces dark spots and fine lines in 4 weeks.', price: 45, originalPrice: 60, category: 'Beauty', brand: 'The Ordinary', images: ['https://images.unsplash.com/photo-1570194065650-d99fb4b38012?w=500'], stock: 300, rating: 4.5, numReviews: 6721, tags: ['skincare', 'vitamin c', 'serum'] },
];

export default router;