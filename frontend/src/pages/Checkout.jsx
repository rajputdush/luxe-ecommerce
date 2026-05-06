import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Lock, CheckCircle, ChevronRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

const STEPS = ['Shipping', 'Payment', 'Review'];

export default function Checkout() {
  const [step, setStep] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shipping, setShipping] = useState({
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
    country: user?.address?.country || 'US',
  });

  const [payment, setPayment] = useState({
    cardName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });

  const shippingCost = total > 100 ? 0 : 9.99;
  const tax = total * 0.08;
  const orderTotal = total + shippingCost + tax;

  const handleShippingSubmit = (e) => {
    e.preventDefault();
    if (!shipping.street || !shipping.city || !shipping.state || !shipping.zipCode) {
      toast.error('Please fill all shipping fields');
      return;
    }
    setStep(1);
  };

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    if (!payment.cardName || !payment.cardNumber || !payment.expiry || !payment.cvv) {
      toast.error('Please fill all payment fields');
      return;
    }
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({ product: i._id, quantity: i.quantity })),
        shippingAddress: shipping,
        paymentMethod: 'Card',
      });
      clearCart();
      setOrderId(data._id);
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order failed. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  // Success screen
  if (step === 3) {
    return (
      <div className="min-h-screen pt-32 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-20 h-20 bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-400" />
          </div>
          <h1 className="font-display text-4xl text-noir-50 mb-3">Order Placed!</h1>
          <p className="text-noir-400 mb-2">Thank you for your purchase.</p>
          <p className="text-xs text-noir-600 font-mono mb-8">Order ID: {orderId}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => navigate('/orders')} className="btn-primary">View Orders</button>
            <button onClick={() => navigate('/products')} className="btn-secondary">Continue Shopping</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="section-title mb-10">Checkout</h1>

        {/* Stepper */}
        <div className="flex items-center gap-2 mb-12">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`flex items-center gap-2.5 ${i <= step ? 'text-gold-400' : 'text-noir-600'}`}>
                <div className={`w-7 h-7 flex items-center justify-center text-xs font-mono font-bold border ${i < step ? 'bg-gold-500 border-gold-500 text-noir-950' : i === step ? 'border-gold-500 text-gold-400' : 'border-noir-700 text-noir-600'}`}>
                  {i < step ? '✓' : i + 1}
                </div>
                <span className="text-sm hidden sm:block">{s}</span>
              </div>
              {i < STEPS.length - 1 && <ChevronRight size={14} className="text-noir-700 ml-1" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Forms */}
          <div className="lg:col-span-2">
            {/* Shipping */}
            {step === 0 && (
              <form onSubmit={handleShippingSubmit} className="card p-8 space-y-5">
                <h2 className="text-sm font-mono uppercase tracking-widest text-noir-400 mb-2">Shipping Address</h2>
                <input placeholder="Street address" value={shipping.street} onChange={(e) => setShipping({ ...shipping, street: e.target.value })} className="input-field" />
                <div className="grid grid-cols-2 gap-4">
                  <input placeholder="City" value={shipping.city} onChange={(e) => setShipping({ ...shipping, city: e.target.value })} className="input-field" />
                  <input placeholder="State / Province" value={shipping.state} onChange={(e) => setShipping({ ...shipping, state: e.target.value })} className="input-field" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input placeholder="ZIP / Postal code" value={shipping.zipCode} onChange={(e) => setShipping({ ...shipping, zipCode: e.target.value })} className="input-field" />
                  <input placeholder="Country" value={shipping.country} onChange={(e) => setShipping({ ...shipping, country: e.target.value })} className="input-field" />
                </div>
                <button type="submit" className="btn-primary w-full mt-2">Continue to Payment</button>
              </form>
            )}

            {/* Payment */}
            {step === 1 && (
              <form onSubmit={handlePaymentSubmit} className="card p-8 space-y-5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-mono uppercase tracking-widest text-noir-400">Payment Details</h2>
                  <div className="flex items-center gap-1.5 text-xs text-noir-500">
                    <Lock size={12} /> SSL Secured
                  </div>
                </div>
                <input placeholder="Name on card" value={payment.cardName} onChange={(e) => setPayment({ ...payment, cardName: e.target.value })} className="input-field" />
                <div className="relative">
                  <input
                    placeholder="Card number (demo: any 16 digits)"
                    value={payment.cardNumber}
                    onChange={(e) => setPayment({ ...payment, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 16) })}
                    className="input-field pr-12"
                  />
                  <CreditCard size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-noir-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input placeholder="MM / YY" value={payment.expiry} onChange={(e) => setPayment({ ...payment, expiry: e.target.value })} className="input-field" />
                  <input placeholder="CVV" value={payment.cvv} onChange={(e) => setPayment({ ...payment, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })} className="input-field" />
                </div>
                <p className="text-xs text-noir-600 font-mono">This is a demo — no real payment is processed.</p>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">Back</button>
                  <button type="submit" className="btn-primary flex-1">Review Order</button>
                </div>
              </form>
            )}

            {/* Review */}
            {step === 2 && (
              <div className="card p-8 space-y-6">
                <h2 className="text-sm font-mono uppercase tracking-widest text-noir-400">Review Your Order</h2>

                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item._id} className="flex gap-4 items-center py-3 border-b border-noir-800 last:border-0">
                      <div className="w-14 h-14 bg-noir-800 flex-shrink-0 overflow-hidden">
                        <img src={item.images?.[0]} alt={item.name} className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'; }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-noir-200 truncate">{item.name}</p>
                        <p className="text-xs text-noir-500">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-noir-200">${(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-noir-800/50 p-4 text-sm space-y-1">
                  <p className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-3">Shipping to:</p>
                  <p className="text-noir-300">{shipping.street}, {shipping.city}, {shipping.state} {shipping.zipCode}, {shipping.country}</p>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep(1)} className="btn-secondary flex-1">Back</button>
                  <button onClick={handlePlaceOrder} disabled={placing} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    {placing ? (
                      <><div className="w-4 h-4 border-2 border-noir-700 border-t-noir-950 rounded-full animate-spin" /> Placing...</>
                    ) : (
                      <><Lock size={14} /> Place Order</>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Summary Sidebar */}
          <div>
            <div className="card p-6 sticky top-24">
              <h3 className="text-sm font-mono uppercase tracking-widest text-noir-400 mb-5">Summary</h3>
              <div className="space-y-2 text-sm mb-5">
                <div className="flex justify-between"><span className="text-noir-500">Subtotal</span><span className="text-noir-300">${total.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-noir-500">Shipping</span><span className={shippingCost === 0 ? 'text-green-400 text-xs' : 'text-noir-300'}>{shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}</span></div>
                <div className="flex justify-between"><span className="text-noir-500">Tax</span><span className="text-noir-300">${tax.toFixed(2)}</span></div>
              </div>
              <div className="border-t border-noir-800 pt-4 flex justify-between">
                <span className="font-semibold text-noir-200">Total</span>
                <span className="font-display text-xl text-gold-400">${orderTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
