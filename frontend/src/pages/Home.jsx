import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Shield, Truck, RotateCcw } from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import { ProductSkeleton } from '../components/Loaders';

const categories = [
  { name: 'Electronics', emoji: '⚡', color: 'from-blue-900/40 to-noir-900' },
  { name: 'Clothing', emoji: '👗', color: 'from-rose-900/40 to-noir-900' },
  { name: 'Books', emoji: '📚', color: 'from-amber-900/40 to-noir-900' },
  { name: 'Home & Garden', emoji: '🏡', color: 'from-green-900/40 to-noir-900' },
  { name: 'Sports', emoji: '🏋️', color: 'from-cyan-900/40 to-noir-900' },
  { name: 'Beauty', emoji: '✨', color: 'from-purple-900/40 to-noir-900' },
];

const features = [
  { icon: Truck, title: 'Free Shipping', desc: 'On orders over ₹100' },
  { icon: Shield, title: 'Secure Payment', desc: '256-bit SSL encryption' },
  { icon: RotateCcw, title: 'Easy Returns', desc: '30-day return policy' },
  { icon: Zap, title: 'Fast Delivery', desc: '2-5 business days' },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/products?featured=true&limit=8')
      .then(({ data }) => setFeatured(data.products))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-noir-950 via-noir-900 to-noir-950" />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gold-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-gold-600/10 rounded-full blur-3xl" />
        </div>

        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'linear-gradient(rgba(212,160,23,1) 1px, transparent 1px), linear-gradient(90deg, rgba(212,160,23,1) 1px, transparent 1px)', backgroundSize: '80px 80px' }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-16">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.3em] uppercase text-gold-500 mb-6 border border-gold-500/30 px-3 py-1.5">
              <span className="w-1.5 h-1.5 bg-gold-500 rounded-full animate-pulse" />
              New Collection 2024
            </p>
            <h1 className="font-display text-5xl sm:text-6xl md:text-7xl text-noir-50 leading-[1.05] mb-6">
              Discover{' '}
              <em className="text-gold-400 not-italic">Premium</em>
              <br />
              Products
            </h1>
            <p className="text-noir-400 text-lg leading-relaxed mb-10 max-w-xl">
              Curated selection of world-class products. From cutting-edge electronics to timeless fashion — find what elevates your life.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/products" className="btn-primary flex items-center gap-2 group">
                Shop Now
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/products?featured=true" className="btn-secondary flex items-center gap-2">
                View Featured
              </Link>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-8 mt-16 pt-8 border-t border-noir-800">
              {[['10K+', 'Products'], ['50K+', 'Customers'], ['4.9★', 'Rating'], ['100%', 'Secure']].map(([val, label]) => (
                <div key={label}>
                  <div className="text-2xl font-display text-gold-400">{val}</div>
                  <div className="text-xs text-noir-500 font-mono uppercase tracking-widest mt-1">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Decorative right side */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 hidden lg:flex flex-col justify-center pr-12 gap-4 opacity-60">
          {['Sony WH-1000XM5', 'Apple MacBook', 'Nike Air Max'].map((name, i) => (
            <div key={name} className={`card p-4 flex items-center gap-4 animate-fade-up`} style={{ animationDelay: `${i * 0.15}s` }}>
              <div className="w-12 h-12 bg-noir-800 flex items-center justify-center text-2xl">
                {['🎧', '💻', '👟'][i]}
              </div>
              <div>
                <p className="text-sm font-medium text-noir-200">{name}</p>
                <p className="text-xs text-gold-500 font-mono">★ 4.8 · Top Seller</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-noir-900 border-y border-noir-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-4">
                <div className="w-10 h-10 bg-noir-800 border border-noir-700 flex items-center justify-center flex-shrink-0">
                  <Icon size={18} className="text-gold-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-noir-200">{title}</p>
                  <p className="text-xs text-noir-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">Browse</p>
            <h2 className="section-title">Shop by Category</h2>
          </div>
          <Link to="/products" className="text-sm text-noir-400 hover:text-gold-400 transition-colors flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.map(({ name, emoji, color }) => (
            <Link key={name} to={`/products?category=${name}`}
              className={`group relative overflow-hidden bg-gradient-to-br ${color} border border-noir-800 hover:border-gold-500/50 p-6 flex flex-col items-center gap-3 transition-all duration-300 hover:-translate-y-1`}>
              <span className="text-3xl group-hover:scale-110 transition-transform">{emoji}</span>
              <span className="text-xs font-medium text-noir-300 group-hover:text-gold-400 transition-colors text-center leading-tight">{name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">Handpicked</p>
            <h2 className="section-title">Featured Products</h2>
          </div>
          <Link to="/products?featured=true" className="text-sm text-noir-400 hover:text-gold-400 transition-colors flex items-center gap-1">
            See all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading
            ? Array(8).fill(0).map((_, i) => <ProductSkeleton key={i} />)
            : featured.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="relative overflow-hidden bg-gradient-to-r from-gold-600/20 via-gold-500/10 to-transparent border border-gold-500/20 p-10 md:p-16">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gold-500/5 rounded-full blur-3xl" />
          <div className="relative max-w-lg">
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-3">Limited Time</p>
            <h2 className="font-display text-4xl text-noir-50 mb-4">Free shipping on your first order</h2>
            <p className="text-noir-400 mb-6">Create an account today and enjoy complimentary shipping on your first purchase, no minimum required.</p>
            <Link to="/register" className="btn-primary inline-flex items-center gap-2">
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
