import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Package,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, total, itemCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const shipping = total > 100 ? 0 : 9.99;
  const tax = total * 0.08;
  const orderTotal = total + shipping + tax;

  const handleConfirmClear = () => {
    clearCart();
    setConfirmClearOpen(false);
    toast.success('Shopping cart cleared');
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-slate-100/60 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-28 sm:pt-36 pb-16 px-4 sm:px-6">
        <div className="max-w-xl mx-auto bg-white dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-2xl p-6 sm:p-10 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-gold-500/10 border border-amber-200 dark:border-gold-500/30 text-amber-500 dark:text-gold-400 mx-auto flex items-center justify-center mb-4 shadow-sm">
            <ShoppingBag size={28} className="stroke-[1.8]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-noir-50 mb-2">
            Your Shopping Cart is Empty
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-noir-400 mb-6 max-w-md mx-auto font-medium leading-relaxed">
            Your cart is currently waiting for luxury pieces. Explore our verified marketplace to add items to your bag.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg"
          >
            <Sparkles size={14} />
            <span>Explore Products</span>
            <ArrowRight size={14} />
          </Link>

          {/* Quick Categories */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-noir-800/80 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 dark:text-noir-500 uppercase tracking-wider mr-1">
              Popular Categories:
            </span>
            {[
              { label: 'Electronics', href: '/products?category=Electronics' },
              { label: 'Clothing', href: '/products?category=Clothing' },
              { label: 'Books', href: '/products?category=Books' },
              { label: 'Home & Garden', href: '/products?category=Home+%26+Garden' },
            ].map((cat) => (
              <Link
                key={cat.label}
                to={cat.href}
                className="text-xs font-semibold px-3 py-1 bg-slate-100 dark:bg-noir-800 text-slate-700 dark:text-noir-300 hover:bg-amber-50 dark:hover:bg-gold-500/20 hover:text-amber-800 dark:hover:text-gold-300 rounded-full transition-colors"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/60 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-28 sm:pt-32 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 sm:pb-5 border-b border-slate-200 dark:border-noir-800 gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              <p className="text-[11px] font-bold tracking-wider text-amber-700 dark:text-gold-400 uppercase">
                Shopping Bag
              </p>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-noir-50 flex items-center gap-2.5">
              Shopping Cart
              <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-50 dark:bg-gold-500/15 border border-amber-300 dark:border-gold-500/30 text-amber-800 dark:text-gold-300 rounded-full">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </h1>
          </div>

          {/* Clear Cart Button */}
          <div className="flex items-center gap-2 pt-2 sm:pt-0">
            <button
              onClick={() => setConfirmClearOpen(true)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-noir-700 bg-white dark:bg-noir-900 hover:border-red-300 dark:hover:border-red-800 text-slate-700 dark:text-noir-300 hover:text-red-600 dark:hover:text-red-400 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
              title="Remove all items from your cart"
            >
              <Trash2 size={14} />
              <span>Clear Cart</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Cart Items List */}
          <div className="lg:col-span-2 space-y-3.5">
            {items.map((item) => (
              <div
                key={item.cartItemId || item._id}
                className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-xl p-4 sm:p-5 flex gap-4 sm:gap-5 shadow-xs hover:shadow-sm transition-all"
              >
                <Link
                  to={`/products/${item._id || item.id}`}
                  className="w-24 h-24 sm:w-28 sm:h-28 bg-slate-100 dark:bg-noir-800 rounded-lg flex-shrink-0 overflow-hidden border border-slate-200 dark:border-noir-700"
                >
                  <img
                    src={item.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=200'}
                    alt={item.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=200';
                    }}
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-amber-700 dark:text-gold-400 uppercase tracking-wider mb-0.5">
                          {item.brand || 'LUXE Prime'}
                        </p>
                        <Link
                          to={`/products/${item._id || item.id}`}
                          className="text-sm sm:text-base font-bold text-slate-900 dark:text-noir-100 hover:text-amber-600 line-clamp-2 leading-snug"
                        >
                          {item.name}
                        </Link>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.cartItemId || item._id)}
                        className="w-8 h-8 rounded-full border border-slate-200 dark:border-noir-700 bg-white dark:bg-noir-950 text-slate-400 hover:text-red-500 hover:border-red-300 flex items-center justify-center transition-colors shadow-xs flex-shrink-0"
                        title="Remove item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {item.variant && (
                      <p className="text-xs text-slate-500 dark:text-noir-400 font-medium">
                        Edition: <span className="text-slate-800 dark:text-noir-200 font-bold">{item.variant.title}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-noir-800/80">
                    {/* Quantity controls */}
                    <div className="flex items-center border border-slate-200 dark:border-noir-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-noir-950">
                      <button
                        onClick={() => updateQuantity(item.cartItemId || item._id, item.quantity - 1)}
                        className="px-2.5 py-1.5 text-slate-600 dark:text-noir-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-noir-800 transition-colors"
                        title="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="px-3 py-1.5 text-slate-900 dark:text-noir-100 font-bold text-xs min-w-[2.2rem] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.cartItemId || item._id, item.quantity + 1)}
                        className="px-2.5 py-1.5 text-slate-600 dark:text-noir-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-noir-800 transition-colors"
                        title="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    {/* Price */}
                    <div className="text-right">
                      <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </p>
                      {item.quantity > 1 && (
                        <p className="text-[11px] text-slate-400 dark:text-noir-500 font-medium">
                          ₹{Number(item.price).toFixed(2)} each
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl p-5 sm:p-6 shadow-sm sticky top-28 space-y-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-noir-400 flex items-center justify-between pb-3 border-b border-slate-100 dark:border-noir-800">
                <span>Order Summary</span>
                <span className="text-amber-700 dark:text-gold-400 font-bold">{itemCount} items</span>
              </h2>

              <div className="space-y-3 text-xs sm:text-sm font-medium">
                <div className="flex justify-between text-slate-600 dark:text-noir-400">
                  <span>Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
                  <span className="text-slate-900 dark:text-noir-100 font-bold">₹{total.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-noir-400">
                  <span>Standard Shipping</span>
                  <span className={shipping === 0 ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-slate-900 dark:text-noir-100 font-bold'}>
                    {shipping === 0 ? 'FREE' : `₹${shipping.toFixed(2)}`}
                  </span>
                </div>

                {shipping > 0 && (
                  <p className="text-[11px] text-amber-700 dark:text-gold-400 font-semibold bg-amber-50 dark:bg-gold-500/10 p-2 rounded-lg border border-amber-200 dark:border-gold-500/30">
                    Add ₹{(100 - total).toFixed(2)} more for Free Shipping!
                  </p>
                )}

                <div className="flex justify-between text-slate-600 dark:text-noir-400">
                  <span>Estimated Tax (8%)</span>
                  <span className="text-slate-900 dark:text-noir-100 font-bold">₹{tax.toFixed(2)}</span>
                </div>

                <div className="border-t border-slate-200 dark:border-noir-800 pt-3 flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 dark:text-noir-50 text-base">Order Total</span>
                  <span className="text-2xl font-extrabold text-amber-600 dark:text-gold-400">₹{orderTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={() => user ? navigate('/checkout') : navigate('/login?redirect=/checkout')}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs sm:text-sm uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span>{user ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
                <ArrowRight size={16} />
              </button>

              <Link
                to="/products"
                className="w-full py-2.5 border border-slate-300 dark:border-noir-700 hover:border-slate-400 bg-white dark:bg-noir-900 text-slate-700 dark:text-noir-300 hover:text-slate-900 dark:hover:text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors text-center block shadow-xs"
              >
                Continue Shopping
              </Link>

              {/* Trust Badges */}
              <div className="pt-4 border-t border-slate-100 dark:border-noir-800/80 flex items-center justify-center gap-3 text-xs text-slate-500 dark:text-noir-400 font-medium">
                <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>256-bit SSL encrypted checkout</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Cart Confirmation Modal */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-noir-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
              <Trash2 size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-noir-50">Clear Shopping Cart?</h3>
              <p className="text-xs text-slate-500 dark:text-noir-400 mt-1">
                Are you sure you want to remove all {itemCount} {itemCount === 1 ? 'item' : 'items'} from your shopping cart?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-noir-800 hover:bg-slate-200 dark:hover:bg-noir-700 text-slate-700 dark:text-noir-200 text-xs font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
