import React, { useState, useMemo } from 'react';
import { Plus, Check, ShoppingBag, Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

/**
 * FrequentlyBoughtTogether
 * Amazon-style bundle recommendation block showing current PDP item
 * alongside complementary items with dynamic bundle price calculation,
 * bundle savings discount badge, and 1-click batch add to cart.
 */
export default function FrequentlyBoughtTogether({
  mainProduct,
  mainOffer,
  mainVariant,
  complementaryProducts = [],
  onAddToCart,
}) {
  if (!mainProduct || !complementaryProducts || complementaryProducts.length === 0) {
    return null;
  }

  // Pick up to 2 complementary products
  const bundleCandidates = complementaryProducts.slice(0, 2);

  // Normalize all items into a bundle items array
  const allBundleItems = useMemo(() => {
    const mainPrice = mainOffer
      ? Number(mainOffer.basePrice)
      : mainVariant
      ? Number(mainVariant.price)
      : Number(mainProduct.price);

    const mainItem = {
      id: mainProduct._id || mainProduct.id,
      product: mainProduct,
      variant: mainVariant,
      offer: mainOffer,
      name: mainProduct.name,
      price: mainPrice,
      image:
        mainProduct.images?.[0] ||
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
      isMain: true,
    };

    const extras = bundleCandidates.map((comp) => {
      const price = Number(comp.price || 99);
      return {
        id: comp._id || comp.id,
        product: comp,
        variant: null,
        offer: null,
        name: comp.name,
        price,
        image:
          comp.images?.[0] ||
          'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400',
        isMain: false,
      };
    });

    return [mainItem, ...extras];
  }, [mainProduct, mainOffer, mainVariant, bundleCandidates]);

  // Track checked items (all checked by default)
  const [selectedIds, setSelectedIds] = useState(() =>
    allBundleItems.map((item) => item.id)
  );

  const toggleItem = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        // Keep at least one item selected
        if (prev.length <= 1) {
          toast.error('At least one item must remain selected in bundle');
          return prev;
        }
        return prev.filter((i) => i !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const selectedItems = allBundleItems.filter((item) => selectedIds.includes(item.id));
  const rawTotal = selectedItems.reduce((acc, curr) => acc + curr.price, 0);

  // 10% bundle discount if 2 or more items are selected
  const hasBundleDiscount = selectedItems.length >= 2;
  const bundleDiscountPercent = hasBundleDiscount ? 0.1 : 0;
  const bundleSavings = rawTotal * bundleDiscountPercent;
  const finalBundlePrice = rawTotal - bundleSavings;

  const handleAddBundleToCart = () => {
    if (selectedItems.length === 0) return;

    selectedItems.forEach((item) => {
      if (item.isMain) {
        onAddToCart(item.product, 1, item.variant, item.offer);
      } else {
        onAddToCart(item.product, 1);
      }
    });

    toast.success(
      `Added ${selectedItems.length} items to your cart! ${
        hasBundleDiscount ? `Saved ₹${bundleSavings.toFixed(2)} with bundle` : ''
      }`
    );
  };

  return (
    <section className="mb-16 pt-12 border-t border-noir-800">
      <div className="max-w-2xl mb-6">
        <span className="text-xs font-mono tracking-[0.25em] uppercase text-gold-500 font-semibold block mb-1">
          Curated Ensemble
        </span>
        <h2 className="font-display text-2xl sm:text-3xl text-noir-50 flex items-center gap-2">
          Frequently Bought Together <Sparkles size={20} className="text-gold-400" />
        </h2>
        <p className="text-xs text-noir-400 font-sans mt-1">
          Pair this timepiece or luxury essential with complementary items recommended by clients.
        </p>
      </div>

      <div className="p-6 bg-noir-950/80 border border-noir-800 rounded-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Visual Row with '+' connectors */}
          <div className="lg:col-span-7 flex flex-wrap items-center justify-center sm:justify-start gap-4">
            {allBundleItems.map((item, idx) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <React.Fragment key={item.id}>
                  {idx > 0 && (
                    <div className="flex items-center justify-center w-7 h-7 rounded-full bg-noir-900 border border-noir-800 text-gold-400 font-bold text-sm select-none">
                      <Plus size={14} />
                    </div>
                  )}

                  <div
                    onClick={() => toggleItem(item.id)}
                    className={`group cursor-pointer relative w-28 sm:w-32 bg-noir-900 border rounded p-2.5 text-center transition-all ${
                      isSelected
                        ? 'border-gold-500/60 shadow-lg shadow-gold-500/5'
                        : 'border-noir-800 opacity-40 hover:opacity-75'
                    }`}
                  >
                    {/* Checkbox badge */}
                    <div
                      className={`absolute top-2 right-2 w-4 h-4 rounded-sm flex items-center justify-center border text-[10px] ${
                        isSelected
                          ? 'bg-gold-500 border-gold-500 text-noir-950'
                          : 'border-noir-600 bg-noir-800'
                      }`}
                    >
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </div>

                    <div className="w-full aspect-square rounded overflow-hidden mb-2 bg-noir-950 border border-noir-800/80">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <p className="text-[11px] font-sans text-noir-200 line-clamp-1 font-medium mb-1">
                      {item.isMain ? 'This item' : item.name}
                    </p>
                    <p className="text-xs font-mono font-bold text-gold-400">
                      ₹{item.price.toFixed(2)}
                    </p>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {/* Pricing & Add to Cart Action */}
          <div className="lg:col-span-5 bg-noir-900/60 border border-noir-800/80 p-5 rounded space-y-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-noir-400 block mb-1">
                Bundle Price ({selectedItems.length} items):
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-display font-bold text-gold-400">
                  ₹{finalBundlePrice.toFixed(2)}
                </span>
                {hasBundleDiscount && (
                  <span className="text-sm font-mono text-noir-500 line-through">
                    ₹{rawTotal.toFixed(2)}
                  </span>
                )}
              </div>

              {hasBundleDiscount && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  ✓ Bundle Savings: Save ₹{bundleSavings.toFixed(2)} (10% OFF)
                </div>
              )}
            </div>

            {/* Item checkboxes with links */}
            <div className="space-y-2 pt-2 border-t border-noir-800 text-xs font-sans">
              {allBundleItems.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex items-start gap-2.5 cursor-pointer text-noir-300 hover:text-noir-100 select-none"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleItem(item.id)}
                      className="mt-0.5 accent-gold-500 rounded"
                    />
                    <span className="leading-tight">
                      {item.isMain ? (
                        <strong>This item: {item.name}</strong>
                      ) : (
                        <Link
                          to={`/products/${item.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-gold-400 underline decoration-noir-700"
                        >
                          {item.name}
                        </Link>
                      )}{' '}
                      <span className="font-mono text-gold-400 font-bold ml-1">
                        ₹{item.price.toFixed(2)}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Add All To Cart Button */}
            <button
              type="button"
              onClick={handleAddBundleToCart}
              className="w-full btn-gold py-2.5 text-xs font-mono tracking-wider uppercase font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-gold-500/20"
            >
              <ShoppingBag size={14} />
              Add {selectedItems.length === 1 ? 'Selected Item' : `All ${selectedItems.length} Items`} To Cart
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
