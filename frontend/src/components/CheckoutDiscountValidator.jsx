import React, { useState, useEffect } from 'react';
import { Tag, CreditCard, CheckCircle2, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import api from '../utils/api';

/**
 * Product Page Promotional Badges Component
 */
export function ApplicablePromotionsBar({ promotions = [] }) {
  if (!promotions || promotions.length === 0) return null;

  return (
    <div className="my-4 p-4 rounded-xl bg-slate-50 dark:bg-noir-950/80 border border-slate-200 dark:border-noir-800 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-gold-400">
        <Sparkles size={14} className="text-amber-500" />
        <span>Active Bank & Card Promotions</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        {promotions.map((promo) => (
          <div
            key={promo.id}
            className="p-3.5 rounded-lg bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 flex flex-col justify-between hover:border-amber-400 shadow-sm transition-all"
          >
            <div>
              <span className="text-amber-700 dark:text-gold-400 font-bold block mb-1 text-xs">
                💳 {promo.bankName}
              </span>
              <p className="text-slate-800 dark:text-noir-100 text-xs font-semibold leading-snug">
                {promo.title}
              </p>
            </div>
            <span className="text-xs text-slate-500 dark:text-noir-400 mt-2 font-medium block">
              Min. spend: ₹{promo.minOrderValue.toFixed(2)}
              {promo.maxDiscount ? ` · Max off: ₹${promo.maxDiscount.toFixed(2)}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Interactive Checkout Card BIN Validation & Instant Discount Engine
 */
export default function CheckoutDiscountValidator({
  cartTotal = 0,
  onDiscountChange,
}) {
  const [promotions, setPromotions] = useState([]);
  const [selectedPromoId, setSelectedPromoId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [discountInfo, setDiscountInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch active bank promotions eligible for the current cart total
  useEffect(() => {
    api.get(`/checkout/promotions?minOrder=${cartTotal}`)
      .then(({ data }) => {
        setPromotions(data);
        if (data.length > 0 && !selectedPromoId) {
          setSelectedPromoId(data[0].id);
        }
      })
      .catch((err) => console.error('Failed to load promotions:', err));
  }, [cartTotal]);

  // Debounced real-time BIN validation as user types card number
  useEffect(() => {
    const rawDigits = cardNumber.replace(/\D/g, '');

    if (rawDigits.length >= 6 && selectedPromoId && cartTotal > 0) {
      const timer = setTimeout(() => {
        handleBinValidation(rawDigits, selectedPromoId);
      }, 350);

      return () => clearTimeout(timer);
    } else {
      setDiscountInfo(null);
      setErrorMsg('');
      if (onDiscountChange) {
        onDiscountChange({ discountAmount: 0, finalPayable: cartTotal, promoId: null });
      }
    }
  }, [cardNumber, selectedPromoId, cartTotal]);

  const handleCardInputChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
  };

  const handleBinValidation = async (sanitizedCard, promoId) => {
    setIsValidating(true);
    setErrorMsg('');

    try {
      const { data } = await api.post('/checkout/validate-card-discount', {
        promoId,
        cardNumber: sanitizedCard,
        cartTotal,
      });

      if (data.success) {
        setDiscountInfo(data);
        setErrorMsg('');
        if (onDiscountChange) {
          onDiscountChange({
            discountAmount: data.discountAmount,
            finalPayable: data.finalPayable,
            appliedPromoTitle: data.appliedPromoTitle,
            promoId,
            cardBin: data.cardBin,
          });
        }
      } else {
        setDiscountInfo(null);
        setErrorMsg(data.message || 'Card is not eligible for this promotion.');
        if (onDiscountChange) {
          onDiscountChange({ discountAmount: 0, finalPayable: cartTotal, promoId: null });
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'This card does not qualify for the selected promotion.';
      setDiscountInfo(null);
      setErrorMsg(msg);
      if (onDiscountChange) {
        onDiscountChange({ discountAmount: 0, finalPayable: cartTotal, promoId: null });
      }
    } finally {
      setIsValidating(false);
    }
  };

  const finalPayable = discountInfo ? discountInfo.finalPayable : cartTotal;
  const savings = discountInfo ? discountInfo.discountAmount : 0;

  return (
    <div className="card p-5 border-noir-700 bg-noir-900/90 rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-mono uppercase tracking-wider font-bold text-noir-200 flex items-center gap-2">
          <CreditCard size={16} className="text-gold-500" />
          <span>Instant Bank & Card Discounts</span>
        </h4>
        {isValidating && (
          <span className="text-xs font-mono text-gold-400 flex items-center gap-1.5 animate-pulse">
            <Loader2 size={12} className="animate-spin" /> Verifying BIN...
          </span>
        )}
      </div>

      {/* Select Promotion Offer */}
      {promotions.length > 0 ? (
        <div className="space-y-2">
          <label className="text-[11px] font-mono uppercase text-noir-400 block">
            Select Active Bank Promotion:
          </label>
          <div className="space-y-1.5">
            {promotions.map((promo) => (
              <label
                key={promo.id}
                className={`flex items-start gap-3 p-3 border rounded cursor-pointer transition-all ${
                  selectedPromoId === promo.id
                    ? 'border-gold-500 bg-gold-500/10 text-gold-300'
                    : 'border-noir-800 bg-noir-950/60 text-noir-400 hover:border-noir-700'
                }`}
              >
                <input
                  type="radio"
                  name="bankPromo"
                  value={promo.id}
                  checked={selectedPromoId === promo.id}
                  onChange={() => setSelectedPromoId(promo.id)}
                  className="mt-0.5 accent-gold-500"
                />
                <div className="text-xs font-sans">
                  <span className="font-semibold text-noir-100 block">
                    {promo.bankName} — {promo.title}
                  </span>
                  <span className="text-[11px] text-noir-500 font-mono">
                    Min. spend: ₹{promo.minOrderValue.toFixed(2)}
                    {promo.maxDiscount ? ` · Max discount: ₹${promo.maxDiscount.toFixed(2)}` : ''}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-noir-500 font-mono">
          No bank promotions currently active for orders under ₹{cartTotal.toFixed(2)}.
        </p>
      )}

      {/* Card Input for BIN matching */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-mono uppercase text-noir-400 block">
          Enter Card Number (Validates 6-Digit BIN):
        </label>
        <div className="relative">
          <input
            type="text"
            value={cardNumber}
            onChange={handleCardInputChange}
            placeholder="e.g. 4111 1122 3344 5566"
            className={`input-field font-mono text-xs pr-28 ${
              discountInfo
                ? 'border-green-500 text-green-300'
                : errorMsg
                ? 'border-red-500'
                : ''
            }`}
          />
          {discountInfo && (
            <span className="absolute right-3 top-3 text-[11px] font-mono font-bold text-green-400 flex items-center gap-1">
              <CheckCircle2 size={13} /> -₹{savings.toFixed(2)}
            </span>
          )}
        </div>
        <p className="text-[10px] text-noir-500 font-mono">
          Test BINs: HDFC (411111), ICICI (524123), Axis (601100).
        </p>
      </div>

      {/* Error Feedback */}
      {errorMsg && (
        <div className="p-2.5 rounded bg-red-950/40 border border-red-900/60 text-xs text-red-400 font-sans flex items-center gap-2">
          <AlertCircle size={14} className="flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Discount Success Banner */}
      {discountInfo && (
        <div className="p-3 rounded bg-green-950/40 border border-green-800 text-xs text-green-300 flex items-center justify-between font-mono">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-green-400" />
            <div>
              <p className="font-bold">{discountInfo.appliedPromoTitle}</p>
              <p className="text-[10px] text-green-400/80">
                BIN {discountInfo.cardBin} verified & applied
              </p>
            </div>
          </div>
          <span className="text-sm font-bold text-green-400">
            -₹{savings.toFixed(2)}
          </span>
        </div>
      )}

      {/* Dynamic Breakdown */}
      <div className="pt-3 border-t border-noir-800 text-xs font-mono space-y-1.5">
        <div className="flex justify-between text-noir-400">
          <span>Order Subtotal:</span>
          <span>₹{cartTotal.toFixed(2)}</span>
        </div>
        {discountInfo && (
          <div className="flex justify-between text-green-400 font-bold">
            <span>Instant Bank Discount:</span>
            <span>-₹{savings.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-noir-100 font-bold text-sm pt-1 border-t border-dashed border-noir-800">
          <span>Final Payable:</span>
          <span className="text-gold-400 font-display text-base">
            ₹{finalPayable.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
