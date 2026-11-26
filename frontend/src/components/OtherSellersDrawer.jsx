import React from 'react';
import { X, ShieldCheck, Zap, Package, Star, Check } from 'lucide-react';

/**
 * OtherSellersDrawer
 * Slide-over drawer showing all competing seller offers for the active variant,
 * mirroring Amazon's "Other Sellers on Amazon / Compare Offers" panel.
 */
export default function OtherSellersDrawer({
  isOpen,
  onClose,
  productName,
  variantTitle,
  offers = [],
  activeOfferId,
  onSelectOffer,
  onAddToCartWithOffer,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer content */}
      <div className="relative w-full max-w-lg bg-noir-900 border-l border-noir-800 h-full overflow-y-auto flex flex-col z-10 shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-noir-800 flex items-center justify-between sticky top-0 bg-noir-900/95 backdrop-blur-md z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-gold-400 bg-gold-400/10 px-2 py-0.5 border border-gold-400/20">
                Multi-Seller Marketplace
              </span>
              <span className="text-xs font-mono text-noir-400">
                {offers.length} {offers.length === 1 ? 'Offer' : 'Offers Available'}
              </span>
            </div>
            <h2 className="text-lg font-serif text-noir-100 line-clamp-1">{productName}</h2>
            {variantTitle && variantTitle !== 'Standard' && (
              <p className="text-xs font-mono text-noir-400 mt-0.5">Variant: {variantTitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-noir-400 hover:text-noir-100 hover:bg-noir-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Informational Banner */}
        <div className="px-6 py-3 bg-noir-950/60 border-b border-noir-800/80 flex items-center gap-2 text-xs text-noir-400 font-mono">
          <ShieldCheck size={14} className="text-gold-400 flex-shrink-0" />
          <span>All merchants are identity-verified and bound by Luxe Authenticity Guarantee.</span>
        </div>

        {/* Offers List */}
        <div className="p-6 space-y-4 flex-1">
          {offers.map((offer) => {
            const isCurrent = offer.id === activeOfferId;
            const isBuyBox = offer.isBuyBoxWinner;
            const isExpress = offer.fulfillmentType === 'WAREHOUSE';

            return (
              <div
                key={offer.id}
                className={`relative p-5 border rounded transition-all ${
                  isCurrent
                    ? 'border-gold-500/70 bg-gold-500/5 ring-1 ring-gold-500/30'
                    : 'border-noir-800 bg-noir-950/40 hover:border-noir-700'
                }`}
              >
                {/* Badges */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    {isBuyBox && (
                      <span className="px-2 py-0.5 bg-gold-500 text-noir-950 text-[10px] font-mono font-bold uppercase tracking-wider rounded-sm">
                        ★ Featured Offer (Buy Box)
                      </span>
                    )}
                    {isCurrent && !isBuyBox && (
                      <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 border border-blue-500/40 text-[10px] font-mono uppercase tracking-wider rounded-sm">
                        Selected Choice
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-serif text-noir-50 font-bold">
                      ₹{offer.basePrice.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Seller Meta */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-noir-200 font-medium">{offer.sellerName}</span>
                    <div className="flex items-center gap-1 text-gold-400 text-xs font-mono">
                      <Star size={12} className="fill-gold-400 text-gold-400" />
                      <span>{offer.sellerRating || '4.9'}</span>
                      <span className="text-noir-500">(100% positive)</span>
                    </div>
                  </div>

                  {/* Fulfillment mode */}
                  <div className="flex items-center gap-2 text-xs font-mono">
                    {isExpress ? (
                      <div className="flex items-center gap-1.5 text-gold-400">
                        <Zap size={13} className="text-gold-400" />
                        <span>Fulfilled by LUXE Express (1-2 Day Dispatch)</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-noir-400">
                        <Package size={13} className="text-noir-400" />
                        <span>Direct Merchant Dispatch (3-5 Days)</span>
                      </div>
                    )}
                  </div>

                  {/* Stock notice */}
                  <div className="text-[11px] font-mono text-noir-400">
                    {offer.stock > 10 ? (
                      <span className="text-emerald-400">✓ In Stock ({offer.stock} units available)</span>
                    ) : (
                      <span className="text-amber-400">⚠️ Only {offer.stock} units left in stock</span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-noir-800/80 flex items-center gap-3">
                  {isCurrent ? (
                    <div className="flex-1 py-2 text-center text-xs font-mono text-gold-400 bg-gold-400/10 border border-gold-400/30 flex items-center justify-center gap-1.5">
                      <Check size={14} /> Currently Selected for Buy Box
                    </div>
                  ) : (
                    <button
                      onClick={() => onSelectOffer(offer)}
                      className="flex-1 py-2 text-xs font-mono uppercase tracking-wider text-noir-200 hover:text-gold-400 border border-noir-700 hover:border-gold-500 transition-colors"
                    >
                      Select this Seller
                    </button>
                  )}

                  <button
                    onClick={() => onAddToCartWithOffer(offer)}
                    className="px-4 py-2 text-xs font-mono uppercase tracking-wider font-bold bg-gold-500 hover:bg-gold-400 text-noir-950 transition-colors"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 bg-noir-950 border-t border-noir-800 text-center text-[11px] font-mono text-noir-500">
          Have items to sell?{' '}
          <a href="/seller/register" className="text-gold-400 hover:underline">
            Join the LUXE Marketplace
          </a>
        </div>
      </div>
    </div>
  );
}
