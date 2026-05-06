import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingBag, Star, Plus, Minus, ArrowLeft, Package, Truck, Shield } from 'lucide-react';
import api from '../utils/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/Loaders';
import toast from 'react-hot-toast';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    api.get(`/products/${id}`)
      .then(({ data }) => { setProduct(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  const handleAddToCart = () => {
    addToCart(product, qty);
    toast.success(`${product.name} added to cart!`);
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/products/${id}/reviews`, { rating: reviewRating, comment: reviewText });
      setProduct(data);
      setReviewText('');
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!product) return (
    <div className="min-h-screen pt-32 flex items-center justify-center">
      <div className="text-center">
        <p className="text-6xl mb-4">🔍</p>
        <p className="text-noir-300 text-xl">Product not found</p>
        <Link to="/products" className="btn-secondary mt-4 inline-block">Browse Products</Link>
      </div>
    </div>
  );

  const discount = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-noir-500 font-mono mb-8">
          <Link to="/" className="hover:text-gold-400">Home</Link>
          <span>/</span>
          <Link to="/products" className="hover:text-gold-400">Products</Link>
          <span>/</span>
          <Link to={`/products?category=${product.category}`} className="hover:text-gold-400">{product.category}</Link>
          <span>/</span>
          <span className="text-noir-400 truncate">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Images */}
          <div className="space-y-4">
            <div className="aspect-square bg-noir-900 border border-noir-800 overflow-hidden">
              <img
                src={product.images?.[activeImage] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=600'}
                alt={product.name}
                className="w-full h-full object-cover"
                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=600'; }}
              />
            </div>
            {product.images?.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImage(i)}
                    className={`w-20 h-20 border-2 overflow-hidden transition-colors ${i === activeImage ? 'border-gold-500' : 'border-noir-800 hover:border-noir-600'}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-gold-500 mb-2">{product.brand} · {product.category}</p>
              <h1 className="font-display text-3xl md:text-4xl text-noir-50 leading-tight mb-4">{product.name}</h1>

              <div className="flex items-center gap-3 mb-6">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={16} className={s <= Math.round(product.rating) ? 'fill-gold-500 text-gold-500' : 'text-noir-700'} />
                  ))}
                </div>
                <span className="text-sm text-noir-400 font-mono">{Number(product.rating).toFixed(1)} ({product.numReviews} reviews)</span>
              </div>

              <div className="flex items-baseline gap-3 mb-6">
                <span className="text-4xl font-display text-noir-50">${product.price}</span>
                {product.originalPrice && (
                  <>
                    <span className="text-xl text-noir-600 line-through">${product.originalPrice}</span>
                    <span className="bg-gold-500/10 text-gold-500 text-sm font-mono px-2 py-0.5">-{discount}%</span>
                  </>
                )}
              </div>

              <p className="text-noir-400 leading-relaxed">{product.description}</p>
            </div>

            {/* Stock */}
            <div className={`flex items-center gap-2 text-sm font-mono ${product.stock > 0 ? 'text-green-400' : 'text-red-400'}`}>
              <div className={`w-2 h-2 rounded-full ${product.stock > 0 ? 'bg-green-400' : 'bg-red-400'}`} />
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </div>

            {/* Quantity */}
            {product.stock > 0 && (
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-noir-700">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2 text-noir-400 hover:text-gold-400 transition-colors">
                    <Minus size={16} />
                  </button>
                  <span className="px-4 py-2 text-noir-200 font-mono min-w-[3rem] text-center">{qty}</span>
                  <button onClick={() => setQty(Math.min(product.stock, qty + 1))} className="px-3 py-2 text-noir-400 hover:text-gold-400 transition-colors">
                    <Plus size={16} />
                  </button>
                </div>
                <button onClick={handleAddToCart} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  <ShoppingBag size={16} /> Add to Cart
                </button>
              </div>
            )}

            {/* Guarantees */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-noir-800">
              {[[Package, 'Secure packaging'], [Truck, 'Free over $100'], [Shield, '30-day returns']].map(([Icon, text]) => (
                <div key={text} className="flex flex-col items-center gap-2 text-center">
                  <Icon size={20} className="text-noir-500" />
                  <span className="text-xs text-noir-500">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="mt-20 border-t border-noir-800 pt-16">
          <h2 className="section-title mb-10">Customer Reviews</h2>

          {/* Write Review */}
          {user ? (
            <form onSubmit={handleReview} className="card p-6 mb-10 max-w-xl">
              <h3 className="text-sm font-mono uppercase tracking-widest text-noir-400 mb-4">Write a Review</h3>
              <div className="flex gap-1 mb-4">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" onClick={() => setReviewRating(s)}>
                    <Star size={24} className={`transition-colors cursor-pointer ${s <= reviewRating ? 'fill-gold-500 text-gold-500' : 'text-noir-700 hover:text-gold-600'}`} />
                  </button>
                ))}
              </div>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience..."
                rows={3}
                className="input-field resize-none mb-4"
              />
              <button type="submit" disabled={submitting || !reviewText.trim()} className="btn-primary text-sm py-2 disabled:opacity-50">
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <div className="card p-6 mb-10 max-w-xl text-center">
              <p className="text-noir-400 mb-4">Sign in to leave a review</p>
              <Link to="/login" className="btn-primary text-sm py-2 inline-block">Sign In</Link>
            </div>
          )}

          {/* Review list */}
          {product.reviews?.length > 0 ? (
            <div className="space-y-6 max-w-2xl">
              {product.reviews.map((review) => (
                <div key={review._id} className="border-b border-noir-800 pb-6">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-noir-800 flex items-center justify-center text-xs font-bold text-gold-400">
                        {review.name?.[0]?.toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-noir-200">{review.name}</span>
                    </div>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={12} className={s <= review.rating ? 'fill-gold-500 text-gold-500' : 'text-noir-700'} />)}
                    </div>
                  </div>
                  <p className="text-noir-400 text-sm leading-relaxed">{review.comment}</p>
                  <p className="text-xs text-noir-600 font-mono mt-2">{new Date(review.createdAt).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-noir-500">No reviews yet. Be the first to review!</p>
          )}
        </div>
      </div>
    </div>
  );
}
