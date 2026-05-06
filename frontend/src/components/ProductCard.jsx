import { Link } from 'react-router-dom';
import { ShoppingBag, Star, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    toast.success(`${product.name} added to cart`);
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
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-noir-950/70 flex items-center justify-center">
              <span className="text-noir-400 text-sm font-mono tracking-widest uppercase">Out of Stock</span>
            </div>
          )}
          <button
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className="absolute bottom-3 right-3 bg-noir-950/80 hover:bg-gold-500 text-noir-200 hover:text-noir-950 p-2.5 opacity-0 group-hover:opacity-100 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ShoppingBag size={16} />
          </button>
        </div>

        {/* Info */}
        <div className="p-4 flex flex-col flex-1">
          <p className="text-xs text-noir-500 font-mono uppercase tracking-widest mb-1">{product.brand}</p>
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

          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold text-noir-50">${product.price}</span>
            {product.originalPrice && (
              <span className="text-sm text-noir-600 line-through">${product.originalPrice}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
