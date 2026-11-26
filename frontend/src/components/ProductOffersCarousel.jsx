import React, { useState, useRef } from 'react';
import { Sparkles, ChevronLeft, ChevronRight, X, CreditCard, Tag, Zap, ShieldCheck, Check, Copy } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProductOffersCarousel({
  promotions = [],
  currentPrice = 0,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const scrollRef = useRef(null);

  // Build the complete list of available offers
  const allOffers = [];

  // 1. Dynamic Bank & Card Promotions from API / Props
  if (Array.isArray(promotions) && promotions.length > 0) {
    promotions.forEach((p) => {
      allOffers.push({
        id: p.id || `bank-${p.bankName}`,
        type: 'BANK',
        badge: `💳 ${p.bankName}`,
        title: p.title,
        description: `Get instant discount when paying with eligible ${p.bankName} credit or debit cards.`,
        minSpend: p.minOrderValue || 0,
        maxDiscount: p.maxDiscount || null,
        tag: 'Instant Bank Discount',
        color: 'amber',
      });
    });
  }

  // 2. LUXE Card 5% Statement Credit
  allOffers.push({
    id: 'luxe-card',
    type: 'WALLET',
    badge: '💳 LUXE Card',
    title: 'Instant 5% Cashback on LUXE Store Card',
    description: 'Pay using your linked LUXE Store Credit or Black Tier Card and receive 5% cash back credited to your account statement.',
    minSpend: 0,
    maxDiscount: null,
    tag: 'Store Credit Privilege',
    color: 'emerald',
  });

  // 3. 0% No-Cost EMI
  const emiPerMonth = currentPrice > 0 ? (currentPrice / 6).toFixed(2) : '89.00';
  allOffers.push({
    id: 'no-cost-emi',
    type: 'EMI',
    badge: '⚡ 0% No-Cost EMI',
    title: `From ₹${emiPerMonth}/mo with 0% interest for 6 months`,
    description: 'Pay over 3, 6, or 12 equal monthly installments with zero processing fee and zero interest on all major credit cards.',
    minSpend: 99,
    maxDiscount: null,
    tag: 'Flexible Financing',
    color: 'blue',
  });

  // 4. Special Salon Coupon
  allOffers.push({
    id: 'luxe-15',
    type: 'COUPON',
    badge: '🏷️ Coupon LUXE15',
    title: '15% Off Orders Over ₹100 with code LUXE15',
    description: 'Enjoy 15% instant reduction on orders over ₹100. Enter code LUXE15 at checkout.',
    code: 'LUXE15',
    minSpend: 100,
    maxDiscount: 150,
    tag: 'Private Salon Code',
    color: 'purple',
  });

  const scroll = (direction) => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success(`Coupon code "${code}" copied!`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <>
      <div className="my-4 p-4 rounded-xl bg-slate-50 dark:bg-noir-950/80 border border-slate-200 dark:border-noir-800 space-y-3">
        {/* Header with Title and "View All Offers" Button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-gold-400">
            <Sparkles size={14} className="text-amber-500" />
            <span>Offers & Bank Promotions ({allOffers.length})</span>
          </div>

          <div className="flex items-center gap-2">
            {/* View All Offers button */}
            <button
              type="button"
              onClick={() => {
                setSelectedOffer(null);
                setModalOpen(true);
              }}
              className="text-xs font-bold text-amber-600 dark:text-gold-400 hover:text-amber-700 dark:hover:text-gold-300 transition-colors flex items-center gap-0.5 group"
            >
              <span>View All Offers</span>
              <span className="text-[10px] bg-amber-100 dark:bg-gold-500/20 text-amber-800 dark:text-gold-300 font-bold px-1.5 py-0.2 rounded-full ml-1">
                {allOffers.length}
              </span>
              <span className="group-hover:translate-x-0.5 transition-transform ml-0.5">→</span>
            </button>

            {/* Left / Right Chevron Scroll Buttons */}
            <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-slate-200 dark:border-noir-800">
              <button
                type="button"
                onClick={() => scroll('left')}
                className="w-6 h-6 rounded-full bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 flex items-center justify-center text-slate-600 dark:text-noir-300 hover:text-amber-600 hover:border-amber-400 transition-colors shadow-xs"
                title="Previous Offer"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                className="w-6 h-6 rounded-full bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 flex items-center justify-center text-slate-600 dark:text-noir-300 hover:text-amber-600 hover:border-amber-400 transition-colors shadow-xs"
                title="Next Offer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Scrollable Carousel Container */}
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-noir-700 snap-x snap-mandatory scroll-smooth"
        >
          {allOffers.map((offer) => (
            <div
              key={offer.id}
              onClick={() => {
                setSelectedOffer(offer);
                setModalOpen(true);
              }}
              className="w-[230px] sm:w-[250px] flex-shrink-0 snap-start p-3.5 rounded-xl bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 hover:border-amber-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-amber-700 dark:text-gold-400 font-bold text-xs">
                    {offer.badge}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-slate-400 group-hover:text-amber-600 transition-colors">
                    Offer &gt;
                  </span>
                </div>
                <p className="text-slate-800 dark:text-noir-100 text-xs font-semibold leading-snug line-clamp-2">
                  {offer.title}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-noir-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-noir-400 font-medium">
                <span>
                  {offer.minSpend > 0 ? `Min. spend: ₹${offer.minSpend}` : 'No min. spend'}
                </span>
                <span className="text-amber-600 dark:text-gold-400 font-bold">
                  {offer.maxDiscount ? `Max ₹${offer.maxDiscount}` : 'T&C Apply'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* "View All Offers & Promotions" Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-noir-950/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-xl max-h-[85vh] bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-noir-800 flex items-center justify-between bg-slate-50 dark:bg-noir-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-gold-400">
                  <Tag size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-noir-50">
                    All Available Offers & Discounts
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-noir-400 font-medium">
                    Applicable to this item and eligible at checkout
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-200 dark:bg-noir-800 text-slate-600 dark:text-noir-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body: Scrollable Offers List */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 divide-y divide-slate-100 dark:divide-noir-800/80">
              {allOffers.map((offer, idx) => (
                <div key={offer.id} className={idx > 0 ? 'pt-3.5' : ''}>
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-700 dark:text-gold-400">
                        {offer.badge}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-noir-800 text-slate-600 dark:text-noir-300 px-2 py-0.5 rounded">
                        {offer.tag}
                      </span>
                    </div>

                    {offer.code && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(offer.code)}
                        className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-gold-300 border border-amber-500/30 rounded flex items-center gap-1 transition-colors"
                      >
                        {copiedCode ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                        <span>{offer.code}</span>
                      </button>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-noir-100 mb-1">
                    {offer.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-noir-300 leading-relaxed font-medium">
                    {offer.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-noir-400 bg-slate-50 dark:bg-noir-950 p-2 rounded-lg border border-slate-100 dark:border-noir-800">
                    <span>
                      Min. Order: <strong className="text-slate-800 dark:text-noir-200">₹{offer.minSpend.toFixed(2)}</strong>
                    </span>
                    {offer.maxDiscount && (
                      <span>
                        Max Discount: <strong className="text-emerald-700 dark:text-emerald-400">₹{offer.maxDiscount.toFixed(2)}</strong>
                      </span>
                    )}
                    <span className="text-emerald-600 dark:text-emerald-400 ml-auto flex items-center gap-1">
                      <Check size={12} /> Auto-validates at checkout
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-noir-950/80 border-t border-slate-200 dark:border-noir-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-noir-400 font-medium">
                Enter card number during payment to automatically redeem.
              </span>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Keep backward compatibility export for ApplicablePromotionsBar
export function ApplicablePromotionsBar(props) {
  return <ProductOffersCarousel {...props} />;
}
