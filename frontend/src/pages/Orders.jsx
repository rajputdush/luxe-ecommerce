import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, Clock, CheckCircle, Truck, XCircle, RotateCcw } from 'lucide-react';
import api from '../utils/api';
import { PageLoader } from '../components/Loaders';

const STATUS_CONFIG = {
  pending:    { label: 'Pending',    color: 'text-amber-400',  bg: 'bg-amber-400/10 border-amber-400/30',  Icon: Clock },
  processing: { label: 'Processing', color: 'text-blue-400',   bg: 'bg-blue-400/10 border-blue-400/30',    Icon: RotateCcw },
  shipped:    { label: 'Shipped',    color: 'text-purple-400', bg: 'bg-purple-400/10 border-purple-400/30', Icon: Truck },
  delivered:  { label: 'Delivered',  color: 'text-green-400',  bg: 'bg-green-400/10 border-green-400/30',  Icon: CheckCircle },
  cancelled:  { label: 'Cancelled',  color: 'text-red-400',    bg: 'bg-red-400/10 border-red-400/30',      Icon: XCircle },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders/my')
      .then(({ data }) => setOrders(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-10">
          <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">History</p>
          <h1 className="section-title">My Orders</h1>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-noir-900 border border-noir-800 flex items-center justify-center mx-auto mb-6">
              <Package size={32} className="text-noir-600" />
            </div>
            <p className="text-noir-300 text-xl font-display mb-3">No orders yet</p>
            <p className="text-noir-600 text-sm mb-8">Once you place an order, it will appear here.</p>
            <Link to="/products" className="btn-primary inline-block">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
              const StatusIcon = cfg.Icon;
              return (
                <div key={order._id} className="card overflow-hidden">
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 p-5 border-b border-noir-800">
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-xs text-noir-500 font-mono">ORDER</p>
                        <p className="text-sm font-mono text-noir-300">#{order._id.slice(-8).toUpperCase()}</p>
                      </div>
                      <div className="w-px h-8 bg-noir-800 hidden sm:block" />
                      <div>
                        <p className="text-xs text-noir-500 font-mono">PLACED</p>
                        <p className="text-sm text-noir-300">{new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      </div>
                      <div className="w-px h-8 bg-noir-800 hidden sm:block" />
                      <div>
                        <p className="text-xs text-noir-500 font-mono">TOTAL</p>
                        <p className="text-sm font-display text-gold-400">${order.total.toFixed(2)}</p>
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 border px-3 py-1.5 ${cfg.bg}`}>
                      <StatusIcon size={13} className={cfg.color} />
                      <span className={`text-xs font-mono uppercase tracking-widest ${cfg.color}`}>{cfg.label}</span>
                    </div>
                  </div>

                  {/* Items preview */}
                  <div className="p-5">
                    <div className="flex gap-3 mb-5">
                      {order.items.slice(0, 4).map((item, i) => (
                        <div key={i} className="w-16 h-16 bg-noir-800 flex-shrink-0 overflow-hidden relative">
                          <img
                            src={item.image || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'}
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'; }}
                          />
                          {item.quantity > 1 && (
                            <div className="absolute bottom-0 right-0 bg-noir-950/80 text-xs font-mono px-1 text-gold-400">×{item.quantity}</div>
                          )}
                        </div>
                      ))}
                      {order.items.length > 4 && (
                        <div className="w-16 h-16 bg-noir-800 border border-noir-700 flex items-center justify-center">
                          <span className="text-xs text-noir-500 font-mono">+{order.items.length - 4}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="text-sm text-noir-500">
                        {order.items.length} item{order.items.length !== 1 ? 's' : ''} · {order.items[0]?.name}{order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                      </p>
                      <Link to={`/orders/${order._id}`} className="flex items-center gap-1.5 text-sm text-gold-500 hover:text-gold-400 transition-colors font-medium">
                        View Details <ChevronRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
