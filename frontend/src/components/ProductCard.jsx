import { Link } from 'react-router-dom';
import { ShoppingBag, Star, Heart, Flame } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import toast from 'react-hot-toast';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const productId = product._id || product.id;
  const wishlisted = isWishlisted(productId);

  const stock = typeof product.stock === 'number' ? product.stock : 10;
  const isOutOfStock = stock === 0;
  const isLowStock = stock > 0 && stock <= 5;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) {
      toast.error('This luxury piece is currently out of stock');
      return;
    }
    addToCart(product, 1);
    toast.success(`${product.name} added to cart`);
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(productId);
  };

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <Link to={`/products/${product._id}`} className="group block">
      <div className="card overflow-hidden h-full flex flex-col">
        {/* Image */}
        <div className="relative overflow-hidden bg-noir-800 aspect-square">
          <img
            src={product.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=400'}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=400'; }}
          />
          {discount > 0 && (
            <div className="absolute top-3 left-3 bg-gold-500 text-noir-950 text-xs font-bold px-2 py-1 font-mono">
              -{discount}%
            </div>
          )}
          {/* Wishlist Heart Button */}
          <button
            onClick={handleToggleWishlist}
            title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
            className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 z-10 shadow-md ${
              wishlisted
                ? 'bg-noir-950/90 text-red-400 border border-red-500/50 opacity-100'
                : 'bg-noir-950/80 text-noir-400 hover:text-white border border-noir-700/60 hover:border-gold-500/50 opacity-0 group-hover:opacity-100'
            }`}
          >
            <Heart
              size={14}
              className={wishlisted ? 'fill-red-500 text-red-500 scale-110 transition-transform' : ''}
            />
          </button>

          {/* Amazon-style Low Stock Urgency Badge */}
          {isLowStock && (
            <div className="absolute bottom-3 left-3 bg-amber-500 text-noir-950 text-[10px] font-bold px-2 py-0.5 font-mono uppercase tracking-wider flex items-center gap-1 shadow-lg rounded-sm z-10">
              <Flame size={11} className="fill-noir-950 text-noir-950 animate-pulse" />
              Only {stock} Left!
            </div>
          )}

          {isOutOfStock && (
            <div className="absolute inset-0 bg-noir-950/70 flex items-center justify-center">
              <span className="text-noir-400 text-sm font-mono tracking-widest uppercase">Out of Stock</span>
            </div>
          )}
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className="absolute bottom-3 right-3 bg-noir-900/90 hover:bg-gold-500 text-noir-200 hover:text-noir-950 p-2.5 opacity-0 group-hover:opacity-100 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed shadow-md"
          >
            <ShoppingBag size={16} />
          </button>
        </div>

        {/* Info */}
        <div className="p-4 flex flex-col flex-1">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-noir-500 font-mono uppercase tracking-widest">{product.brand}</p>
            {product.merchant?.businessName && (
              <span className="text-[10px] text-gold-500/80 font-mono truncate max-w-[120px]">
                {product.merchant.businessName}
              </span>
            )}
          </div>
          <h3 className="text-sm text-noir-200 font-medium line-clamp-2 mb-2 group-hover:text-gold-400 transition-colors leading-snug">
            {product.name}
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-3 mt-auto">
            <Star size={12} className="fill-gold-500 text-gold-500" />
            <span className="text-xs text-noir-400 font-mono">
              {Number(product.rating).toFixed(1)} ({product.numReviews})
            </span>
          </div>

          {/* Price & Stock Notice */}
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold text-noir-50">₹{product.price}</span>
            {product.originalPrice && (
              <span className="text-sm text-noir-600 line-through">₹{product.originalPrice}</span>
            )}
          </div>

          {isLowStock ? (
            <p className="text-[11px] font-mono font-bold text-amber-400 flex items-center gap-1 mt-1.5">
              <span>Only {stock} left in stock — order soon</span>
            </p>
          ) : isOutOfStock ? (
            <p className="text-[11px] font-mono text-red-400 font-semibold mt-1.5">
              Currently Out of Stock
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
