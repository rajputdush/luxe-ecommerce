import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Package } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, total, itemCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const shipping = total > 100 ? 0 : 9.99;
  const tax = total * 0.08;
  const orderTotal = total + shipping + tax;

  if (items.length === 0) {
    return (
      <div className="min-h-screen pt-32 flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 bg-noir-900 border border-noir-800 flex items-center justify-center mx-auto mb-6">
            <ShoppingBag size={36} className="text-noir-600" />
          </div>
          <h2 className="font-display text-3xl text-noir-200 mb-3">Your cart is empty</h2>
          <p className="text-noir-500 mb-8">Discover our curated selection of premium products</p>
          <Link to="/products" className="btn-primary inline-flex items-center gap-2">
            Start Shopping <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="section-title">Shopping Cart</h1>
            <p className="text-noir-500 text-sm mt-1 font-mono">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={clearCart} className="text-xs text-noir-500 hover:text-red-400 transition-colors font-mono uppercase tracking-widest">
            Clear All
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div key={item._id} className="card p-5 flex gap-5">
                <Link to={`/products/${item._id}`} className="w-24 h-24 bg-noir-800 flex-shrink-0 overflow-hidden">
                  <img
                    src={item.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=200'}
                    alt={item.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                    onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=200'; }}
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <p className="text-xs text-noir-500 font-mono uppercase tracking-widest">{item.brand}</p>
                      <Link to={`/products/${item._id}`} className="text-sm font-medium text-noir-200 hover:text-gold-400 transition-colors line-clamp-2">
                        {item.name}
                      </Link>
                    </div>
                    <button onClick={() => removeFromCart(item._id)} className="text-noir-600 hover:text-red-400 transition-colors flex-shrink-0">
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-auto">
                    <div className="flex items-center border border-noir-700">
                      <button onClick={() => updateQuantity(item._id, item.quantity - 1)} className="px-2.5 py-1.5 text-noir-400 hover:text-gold-400 transition-colors">
                        <Minus size={14} />
                      </button>
                      <span className="px-3 py-1.5 text-noir-200 font-mono text-sm min-w-[2.5rem] text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item._id, item.quantity + 1)} className="px-2.5 py-1.5 text-noir-400 hover:text-gold-400 transition-colors">
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-noir-200 font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
                      <p className="text-xs text-noir-500">${item.price} each</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div>
            <div className="card p-6 sticky top-24">
              <h2 className="text-sm font-mono uppercase tracking-widest text-noir-400 mb-6">Order Summary</h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-noir-400">Subtotal ({itemCount} items)</span>
                  <span className="text-noir-200">${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-noir-400">Shipping</span>
                  <span className={shipping === 0 ? 'text-green-400' : 'text-noir-200'}>
                    {shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>
                {shipping > 0 && (
                  <p className="text-xs text-noir-600 font-mono">Add ${(100 - total).toFixed(2)} more for free shipping</p>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-noir-400">Tax (8%)</span>
                  <span className="text-noir-200">${tax.toFixed(2)}</span>
                </div>
                <div className="border-t border-noir-800 pt-3 flex justify-between">
                  <span className="font-semibold text-noir-200">Total</span>
                  <span className="font-display text-xl text-gold-400">${orderTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={() => user ? navigate('/checkout') : navigate('/login?redirect=/checkout')}
                className="btn-primary w-full flex items-center justify-center gap-2 mb-3"
              >
                {user ? 'Proceed to Checkout' : 'Sign In to Checkout'}
                <ArrowRight size={16} />
              </button>
              <Link to="/products" className="btn-secondary w-full text-center block text-sm">
                Continue Shopping
              </Link>

              {/* Trust badges */}
              <div className="mt-6 pt-6 border-t border-noir-800 flex items-center justify-center gap-4">
                <div className="text-center">
                  <Package size={16} className="text-noir-600 mx-auto mb-1" />
                  <p className="text-xs text-noir-600">Secure</p>
                </div>
                <div className="w-px h-8 bg-noir-800" />
                <p className="text-xs text-noir-600 text-center">256-bit SSL encrypted checkout</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
