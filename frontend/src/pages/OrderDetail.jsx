import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, CreditCard, Package } from 'lucide-react';
import api from '../utils/api';
import { PageLoader } from '../components/Loaders';

const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(({ data }) => setOrder(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (!order) return <div className="min-h-screen pt-32 flex items-center justify-center"><p className="text-noir-400">Order not found</p></div>;

  const currentStep = order.status === 'cancelled' ? -1 : STATUS_STEPS.indexOf(order.status);

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {/* Back */}
        <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-noir-500 hover:text-gold-400 transition-colors mb-8">
          <ArrowLeft size={14} /> Back to Orders
        </Link>

        <div className="flex items-start justify-between mb-10 flex-wrap gap-4">
          <div>
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-1">Order Details</p>
            <h1 className="font-display text-3xl text-noir-50">#{order._id.slice(-8).toUpperCase()}</h1>
            <p className="text-noir-500 text-sm mt-1">{new Date(order.createdAt).toLocaleString()}</p>
          </div>
          {order.status !== 'cancelled' && (
            <div className="card px-4 py-2 text-sm font-mono text-gold-400 uppercase tracking-widest">
              {order.status}
            </div>
          )}
          {order.status === 'cancelled' && (
            <div className="bg-red-500/10 border border-red-500/30 px-4 py-2 text-sm font-mono text-red-400 uppercase tracking-widest">
              Cancelled
            </div>
          )}
        </div>

        {/* Progress tracker */}
        {order.status !== 'cancelled' && (
          <div className="card p-6 mb-8">
            <div className="flex items-center">
              {STATUS_STEPS.map((step, i) => (
                <div key={step} className="flex-1 flex items-center">
                  <div className="flex flex-col items-center gap-2 flex-shrink-0">
                    <div className={`w-8 h-8 flex items-center justify-center border-2 text-xs font-mono font-bold transition-colors ${i <= currentStep ? 'border-gold-500 bg-gold-500 text-noir-950' : 'border-noir-700 text-noir-600'}`}>
                      {i < currentStep ? '✓' : i + 1}
                    </div>
                    <span className={`text-xs capitalize hidden sm:block ${i <= currentStep ? 'text-gold-400' : 'text-noir-600'}`}>{step}</span>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 transition-colors ${i < currentStep ? 'bg-gold-500' : 'bg-noir-800'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Items */}
          <div className="md:col-span-2">
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-noir-800 flex items-center gap-2">
                <Package size={14} className="text-noir-500" />
                <h3 className="text-sm font-mono uppercase tracking-widest text-noir-400">Items ({order.items.length})</h3>
              </div>
              <div className="divide-y divide-noir-800">
                {order.items.map((item, i) => (
                  <div key={i} className="flex gap-4 p-5">
                    <div className="w-16 h-16 bg-noir-800 flex-shrink-0 overflow-hidden">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'; }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-noir-200 truncate">{item.name}</p>
                      <p className="text-xs text-noir-500 mt-0.5">Qty: {item.quantity} × ${item.price.toFixed(2)}</p>
                    </div>
                    <p className="text-sm font-semibold text-noir-200 flex-shrink-0">${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Summary cards */}
          <div className="space-y-4">
            {/* Totals */}
            <div className="card p-5">
              <h3 className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-4">Payment</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-noir-500">Subtotal</span><span className="text-noir-300">${order.subtotal?.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-noir-500">Shipping</span><span className={order.shippingCost === 0 ? 'text-green-400 text-xs' : 'text-noir-300'}>{order.shippingCost === 0 ? 'FREE' : `$${order.shippingCost?.toFixed(2)}`}</span></div>
                <div className="flex justify-between"><span className="text-noir-500">Tax</span><span className="text-noir-300">${order.tax?.toFixed(2)}</span></div>
                <div className="border-t border-noir-800 pt-2 flex justify-between">
                  <span className="font-semibold text-noir-200">Total</span>
                  <span className="font-display text-lg text-gold-400">${order.total?.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Shipping address */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <MapPin size={13} className="text-noir-500" />
                <h3 className="text-xs font-mono uppercase tracking-widest text-noir-500">Shipping To</h3>
              </div>
              <div className="text-sm text-noir-400 space-y-0.5">
                <p>{order.shippingAddress?.street}</p>
                <p>{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.zipCode}</p>
                <p>{order.shippingAddress?.country}</p>
              </div>
            </div>

            {/* Payment method */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <CreditCard size={13} className="text-noir-500" />
                <h3 className="text-xs font-mono uppercase tracking-widest text-noir-500">Payment</h3>
              </div>
              <p className="text-sm text-noir-400">{order.paymentMethod}</p>
              <p className={`text-xs font-mono mt-1 ${order.paymentStatus === 'paid' ? 'text-green-400' : 'text-amber-400'}`}>
                {order.paymentStatus?.toUpperCase()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
