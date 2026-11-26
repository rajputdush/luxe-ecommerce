import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Lock,
  CheckCircle,
  ChevronRight,
  MapPin,
  Plus,
  Tag,
  Wallet,
  Check,
  Sparkles,
  X,
  Banknote,
  QrCode,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Edit2,
  Trash2,
  Star,
  Building,
  Home,
  Briefcase,
  Phone,
  User,
} from 'lucide-react';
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

  // Saved Addresses & Address Book Suite
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useCustomAddress, setUseCustomAddress] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US',
    isDefault: false,
  });
  const [savingAddress, setSavingAddress] = useState(false);

  const [shipping, setShipping] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || (typeof window !== 'undefined' ? localStorage.getItem('luxe_postal_code') || '' : ''),
    country: user?.address?.country || 'US',
    label: 'Home',
  });

  const selectSaved = (addr) => {
    if (!addr) return;
    setSelectedAddressId(addr.id);
    setUseCustomAddress(false);
    setShipping({
      fullName: addr.fullName || user?.name || '',
      phone: addr.phone || '',
      street: addr.street,
      city: addr.city,
      state: addr.state,
      zipCode: addr.zipCode,
      country: addr.country || 'US',
      label: addr.label || 'Home',
    });
  };

  const fetchAddresses = async () => {
    try {
      const { data } = await api.get('/auth/addresses');
      setSavedAddresses(data);
      if (data.length > 0) {
        // If current selection is still valid, keep it; otherwise select default
        const currentStillExists = data.find((a) => a.id === selectedAddressId);
        if (currentStillExists) {
          selectSaved(currentStillExists);
        } else {
          const defaultAddr = data.find((a) => a.isDefault) || data[0];
          selectSaved(defaultAddr);
        }
      } else {
        setSelectedAddressId(null);
        setUseCustomAddress(true);
      }
    } catch (err) {
      console.warn('Failed to load address book:', err.message);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const openCreateAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US',
      isDefault: savedAddresses.length === 0,
    });
    setShowAddressModal(true);
  };

  const openEditAddress = (addr, e) => {
    if (e) e.stopPropagation();
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label || 'Home',
      fullName: addr.fullName || '',
      phone: addr.phone || '',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      zipCode: addr.zipCode || '',
      country: addr.country || 'US',
      isDefault: addr.isDefault || false,
    });
    setShowAddressModal(true);
  };

  const handleAddressFormSubmit = async (e) => {
    e.preventDefault();
    if (!addressForm.fullName || !addressForm.phone || !addressForm.street || !addressForm.city || !addressForm.state || !addressForm.zipCode) {
      toast.error('Please complete all required fields');
      return;
    }
    setSavingAddress(true);
    try {
      if (editingAddressId) {
        const { data: updated } = await api.put(`/auth/addresses/${editingAddressId}`, addressForm);
        toast.success('Address updated successfully');
        setShowAddressModal(false);
        await fetchAddresses();
        selectSaved(updated);
      } else {
        const { data: created } = await api.post('/auth/addresses', addressForm);
        toast.success('Address added to your luxury address book!');
        setShowAddressModal(false);
        await fetchAddresses();
        selectSaved(created);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteSavedAddress = async (addrId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Remove this address from your luxury address book?')) return;
    try {
      await api.delete(`/auth/addresses/${addrId}`);
      toast.success('Address removed');
      await fetchAddresses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove address');
    }
  };

  const handleSetDefaultAddress = async (addrId, e) => {
    if (e) e.stopPropagation();
    try {
      await api.put(`/auth/addresses/${addrId}/default`);
      toast.success('Default shipping destination updated');
      await fetchAddresses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set default address');
    }
  };

  const [payment, setPayment] = useState({
    cardName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });

  // Payment channel for remaining amount (or full amount): 'Card' | 'COD' | 'UPI'
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('Card');
  const [upiId, setUpiId] = useState('alex@okaxis');
  const [bankPromoVerifying, setBankPromoVerifying] = useState(false);

  const [bankDiscount, setBankDiscount] = useState({
    discountAmount: 0,
    finalPayable: 0,
    appliedPromoTitle: null,
    promoId: null,
    cardBin: null,
  });

  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);

  // Promo Code & Coupons State
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);

  useEffect(() => {
    if (user) {
      api.get('/wallet/balance')
        .then((res) => {
          setWalletBalance(res.data.balance || 0);
          if (res.data.balance > 0) setUseWallet(true);
        })
        .catch(() => {});
    }
  }, [user]);

  // Debounced live BIN detection on card number
  useEffect(() => {
    const raw = payment.cardNumber.replace(/\D/g, '');
    if (raw.length >= 6 && selectedPaymentMethod === 'Card') {
      const timer = setTimeout(async () => {
        setBankPromoVerifying(true);
        try {
          const { data } = await api.post('/checkout/validate-card-discount', {
            cardNumber: raw,
            cartTotal: total,
          });
          if (data.success && data.discountAmount > 0) {
            setBankDiscount({
              discountAmount: data.discountAmount,
              finalPayable: data.finalPayable,
              appliedPromoTitle: data.appliedPromoTitle,
              promoId: null,
              cardBin: data.cardBin,
            });
          } else {
            setBankDiscount({
              discountAmount: 0,
              finalPayable: total,
              appliedPromoTitle: null,
              promoId: null,
              cardBin: null,
            });
          }
        } catch {
          setBankDiscount({
            discountAmount: 0,
            finalPayable: total,
            appliedPromoTitle: null,
            promoId: null,
            cardBin: null,
          });
        } finally {
          setBankPromoVerifying(false);
        }
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setBankDiscount({
        discountAmount: 0,
        finalPayable: total,
        appliedPromoTitle: null,
        promoId: null,
        cardBin: null,
      });
    }
  }, [payment.cardNumber, selectedPaymentMethod, total]);

  useEffect(() => {
    api.get('/coupons/available')
      .then((res) => {
        if (Array.isArray(res.data)) {
          setAvailableCoupons(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleApplyCoupon = async (codeToTry) => {
    const code = (codeToTry || couponCodeInput || '').trim().toUpperCase();
    if (!code) {
      toast.error('Please enter a promo code');
      return;
    }
    setValidatingCoupon(true);
    try {
      const currentShipping = total > 100 ? 0 : 9.99;
      const { data } = await api.post('/coupons/validate', {
        code,
        cartSubtotal: total,
        shippingCost: currentShipping,
      });

      if (data.valid) {
        setAppliedCoupon({
          ...data.coupon,
          discountAmount: data.discountAmount,
          freeShipping: data.freeShipping,
        });
        setCouponCodeInput(data.coupon.code);
        toast.success(data.message || `Coupon "${data.coupon.code}" applied!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid promo code');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCodeInput('');
    toast('Coupon removed', { icon: '🏷️' });
  };

  const isFreeShipping = total > 100 || appliedCoupon?.freeShipping;
  const shippingCost = isFreeShipping ? 0 : 9.99;
  const tax = total * 0.08;
  const couponSavings = appliedCoupon?.discountAmount || 0;
  const bankSavings = bankDiscount?.discountAmount || 0;
  const discountSavings = couponSavings + bankSavings;
  const grossTotal = Math.max(0, total + shippingCost + tax - discountSavings);
  const walletDeduction = useWallet ? Math.min(walletBalance, grossTotal) : 0;
  const orderTotal = Math.max(0, grossTotal - walletDeduction);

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
    if (orderTotal > 0) {
      if (selectedPaymentMethod === 'Card') {
        if (!payment.cardName.trim() || !payment.cardNumber.trim() || !payment.expiry.trim() || !payment.cvv.trim()) {
          toast.error('Please fill all card payment fields');
          return;
        }
        if (payment.cardNumber.replace(/\D/g, '').length < 15) {
          toast.error('Please enter a valid 16-digit card number');
          return;
        }
      } else if (selectedPaymentMethod === 'UPI') {
        if (!upiId.trim()) {
          toast.error('Please enter your UPI ID');
          return;
        }
      }
      // If COD, no extra inputs required!
    }
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const channelLabel =
        orderTotal === 0
          ? 'LUXE Store Credit Wallet'
          : selectedPaymentMethod === 'COD'
          ? 'Cash on Delivery'
          : selectedPaymentMethod === 'UPI'
          ? `UPI (${upiId})`
          : 'Credit / Debit Card';

      const { data } = await api.post('/orders', {
        items: items.map((i) => ({
          product: i.productId || i._id,
          variantId: i.variantId || undefined,
          sellerOfferId: i.sellerOfferId || undefined,
          quantity: i.quantity,
        })),
        shippingAddress: shipping,
        paymentMethod: channelLabel,
        useWallet,
        couponCode: appliedCoupon?.code || undefined,
        discount: couponSavings,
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
            {/* Shipping Step */}
            {step === 0 && (
              <form onSubmit={handleShippingSubmit} className="card p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-noir-800 gap-3">
                  <div>
                    <h2 className="text-sm font-mono uppercase tracking-widest text-noir-200 font-bold flex items-center gap-2">
                      <MapPin size={16} className="text-gold-400" />
                      Shipping Destination & Address Book
                    </h2>
                    <p className="text-xs text-noir-400 mt-0.5">
                      Select a verified destination or add a new luxury delivery address.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openCreateAddress}
                      className="px-3 py-1.5 bg-gold-500 hover:bg-gold-400 text-noir-950 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 rounded transition-colors shadow-sm"
                    >
                      <Plus size={13} /> Add Address
                    </button>
                    {savedAddresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setUseCustomAddress(!useCustomAddress)}
                        className="text-xs font-mono text-noir-400 hover:text-gold-400 px-2.5 py-1.5 border border-noir-800 hover:border-noir-700 rounded transition-colors"
                      >
                        {useCustomAddress ? 'Use Address Book' : 'Manual Entry'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Saved Address Selection */}
                {savedAddresses.length > 0 && !useCustomAddress ? (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-noir-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                      <span>Saved Addresses ({savedAddresses.length})</span>
                      <span className="text-[11px] text-gold-400/80 font-mono">1-Click Dispatch Ready</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {savedAddresses.map((addr) => {
                        const isSelected = selectedAddressId === addr.id;
                        return (
                          <div
                            key={addr.id}
                            onClick={() => selectSaved(addr)}
                            className={`p-4 border rounded relative cursor-pointer transition-all group ${
                              isSelected
                                ? 'border-gold-500 bg-gold-500/10 shadow-lg shadow-gold-500/5 ring-1 ring-gold-500/40'
                                : 'border-noir-800 bg-noir-900/60 hover:border-noir-700 hover:bg-noir-900'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-mono font-bold text-noir-100 uppercase tracking-wide bg-noir-800 px-2 py-0.5 rounded border border-noir-700">
                                  {addr.label || 'Home'}
                                </span>
                                {addr.isDefault && (
                                  <span className="text-[10px] font-mono text-gold-400 uppercase font-semibold flex items-center gap-1 bg-gold-500/10 border border-gold-500/30 px-1.5 py-0.5 rounded">
                                    <Star size={10} className="fill-gold-400 text-gold-400" /> Default
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={(e) => openEditAddress(addr, e)}
                                  className="p-1 text-noir-400 hover:text-gold-400 transition-colors"
                                  title="Edit address"
                                >
                                  <Edit2 size={12} />
                                </button>
                                {!addr.isDefault && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleSetDefaultAddress(addr.id, e)}
                                    className="p-1 text-noir-400 hover:text-gold-400 transition-colors"
                                    title="Make Default"
                                  >
                                    <Star size={12} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteSavedAddress(addr.id, e)}
                                  className="p-1 text-noir-400 hover:text-red-400 transition-colors"
                                  title="Delete address"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>

                            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                              <User size={12} className="text-gold-400/80" />
                              {addr.fullName}
                            </p>
                            {addr.phone && (
                              <p className="text-[11px] text-noir-400 font-mono mt-0.5 flex items-center gap-1">
                                <Phone size={11} className="text-noir-500" />
                                {addr.phone}
                              </p>
                            )}
                            <p className="text-xs text-noir-300 mt-2 leading-relaxed">
                              {addr.street}, {addr.city}, {addr.state} {addr.zipCode}
                            </p>
                            <p className="text-[11px] font-mono text-noir-500 uppercase mt-1">
                              {addr.country || 'US'}
                            </p>

                            {isSelected && (
                              <div className="absolute top-2.5 right-2.5 text-gold-400">
                                <CheckCircle size={16} className="fill-gold-400/20 text-gold-400" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Custom Address Form */
                  <div className="space-y-4 bg-noir-900/40 p-4 border border-noir-800 rounded">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-mono uppercase tracking-wider text-noir-400">
                        Enter One-Time Shipping Destination
                      </p>
                      {savedAddresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setUseCustomAddress(false)}
                          className="text-xs font-mono text-gold-400 hover:text-gold-300"
                        >
                          Cancel & Use Saved Address
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        placeholder="Recipient full name *"
                        required
                        value={shipping.fullName}
                        onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                        className="input-field"
                      />
                      <input
                        placeholder="Contact phone number *"
                        required
                        value={shipping.phone}
                        onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                        className="input-field"
                      />
                    </div>

                    <input
                      placeholder="Street address *"
                      required
                      value={shipping.street}
                      onChange={(e) => setShipping({ ...shipping, street: e.target.value })}
                      className="input-field"
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        placeholder="City *"
                        required
                        value={shipping.city}
                        onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                        className="input-field"
                      />
                      <input
                        placeholder="State / Province *"
                        required
                        value={shipping.state}
                        onChange={(e) => setShipping({ ...shipping, state: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        placeholder="ZIP / Postal code *"
                        required
                        value={shipping.zipCode}
                        onChange={(e) => setShipping({ ...shipping, zipCode: e.target.value })}
                        className="input-field"
                      />
                      <input
                        placeholder="Country *"
                        required
                        value={shipping.country}
                        onChange={(e) => setShipping({ ...shipping, country: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                <button type="submit" className="btn-primary w-full mt-2 font-mono uppercase text-xs font-bold py-3.5">
                  Continue to Payment
                </button>
              </form>
            )}

            {/* Step 1: Payment Method & Details */}
            {step === 1 && (
              <form onSubmit={handlePaymentSubmit} className="space-y-6">
                {/* Store Credit Wallet Integration */}
                {walletBalance > 0 && (
                  <div className="p-5 bg-noir-900/90 border border-gold-500/30 rounded-lg space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gold-500/15 border border-gold-500/30 flex items-center justify-center text-gold-400">
                          <Wallet size={18} />
                        </div>
                        <div>
                          <p className="text-xs font-mono font-bold text-noir-100 uppercase tracking-wide">
                            LUXE Store Credit Wallet
                          </p>
                          <p className="text-xs text-gold-400 font-mono">
                            Available Balance: <strong>₹{walletBalance.toFixed(2)}</strong>
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-mono font-bold text-gold-400 select-none bg-gold-500/10 px-3.5 py-1.5 rounded border border-gold-500/40 hover:bg-gold-500/20 transition-colors">
                        <input
                          type="checkbox"
                          checked={useWallet}
                          onChange={(e) => setUseWallet(e.target.checked)}
                          className="accent-gold-500 w-4 h-4 cursor-pointer"
                        />
                        Apply Store Credit
                      </label>
                    </div>

                    {useWallet && (
                      <div className="pt-3 border-t border-noir-800 text-xs font-mono">
                        {orderTotal === 0 ? (
                          <div className="flex items-center gap-2 text-green-400 font-bold bg-green-500/10 p-2.5 rounded border border-green-500/20">
                            <CheckCircle size={15} />
                            <span>100% covered by Store Credit (₹{walletDeduction.toFixed(2)}). No card or external payment required!</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between text-noir-300 bg-gold-500/5 p-2.5 rounded border border-gold-500/20 flex-wrap gap-2">
                            <span>Deducting <strong className="text-gold-400">₹{walletDeduction.toFixed(2)}</strong> from wallet credit</span>
                            <span className="text-amber-300 font-bold">Remaining balance to pay: ₹{orderTotal.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* If order is 100% paid by wallet */}
                {orderTotal === 0 ? (
                  <div className="card p-8 text-center space-y-4 border-gold-500/40 bg-gold-500/5">
                    <div className="w-14 h-14 rounded-full bg-gold-500/20 text-gold-400 flex items-center justify-center mx-auto border border-gold-500/30">
                      <ShieldCheck size={28} />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-noir-100">
                      Zero Balance Due
                    </h3>
                    <p className="text-xs text-noir-300 font-sans max-w-md mx-auto leading-relaxed">
                      Your store credit wallet covers 100% of this purchase (₹{walletDeduction.toFixed(2)}). You do not need to enter any card or external payment details.
                    </p>
                    <div className="flex gap-3 pt-3 max-w-xs mx-auto">
                      <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">
                        Back
                      </button>
                      <button type="submit" className="btn-primary flex-1 font-mono uppercase text-xs font-bold py-3">
                        Review Order
                      </button>
                    </div>
                  </div>
                ) : (
                  /* If there is a remaining balance to pay */
                  <div className="space-y-5">
                    {/* Select Payment Method Tabs */}
                    <div className="card p-5 space-y-4">
                      <div>
                        <h3 className="text-xs font-mono uppercase tracking-widest text-noir-400 font-bold">
                          {useWallet && walletDeduction > 0
                            ? `Choose Payment Method for Remaining Balance (₹${orderTotal.toFixed(2)})`
                            : 'Select Payment Method'}
                        </h3>
                        <p className="text-[11px] text-noir-500 mt-0.5">
                          Select how you would like to complete your transaction.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* 1. Credit / Debit Card */}
                        <div
                          onClick={() => setSelectedPaymentMethod('Card')}
                          className={`p-3.5 rounded border cursor-pointer transition-all ${
                            selectedPaymentMethod === 'Card'
                              ? 'border-gold-500 bg-gold-500/10 text-gold-300 shadow-sm'
                              : 'border-noir-800 bg-noir-900/60 text-noir-400 hover:border-noir-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <CreditCard size={16} className={selectedPaymentMethod === 'Card' ? 'text-gold-400' : 'text-noir-500'} />
                            <span className="font-bold text-xs font-mono">Credit / Debit Card</span>
                          </div>
                          <p className="text-[10px] text-noir-400 leading-tight">
                            Visa, MC, Amex • Instant Bank Offers
                          </p>
                        </div>

                        {/* 2. Cash on Delivery (COD) */}
                        <div
                          onClick={() => {
                            setSelectedPaymentMethod('COD');
                            setBankDiscount({ discountAmount: 0, finalPayable: total, appliedPromoTitle: null, promoId: null, cardBin: null });
                          }}
                          className={`p-3.5 rounded border cursor-pointer transition-all ${
                            selectedPaymentMethod === 'COD'
                              ? 'border-gold-500 bg-gold-500/10 text-gold-300 shadow-sm'
                              : 'border-noir-800 bg-noir-900/60 text-noir-400 hover:border-noir-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <Banknote size={16} className={selectedPaymentMethod === 'COD' ? 'text-gold-400' : 'text-noir-500'} />
                            <span className="font-bold text-xs font-mono">Cash on Delivery</span>
                          </div>
                          <p className="text-[10px] text-noir-400 leading-tight">
                            Pay upon delivery via Cash, QR, or Card
                          </p>
                        </div>

                        {/* 3. UPI / Instant Pay */}
                        <div
                          onClick={() => {
                            setSelectedPaymentMethod('UPI');
                            setBankDiscount({ discountAmount: 0, finalPayable: total, appliedPromoTitle: null, promoId: null, cardBin: null });
                          }}
                          className={`p-3.5 rounded border cursor-pointer transition-all ${
                            selectedPaymentMethod === 'UPI'
                              ? 'border-gold-500 bg-gold-500/10 text-gold-300 shadow-sm'
                              : 'border-noir-800 bg-noir-900/60 text-noir-400 hover:border-noir-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <QrCode size={16} className={selectedPaymentMethod === 'UPI' ? 'text-gold-400' : 'text-noir-500'} />
                            <span className="font-bold text-xs font-mono">UPI / Instant Pay</span>
                          </div>
                          <p className="text-[10px] text-noir-400 leading-tight">
                            Google Pay, PhonePe, Paytm, BHIM
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* METHOD A: CARD FORM */}
                    {selectedPaymentMethod === 'Card' && (
                      <div className="card p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-noir-800 pb-3">
                          <h4 className="text-xs font-mono uppercase tracking-widest text-noir-300 font-bold flex items-center gap-2">
                            <CreditCard size={15} className="text-gold-400" />
                            <span>Card Payment Details</span>
                          </h4>
                          <span className="text-[11px] font-mono text-noir-500 flex items-center gap-1">
                            <Lock size={12} /> 256-Bit SSL Encrypted
                          </span>
                        </div>

                        {/* Bank Offer Chips / Quick Autofill */}
                        <div className="p-3 rounded bg-noir-950/80 border border-noir-800 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-gold-400 flex items-center gap-1 font-bold">
                              <Sparkles size={12} /> Active Bank Offers (Auto-applied upon entering card number):
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                            <button
                              type="button"
                              onClick={() => {
                                setPayment((prev) => ({
                                  ...prev,
                                  cardName: prev.cardName || 'Alexander Wright',
                                  cardNumber: '4111 1122 3344 5566',
                                  expiry: '12/28',
                                  cvv: '842',
                                }));
                              }}
                              className="px-2.5 py-1 rounded bg-noir-900 hover:bg-gold-500/20 text-gold-300 border border-gold-500/30 hover:border-gold-400 transition-colors flex items-center gap-1 cursor-pointer"
                              title="Click to fill test HDFC Card"
                            >
                              <span>💳 HDFC (₹50 Flat Off)</span>
                              <span className="text-[9px] text-noir-500">• Test Autofill</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setPayment((prev) => ({
                                  ...prev,
                                  cardName: prev.cardName || 'Alexander Wright',
                                  cardNumber: '5241 2300 1122 3344',
                                  expiry: '09/27',
                                  cvv: '315',
                                }));
                              }}
                              className="px-2.5 py-1 rounded bg-noir-900 hover:bg-gold-500/20 text-gold-300 border border-gold-500/30 hover:border-gold-400 transition-colors flex items-center gap-1 cursor-pointer"
                              title="Click to fill test ICICI Card"
                            >
                              <span>💳 ICICI (10% Off)</span>
                              <span className="text-[9px] text-noir-500">• Test Autofill</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setPayment((prev) => ({
                                  ...prev,
                                  cardName: prev.cardName || 'Alexander Wright',
                                  cardNumber: '6011 0022 3344 5566',
                                  expiry: '05/29',
                                  cvv: '907',
                                }));
                              }}
                              className="px-2.5 py-1 rounded bg-noir-900 hover:bg-gold-500/20 text-gold-300 border border-gold-500/30 hover:border-gold-400 transition-colors flex items-center gap-1 cursor-pointer"
                              title="Click to fill test Axis Card"
                            >
                              <span>💳 Axis (5% Off)</span>
                              <span className="text-[9px] text-noir-500">• Test Autofill</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label className="text-[10px] font-mono uppercase text-noir-400 mb-1 block">
                              Name on Card *
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Alexander Wright"
                              value={payment.cardName}
                              onChange={(e) => setPayment({ ...payment, cardName: e.target.value })}
                              className="input-field"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-mono uppercase text-noir-400 mb-1 block">
                              Card Number (16 Digits) *
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                placeholder="4111 1122 3344 5566"
                                value={payment.cardNumber}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                                  const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
                                  setPayment({ ...payment, cardNumber: formatted });
                                }}
                                className="input-field pr-12 font-mono text-xs"
                              />
                              <CreditCard size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-noir-500" />
                            </div>

                            {/* Live BIN discount status feedback */}
                            {bankPromoVerifying && (
                              <p className="text-[11px] text-gold-400 font-mono mt-1 flex items-center gap-1">
                                <Loader2 size={11} className="animate-spin" /> Verifying bank promotion...
                              </p>
                            )}

                            {bankDiscount?.discountAmount > 0 && (
                              <div className="mt-2 p-2.5 rounded bg-green-950/40 border border-green-800 text-xs text-green-300 flex items-center justify-between font-mono">
                                <div className="flex items-center gap-2">
                                  <CheckCircle size={14} className="text-green-400" />
                                  <span>{bankDiscount.appliedPromoTitle} applied!</span>
                                </div>
                                <span className="font-bold text-green-400">
                                  -₹{bankDiscount.discountAmount.toFixed(2)}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="text-[10px] font-mono uppercase text-noir-400 mb-1 block">
                                Expiration Date *
                              </label>
                              <input
                                type="text"
                                placeholder="MM / YY"
                                value={payment.expiry}
                                onChange={(e) => setPayment({ ...payment, expiry: e.target.value })}
                                className="input-field font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-mono uppercase text-noir-400 mb-1 block">
                                Security Code (CVV) *
                              </label>
                              <input
                                type="password"
                                placeholder="CVV"
                                maxLength={4}
                                value={payment.cvv}
                                onChange={(e) => setPayment({ ...payment, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                                className="input-field font-mono text-xs"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-3 pt-3">
                          <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">
                            Back
                          </button>
                          <button type="submit" className="btn-primary flex-1 font-mono uppercase text-xs font-bold py-3.5">
                            Review Order
                          </button>
                        </div>
                      </div>
                    )}

                    {/* METHOD B: CASH ON DELIVERY */}
                    {selectedPaymentMethod === 'COD' && (
                      <div className="card p-6 space-y-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
                            <Banknote size={20} />
                          </div>
                          <div>
                            <h4 className="text-sm font-display text-noir-100 font-bold">
                              Cash / Pay on Delivery
                            </h4>
                            <p className="text-xs text-noir-400">
                              Pay in cash or scan delivery agent UPI QR when your luxury shipment arrives.
                            </p>
                          </div>
                        </div>

                        <div className="p-4 rounded bg-noir-950/70 border border-noir-800 text-xs font-mono space-y-2">
                          <div className="flex justify-between text-noir-300">
                            <span>Amount to Pay at Doorstep:</span>
                            <span className="text-gold-400 font-bold font-display text-base">
                              ₹{orderTotal.toFixed(2)}
                            </span>
                          </div>
                          {useWallet && walletDeduction > 0 && (
                            <div className="flex justify-between text-gold-400/80 text-[11px] pt-1 border-t border-noir-900">
                              <span>Wallet Store Credit Applied:</span>
                              <span>-₹{walletDeduction.toFixed(2)}</span>
                            </div>
                          )}
                          <p className="text-[10px] text-noir-500 pt-1">
                            * No advance card payment is required. Safe inspection upon courier arrival.
                          </p>
                        </div>

                        <div className="flex gap-3 pt-2">
                          <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">
                            Back
                          </button>
                          <button type="submit" className="btn-primary flex-1 font-mono uppercase text-xs font-bold py-3.5">
                            Continue to Review
                          </button>
                        </div>
                      </div>
                    )}

                    {/* METHOD C: UPI / INSTANT PAY */}
                    {selectedPaymentMethod === 'UPI' && (
                      <div className="card p-6 space-y-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 flex-shrink-0">
                            <QrCode size={20} />
                          </div>
                          <div>
                            <h4 className="text-sm font-display text-noir-100 font-bold">
                              UPI Instant Payment
                            </h4>
                            <p className="text-xs text-noir-400">
                              Instant payment authorization via any UPI App.
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <label className="text-[10px] font-mono uppercase text-noir-400 block">
                            Enter Virtual Payment Address (UPI ID)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              placeholder="username@okhdfcbank"
                              className="input-field text-xs font-mono flex-1"
                            />
                            <span className="px-3 py-2 bg-noir-800 border border-noir-700 rounded text-xs font-mono text-green-400 flex items-center gap-1 font-semibold">
                              <CheckCircle size={13} /> Verified
                            </span>
                          </div>

                          <div className="flex gap-2 pt-1 flex-wrap">
                            {['alex@okhdfcbank', 'alex@okaxis', 'alex@okicici'].map((id) => (
                              <button
                                key={id}
                                type="button"
                                onClick={() => setUpiId(id)}
                                className="px-2 py-1 bg-noir-900 border border-noir-800 hover:border-gold-500/40 text-[10px] font-mono text-noir-400 hover:text-gold-300 rounded transition-colors cursor-pointer"
                              >
                                {id}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                          <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">
                            Back
                          </button>
                          <button type="submit" className="btn-primary flex-1 font-mono uppercase text-xs font-bold py-3.5">
                            Continue to Review
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </form>
            )}

            {/* Review */}
            {step === 2 && (
              <div className="card p-8 space-y-6">
                <h2 className="text-sm font-mono uppercase tracking-widest text-noir-400">Review Your Order</h2>

                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.cartItemId || item._id} className="flex gap-4 items-center py-3 border-b border-noir-800 last:border-0">
                      <div className="w-14 h-14 bg-noir-800 flex-shrink-0 overflow-hidden">
                        <img src={item.images?.[0]} alt={item.name} className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'; }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-noir-200 truncate">{item.name}</p>
                        <div className="flex items-center gap-2 text-[11px] font-mono text-noir-400">
                          <span>Sold by: <strong className="text-gold-400">{item.sellerName || 'LUXE Official'}</strong></span>
                          <span>•</span>
                          <span className="uppercase text-noir-500">{item.fulfillmentType === 'WAREHOUSE' ? 'Luxe Express' : 'Direct'}</span>
                        </div>
                        <p className="text-xs text-noir-500">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-noir-200">₹{(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-noir-800/50 p-4 text-sm space-y-1.5 rounded border border-noir-700/60">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-mono uppercase tracking-widest text-noir-400">Shipping to:</p>
                      {shipping.label && (
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-gold-500/10 text-gold-400 border border-gold-500/30 rounded uppercase font-bold">
                          {shipping.label}
                        </span>
                      )}
                    </div>
                    {shipping.fullName && (
                      <p className="text-noir-100 font-semibold text-xs flex items-center gap-1.5">
                        <User size={12} className="text-gold-400" />
                        {shipping.fullName} {shipping.phone ? <span className="text-noir-400 font-mono font-normal">({shipping.phone})</span> : null}
                      </p>
                    )}
                    <p className="text-noir-200 font-medium text-xs">{shipping.street}</p>
                    <p className="text-noir-400 text-xs">{shipping.city}, {shipping.state} {shipping.zipCode}, {shipping.country}</p>
                  </div>

                  <div className="bg-noir-800/50 p-4 text-sm space-y-1 rounded border border-noir-700/60">
                    <p className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Payment Method:</p>
                    <p className="text-noir-200 font-mono text-xs font-bold">
                      {orderTotal === 0
                        ? 'LUXE Store Credit Wallet (100% Covered)'
                        : useWallet && walletDeduction > 0
                        ? `Split: Wallet (₹${walletDeduction.toFixed(2)}) + ${
                            selectedPaymentMethod === 'COD'
                              ? 'Cash on Delivery'
                              : selectedPaymentMethod === 'UPI'
                              ? `UPI (${upiId})`
                              : `Card (•••• ${payment.cardNumber.replace(/\s/g, '').slice(-4) || '••••'})`
                          }`
                        : selectedPaymentMethod === 'COD'
                        ? 'Cash on Delivery'
                        : selectedPaymentMethod === 'UPI'
                        ? `UPI (${upiId})`
                        : `Credit / Debit Card (•••• ${payment.cardNumber.replace(/\s/g, '').slice(-4) || '••••'})`}
                    </p>
                    <p className="text-gold-400 font-mono text-xs font-semibold mt-1">
                      Payable Now / On Delivery: ₹{orderTotal.toFixed(2)}
                    </p>
                  </div>
                </div>

                {appliedCoupon && (
                  <div className="bg-gold-500/10 border border-gold-500/30 p-3.5 rounded flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Tag size={14} className="text-gold-400" />
                      <div>
                        <span className="font-mono font-bold text-gold-300 mr-2">{appliedCoupon.code}</span>
                        <span className="text-noir-300">{appliedCoupon.title}</span>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-green-400">
                      {appliedCoupon.freeShipping ? 'Free Shipping' : `-₹${couponSavings.toFixed(2)}`}
                    </span>
                  </div>
                )}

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
            <div className="card p-6 sticky top-24 space-y-6">
              <h3 className="text-sm font-mono uppercase tracking-widest text-noir-400">Order Summary</h3>

              {/* Promo Code Input & Available Coupons */}
              <div className="bg-noir-900/90 border border-noir-800 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider">
                  <span className="flex items-center gap-1.5 text-gold-400 font-bold">
                    <Tag size={13} />
                    <span>Promo & Coupon Offers</span>
                  </span>
                  {appliedCoupon && (
                    <span className="text-[10px] text-green-400 font-mono bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/20">
                      Active
                    </span>
                  )}
                </div>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-gold-500/10 border border-gold-500/30 rounded p-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded bg-gold-500/20 text-gold-400 flex items-center justify-center flex-shrink-0">
                        <Check size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-gold-300 tracking-wider">{appliedCoupon.code}</span>
                          <span className="text-[10px] bg-green-500/20 text-green-400 px-1 rounded font-mono font-bold">
                            {appliedCoupon.freeShipping ? 'FREE SHIP' : `-₹${couponSavings.toFixed(2)}`}
                          </span>
                        </div>
                        <p className="text-[11px] text-noir-400 truncate">{appliedCoupon.title}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-noir-500 hover:text-red-400 transition-colors p-1 flex-shrink-0 ml-2"
                      title="Remove coupon"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleApplyCoupon();
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      placeholder="e.g. LUXE15"
                      value={couponCodeInput}
                      onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                      className="input-field text-xs font-mono tracking-wider uppercase py-2 flex-1"
                    />
                    <button
                      type="submit"
                      disabled={validatingCoupon || !couponCodeInput.trim()}
                      className="btn-primary text-xs font-mono font-bold px-3 py-2 disabled:opacity-50"
                    >
                      {validatingCoupon ? '...' : 'Apply'}
                    </button>
                  </form>
                )}

                {/* Available Coupon Quick-Picks */}
                {availableCoupons.length > 0 && !appliedCoupon && (
                  <div className="space-y-1.5 pt-2 border-t border-noir-800/80">
                    <span className="text-[10px] font-mono text-noir-500 uppercase tracking-wider block">
                      Click to apply an offer:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {availableCoupons.map((c) => {
                        const qualifies = total >= c.minOrderValue;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleApplyCoupon(c.code)}
                            disabled={!qualifies}
                            className={`group text-left px-2 py-1 rounded border text-[11px] font-mono transition-all flex items-center gap-1.5 ${
                              qualifies
                                ? 'bg-noir-950 border-gold-500/30 text-gold-300 hover:border-gold-500 hover:bg-gold-500/10 cursor-pointer'
                                : 'bg-noir-950/40 border-noir-800 text-noir-600 cursor-not-allowed opacity-60'
                            }`}
                            title={qualifies ? c.description : `Spend ₹${c.minOrderValue} to qualify`}
                          >
                            <span className="font-bold tracking-wide">{c.code}</span>
                            <span className="text-[10px] text-noir-400 group-hover:text-gold-400">
                              {c.couponType === 'PERCENTAGE'
                                ? `(${c.discountValue}% OFF)`
                                : c.couponType === 'FLAT'
                                ? `(₹${c.discountValue} OFF)`
                                : '(Free Ship)'}
                            </span>
                            {!qualifies && (
                              <span className="text-[9px] text-amber-500/80 ml-0.5">
                                [Min ₹{c.minOrderValue}]
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Price Line Items */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-noir-500">Subtotal</span>
                  <span className="text-noir-300">₹{total.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-noir-500">Shipping</span>
                  {shippingCost === 0 ? (
                    <span className="flex items-center gap-1.5">
                      <span className="line-through text-[11px] text-noir-600">₹9.99</span>
                      <span className="text-green-400 font-mono text-xs font-bold">FREE</span>
                    </span>
                  ) : (
                    <span className="text-noir-300">₹{shippingCost.toFixed(2)}</span>
                  )}
                </div>

                <div className="flex justify-between">
                  <span className="text-noir-500">Estimated Tax (8%)</span>
                  <span className="text-noir-300">₹{tax.toFixed(2)}</span>
                </div>

                {appliedCoupon && couponSavings > 0 && (
                  <div className="flex justify-between text-green-400 font-bold font-mono text-xs">
                    <span>Promo Discount ({appliedCoupon.code})</span>
                    <span>-₹{couponSavings.toFixed(2)}</span>
                  </div>
                )}

                {appliedCoupon && appliedCoupon.freeShipping && (
                  <div className="flex justify-between text-green-400 font-bold font-mono text-xs">
                    <span>Courier Waiver ({appliedCoupon.code})</span>
                    <span>-₹9.99</span>
                  </div>
                )}

                {bankSavings > 0 && (
                  <div className="flex justify-between text-green-400 font-bold font-mono text-xs">
                    <span>Bank Discount ({bankDiscount.cardBin})</span>
                    <span>-₹{bankSavings.toFixed(2)}</span>
                  </div>
                )}

                {walletDeduction > 0 && (
                  <div className="flex justify-between text-gold-400 font-bold font-mono text-xs">
                    <span>Store Credit Wallet</span>
                    <span>-₹{walletDeduction.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-noir-800 pt-4 flex justify-between items-baseline">
                <span className="font-semibold text-noir-200">Total</span>
                <div className="text-right">
                  {discountSavings > 0 && (
                    <span className="text-xs text-noir-500 line-through block font-mono">
                      ₹{(total + (total > 100 ? 0 : 9.99) + tax).toFixed(2)}
                    </span>
                  )}
                  <span className="font-display text-2xl text-gold-400">₹{orderTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Address Book Modal (Add / Edit Destination) */}
        {showAddressModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-noir-950/85 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="relative w-full max-w-lg bg-noir-900 border border-noir-700 rounded-sm shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-noir-800 pb-4">
                <div>
                  <h3 className="text-base font-serif text-white flex items-center gap-2">
                    <MapPin size={18} className="text-gold-400" />
                    {editingAddressId ? 'Edit Shipping Address' : 'Add Luxury Shipping Address'}
                  </h3>
                  <p className="text-xs text-noir-400 mt-0.5">
                    {editingAddressId ? 'Update your saved destination details' : 'Save this address for fast 1-click future checkouts'}
                  </p>
                </div>
                <button
                  onClick={() => setShowAddressModal(false)}
                  className="text-noir-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddressFormSubmit} className="space-y-4">
                {/* Destination Label Preset Chips */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 mb-2">
                    Destination Label
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['Home', 'Office', 'Penthouse', 'Private Estate', 'Studio'].map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setAddressForm({ ...addressForm, label: lbl })}
                        className={`px-3 py-1 text-xs font-mono rounded transition-colors ${
                          addressForm.label === lbl
                            ? 'bg-gold-500 text-noir-950 font-bold shadow-sm'
                            : 'bg-noir-800 text-noir-300 hover:bg-noir-700'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                      Recipient Full Name *
                    </label>
                    <input
                      required
                      placeholder="e.g. Alexander Wright"
                      value={addressForm.fullName}
                      onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                      Contact Phone *
                    </label>
                    <input
                      required
                      placeholder="e.g. +1 (310) 555-0199"
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                    Street Address & Suite / Unit *
                  </label>
                  <input
                    required
                    placeholder="e.g. 742 Evergreen Terrace, Penthouse B"
                    value={addressForm.street}
                    onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                      City *
                    </label>
                    <input
                      required
                      placeholder="e.g. Beverly Hills"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                      State / Province *
                    </label>
                    <input
                      required
                      placeholder="e.g. CA"
                      value={addressForm.state}
                      onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                      ZIP / Postal Code *
                    </label>
                    <input
                      required
                      placeholder="e.g. 90210"
                      value={addressForm.zipCode}
                      onChange={(e) => setAddressForm({ ...addressForm, zipCode: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1">
                      Country *
                    </label>
                    <input
                      required
                      placeholder="US"
                      value={addressForm.country}
                      onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                    className="accent-gold-500 w-4 h-4 rounded"
                  />
                  <span className="text-xs font-mono text-noir-300">
                    Set as my primary default shipping address
                  </span>
                </label>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(false)}
                    className="px-4 py-2 border border-noir-700 text-noir-300 hover:text-white text-xs font-mono uppercase rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="btn-primary text-xs font-mono uppercase font-bold px-5 py-2.5 flex items-center gap-1.5 shadow-md"
                  >
                    {savingAddress ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <Check size={13} /> {editingAddressId ? 'Update & Select' : 'Save & Deliver Here'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
