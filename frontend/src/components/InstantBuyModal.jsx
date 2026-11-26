import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ShieldCheck,
  Truck,
  Zap,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  ArrowRight,
  MapPin,
  CreditCard,
  Crown,
  KeyRound,
  Download,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { downloadArchivalInvoice } from '../utils/archivalInvoice';
import toast from 'react-hot-toast';

export default function InstantBuyModal({
  isOpen,
  onClose,
  product,
  variant,
  offer,
  qty = 1,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState({
    street: user?.address?.street || '742 Evergreen Terrace',
    city: user?.address?.city || 'Beverly Hills',
    state: user?.address?.state || 'CA',
    postalCode: user?.address?.zipCode || user?.address?.postalCode || '90210',
    country: user?.address?.country || 'US',
  });
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('LUXE Vault Escrow');
  const [vipTier, setVipTier] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setCreatedOrder(null);
      setIsEditingAddress(false);
      return;
    }

    if (user?.address) {
      setShippingAddress({
        street: user.address.street || '742 Evergreen Terrace',
        city: user.address.city || 'Beverly Hills',
        state: user.address.state || 'CA',
        postalCode: user.address.zipCode || user.address.postalCode || '90210',
        country: user.address.country || 'US',
      });
    }

    // Fetch VIP tier for cashback indicator
    if (user) {
      api.get('/wallet/vip-tier')
        .then((res) => setVipTier(res.data))
        .catch(() => {});
    }
  }, [isOpen, user]);

  if (!isOpen || !product) return null;

  const unitPrice = offer?.basePrice || variant?.price || product.price || 0;
  const subtotal = unitPrice * qty;
  const estimatedTax = parseFloat((subtotal * 0.08).toFixed(2));
  const grandTotal = parseFloat((subtotal + estimatedTax).toFixed(2));

  const cashbackPercent = vipTier?.cashbackPercent || 5;
  const estimatedCashback = parseFloat(((subtotal * cashbackPercent) / 100).toFixed(2));

  const handleInstantCheckout = async () => {
    if (!user) {
      toast.error('Please log in to complete your instant vault purchase');
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    if (!shippingAddress.street || !shippingAddress.city || !shippingAddress.state) {
      toast.error('Please provide a complete shipping address');
      setIsEditingAddress(true);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: [
          {
            product: product._id || product.id,
            productId: product._id || product.id,
            variantId: variant?._id || variant?.id,
            quantity: qty,
            price: unitPrice,
          },
        ],
        shippingAddress: {
          street: shippingAddress.street,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country,
        },
        paymentMethod,
        idempotencyKey: `INSTANT-${product._id || product.id}-${Date.now()}`,
      };

      const { data } = await api.post('/orders', payload);
      setCreatedOrder(data);
      toast.success('Instant Order Secured in Vault Escrow!');
    } catch (err) {
      console.error('Instant buy error:', err);
      toast.error(err.response?.data?.message || 'Failed to authorize instant order');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-noir-950/85 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 rounded-2xl shadow-2xl overflow-hidden my-4 text-slate-900 dark:text-noir-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-noir-950/80 border-b border-slate-200 dark:border-noir-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-gold-400">
              <Zap size={16} className="fill-amber-500 dark:fill-gold-400 text-amber-500 dark:text-gold-400" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-noir-50 flex items-center gap-2">
                1-Click Vault Instant Buy
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-gold-500/20 text-amber-900 dark:text-gold-300 px-2 py-0.5 rounded border border-amber-300 dark:border-gold-500/30">
                  Prime Escrow
                </span>
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-200 dark:text-noir-400 dark:hover:text-white dark:hover:bg-noir-800 flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Content */}
        {!createdOrder ? (
          <div className="p-5 sm:p-6 space-y-4 sm:space-y-5">
            {/* Product Summary Row */}
            <div className="flex items-start gap-3.5 p-3.5 bg-slate-50 dark:bg-noir-950/60 border border-slate-200 dark:border-noir-800 rounded-xl">
              <img
                src={product.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200'}
                alt={product.name}
                className="w-16 h-16 object-cover rounded-lg border border-slate-200 dark:border-noir-700 flex-shrink-0 bg-white"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-amber-700 dark:text-gold-400 uppercase tracking-wider">
                  {product.brand || 'LUXE Prime'}
                </p>
                <h3 className="font-bold text-sm text-slate-900 dark:text-noir-50 truncate mt-0.5">
                  {product.name}
                </h3>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-600 dark:text-noir-400 font-medium">
                  {variant && (
                    <span className="text-slate-700 dark:text-noir-300">
                      Finish: <strong className="text-slate-900 dark:text-noir-100 font-bold">{variant.title}</strong>
                    </span>
                  )}
                  <span>Qty: <strong className="text-slate-900 dark:text-noir-100 font-bold">{qty}</strong></span>
                  <span className="text-amber-700 dark:text-gold-400 font-bold">₹{unitPrice.toFixed(2)} ea</span>
                </div>
              </div>
            </div>

            {/* Escrow Guarantee Pill */}
            <div className="p-3 sm:p-3.5 bg-amber-50/70 dark:bg-gold-500/10 border border-amber-200 dark:border-gold-500/30 rounded-xl flex items-center gap-3">
              <ShieldCheck size={22} className="text-amber-600 dark:text-gold-400 flex-shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-amber-900 dark:text-gold-300 text-xs block mb-0.5">
                  Vault Escrow Buyer Protection Guaranteed
                </span>
                <span className="text-slate-600 dark:text-noir-300 text-[11px] leading-relaxed">
                  Funds are secured in escrow and only disbursed after you inspect goods and disclose your delivery OTP.
                </span>
              </div>
            </div>

            {/* Shipping Address Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-noir-400 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
                  <MapPin size={13} className="text-amber-500" /> White-Glove Delivery Destination
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingAddress(!isEditingAddress)}
                  className="text-amber-700 dark:text-gold-400 hover:text-amber-800 dark:hover:text-gold-300 font-bold text-xs underline"
                >
                  {isEditingAddress ? 'Save Address' : 'Change Address'}
                </button>
              </div>

              {!isEditingAddress ? (
                <div className="p-3.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs text-slate-700 dark:text-noir-300 space-y-1">
                  <p className="text-slate-900 dark:text-white font-bold">{user?.name || 'Valued Client'}</p>
                  <p className="font-medium">{shippingAddress.street}</p>
                  <p className="font-medium">{shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mt-1.5 flex items-center gap-1.5">
                    <Truck size={13} /> Guaranteed 2-Day Air-Ride Courier Dispatch
                  </p>
                </div>
              ) : (
                <div className="p-3.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl space-y-2">
                  <input
                    type="text"
                    value={shippingAddress.street}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                    placeholder="Street Address"
                    className="w-full bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={shippingAddress.city}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                      placeholder="City"
                      className="bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={shippingAddress.state}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                      placeholder="State"
                      className="bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={shippingAddress.postalCode}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, postalCode: e.target.value })}
                      placeholder="Zip Code"
                      className="bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <span className="font-bold text-slate-700 dark:text-noir-400 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard size={13} className="text-amber-500" /> Vault Payment Method
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'LUXE Vault Escrow', label: 'Vault Escrow', sub: 'Zero-Risk Capital Lock' },
                  { id: 'Card', label: 'Titanium Card', sub: 'Tokenized Direct Charge' },
                ].map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`p-3 text-left rounded-xl transition-all ${
                      paymentMethod === pm.id
                        ? 'border-2 border-amber-500 bg-amber-50 dark:bg-gold-500/15 shadow-sm'
                        : 'border border-slate-200 dark:border-noir-800 bg-white dark:bg-noir-950 hover:border-slate-300 dark:hover:border-noir-700'
                    }`}
                  >
                    <p className={`text-xs font-bold ${
                      paymentMethod === pm.id ? 'text-amber-900 dark:text-gold-300' : 'text-slate-900 dark:text-noir-100'
                    }`}>
                      {pm.label}
                    </p>
                    <p className={`text-[10px] mt-0.5 font-medium ${
                      paymentMethod === pm.id ? 'text-amber-700 dark:text-gold-400' : 'text-slate-500 dark:text-noir-400'
                    }`}>
                      {pm.sub}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="p-4 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-noir-400 font-medium">
                <span>Item Subtotal ({qty} unit{qty > 1 ? 's' : ''}):</span>
                <span className="text-slate-900 dark:text-noir-100 font-bold">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-noir-400 font-medium">
                <span>White-Glove Express Courier:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">FREE (Prime)</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-noir-400 font-medium">
                <span>Estimated Luxury Taxes & Clearance:</span>
                <span className="text-slate-900 dark:text-noir-100 font-bold">₹{estimatedTax.toFixed(2)}</span>
              </div>
              {vipTier && (
                <div className="flex justify-between text-amber-700 dark:text-gold-400 font-medium pt-1.5 border-t border-slate-200 dark:border-noir-850">
                  <span className="flex items-center gap-1 font-semibold">
                    <Crown size={12} /> {vipTier.tierName || 'VIP Loyalty'} Cashback:
                  </span>
                  <span className="font-bold">+₹{estimatedCashback.toFixed(2)} ({cashbackPercent}%)</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-200 dark:border-noir-800 text-sm font-bold">
                <span className="text-slate-900 dark:text-noir-50">Total Authorized:</span>
                <span className="text-xl font-extrabold text-amber-600 dark:text-gold-400">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* CTA Button */}
            <button
              type="button"
              onClick={handleInstantCheckout}
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin text-white" />
                  Securing Escrow & Authorizing Order...
                </>
              ) : (
                <>
                  <Lock size={15} />
                  Authorize & Secure Order • ₹{grandTotal.toFixed(2)}
                </>
              )}
            </button>
          </div>
        ) : (
          /* Order Confirmation Success State */
          <div className="p-6 text-center space-y-5 animate-in fade-in duration-300">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={32} />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Escrow Locked & Authorized
              </span>
              <h3 className="font-bold text-2xl text-slate-900 dark:text-noir-50 mt-1">
                Thank You for Your Acquisition
              </h3>
              <p className="text-xs text-slate-500 dark:text-noir-400 mt-1 font-medium">
                Order #{createdOrder.orderNumber || (createdOrder._id ? createdOrder._id.slice(-8).toUpperCase() : 'CONFIRMED')}
              </p>
            </div>

            {/* Handover OTP Highlight Card */}
            <div className="p-4 bg-amber-50/70 dark:bg-noir-950 border border-amber-300 dark:border-gold-500/40 rounded-xl text-center max-w-sm mx-auto">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800 dark:text-gold-400 mb-1">
                <KeyRound size={14} /> Handover Delivery OTP
              </div>
              <div className="text-3xl font-extrabold tracking-widest text-slate-900 dark:text-white py-1">
                {createdOrder.deliveryOtp || '8921'}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-noir-400 mt-1 font-medium">
                Present this PIN to the courier upon physical inspection to release escrow.
              </p>
            </div>

            {/* Actions Grid */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => downloadArchivalInvoice(createdOrder)}
                className="py-2.5 px-3 bg-white dark:bg-noir-950 hover:bg-slate-50 dark:hover:bg-noir-850 text-slate-800 dark:text-gold-400 border border-slate-300 dark:border-gold-500/40 text-xs font-bold uppercase rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Download size={13} /> Archival Invoice
              </button>
              <button
                onClick={() => {
                  onClose();
                  navigate(`/orders/${createdOrder._id || createdOrder.id}`);
                }}
                className="py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                Track Live Courier &rarr;
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
