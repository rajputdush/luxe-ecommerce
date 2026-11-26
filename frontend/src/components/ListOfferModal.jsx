import React, { useState, useEffect } from 'react';
import { X, Search, Zap, Package, Award, AlertCircle, Check, ArrowRight } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

/**
 * ListOfferModal
 * Allows a merchant to search existing catalog items and list a competing offer
 * for any variant with instant repricing controls (Amazon "Sell Yours Here").
 */
export default function ListOfferModal({ isOpen, onClose, onOfferCreated }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [buyBoxInfo, setBuyBoxInfo] = useState(null);

  const [formData, setFormData] = useState({
    basePrice: '',
    stock: 10,
    fulfillmentType: 'WAREHOUSE',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  // Search products when user types
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      api
        .get(`/products?search=${encodeURIComponent(searchTerm)}&limit=8`)
        .then(({ data }) => {
          setSearchResults(data.products || []);
        })
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // When a product is selected, fetch full details to inspect Buy Box
  const handleSelectProduct = async (product) => {
    setSelectedProduct(product);
    try {
      const { data } = await api.get(`/products/${product._id || product.id}`);
      setSelectedProduct(data);
      if (data.variants && data.variants.length > 0) {
        handleSelectVariant(data.variants[0]);
      }
    } catch (err) {
      toast.error('Failed to load product details');
    }
  };

  const handleSelectVariant = (variant) => {
    setSelectedVariant(variant);
    const winner = variant.buyBoxOffer || null;
    setBuyBoxInfo(winner);
    setFormData((prev) => ({
      ...prev,
      basePrice: winner ? winner.basePrice : variant.price,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedVariant) {
      toast.error('Please select a product variant to list on.');
      return;
    }
    if (!formData.basePrice || Number(formData.basePrice) <= 0) {
      toast.error('Please enter a valid listing price.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/merchants/my/offers', {
        variantId: selectedVariant.id || selectedVariant._id,
        basePrice: Number(formData.basePrice),
        stock: parseInt(formData.stock, 10),
        fulfillmentType: formData.fulfillmentType,
        isActive: formData.isActive,
      });

      toast.success('Offer published to marketplace catalog!');
      if (onOfferCreated) onOfferCreated();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to list offer');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-noir-900 border border-noir-800 rounded shadow-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="p-6 border-b border-noir-800 flex items-center justify-between bg-noir-950/70">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-gold-400 bg-gold-400/10 px-2 py-0.5 border border-gold-400/20">
              Multi-Seller Marketplace
            </span>
            <h2 className="text-lg font-serif text-noir-100 mt-1">
              List Offer on Existing Catalog Item
            </h2>
            <p className="text-xs font-mono text-noir-400">
              Attach your price and inventory to an existing product to compete for the Buy Box.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-noir-400 hover:text-noir-100 hover:bg-noir-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Step 1: Search Catalog */}
          {!selectedProduct ? (
            <div className="space-y-4">
              <label className="text-xs font-mono uppercase tracking-wider text-noir-300 block">
                Step 1: Search Catalog by Product Name or Brand
              </label>
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-3 text-noir-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="e.g. Kettle, AirPods, Sony WH-1000XM5, Fellow..."
                  className="w-full bg-noir-950 border border-noir-700 pl-10 pr-4 py-2 text-xs font-mono text-noir-100 placeholder-noir-600 focus:border-gold-500 focus:outline-none"
                  autoFocus
                />
              </div>

              {searching && (
                <div className="p-4 text-center text-xs font-mono text-noir-400">
                  Searching catalog...
                </div>
              )}

              {/* Search Results */}
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {searchResults.map((product) => (
                  <div
                    key={product._id || product.id}
                    onClick={() => handleSelectProduct(product)}
                    className="p-3 bg-noir-950/50 hover:bg-noir-800/60 border border-noir-800/80 hover:border-gold-500/50 rounded flex items-center justify-between cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={product.images?.[0]}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded bg-noir-800 border border-noir-700"
                        onError={(e) => {
                          e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100';
                        }}
                      />
                      <div>
                        <p className="text-xs font-medium text-noir-200 line-clamp-1">{product.name}</p>
                        <p className="text-[11px] font-mono text-noir-500">
                          Brand: {product.brand || 'Unbranded'} • Category: {product.category}
                        </p>
                      </div>
                    </div>
                    <button className="px-3 py-1 bg-noir-800 hover:bg-gold-500 text-gold-400 hover:text-noir-950 text-xs font-mono uppercase tracking-wider font-bold transition-colors border border-noir-700">
                      Select →
                    </button>
                  </div>
                ))}

                {searchTerm && !searching && searchResults.length === 0 && (
                  <div className="p-6 text-center text-xs font-mono text-noir-500 border border-noir-800 border-dashed rounded">
                    No matching products found. Try another keyword.
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Step 2: Configure Offer & Reprice */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Selected Product Card */}
              <div className="p-3.5 bg-noir-950/90 border border-noir-800 rounded flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedProduct.images?.[0]}
                    alt=""
                    className="w-12 h-12 object-cover rounded bg-noir-800"
                  />
                  <div>
                    <p className="text-xs font-medium text-noir-100">{selectedProduct.name}</p>
                    <p className="text-[11px] font-mono text-gold-400">
                      {selectedProduct.brand} • {selectedProduct.category}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProduct(null);
                    setSelectedVariant(null);
                  }}
                  className="text-xs font-mono text-noir-400 hover:text-gold-400 underline"
                >
                  Change Item
                </button>
              </div>

              {/* Variant Picker */}
              {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-noir-400 block mb-2">
                    Select Variant to Compete On:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.variants.map((v) => {
                      const isSelected = selectedVariant?.id === v.id || selectedVariant?._id === v._id;
                      return (
                        <button
                          key={v.id || v._id}
                          type="button"
                          onClick={() => handleSelectVariant(v)}
                          className={`px-3 py-1.5 text-xs font-mono border rounded transition-all ${
                            isSelected
                              ? 'border-gold-500 bg-gold-500/15 text-gold-300 font-bold'
                              : 'border-noir-800 bg-noir-900/60 text-noir-300 hover:border-noir-700'
                          }`}
                        >
                          {v.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Buy Box Intelligence Box */}
              {buyBoxInfo && (
                <div className="p-3 bg-gold-500/10 border border-gold-500/30 rounded flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <Award size={15} className="text-gold-400" />
                    <span>
                      Current Winning Buy Box: <strong className="text-gold-400">₹{Number(buyBoxInfo.basePrice).toFixed(2)}</strong>
                    </span>
                    <span className="text-noir-500">• Sold by {buyBoxInfo.sellerName}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, basePrice: buyBoxInfo.basePrice })}
                      className="px-2 py-0.5 bg-noir-900 text-gold-400 border border-gold-500/40 hover:bg-gold-500 hover:text-noir-950 text-[10px] uppercase font-bold"
                    >
                      Match Buy Box
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, basePrice: Math.max(1, buyBoxInfo.basePrice - 1) })}
                      className="px-2 py-0.5 bg-gold-500 text-noir-950 font-bold hover:bg-gold-400 text-[10px] uppercase"
                    >
                      Beat by ₹1
                    </button>
                  </div>
                </div>
              )}

              {/* Offer Pricing & Stock */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-noir-400 block mb-1.5">
                    My Listing Base Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={formData.basePrice}
                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                    className="w-full bg-noir-950 border border-noir-700 px-3 py-2 text-xs font-mono text-noir-100 focus:border-gold-500 focus:outline-none"
                    placeholder="e.g. 134.00"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-noir-400 block mb-1.5">
                    Available Stock Inventory *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full bg-noir-950 border border-noir-700 px-3 py-2 text-xs font-mono text-noir-100 focus:border-gold-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Fulfillment Method */}
              <div>
                <label className="text-xs font-mono uppercase tracking-wider text-noir-400 block mb-2">
                  Fulfillment Mode:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`p-3 border rounded cursor-pointer transition-all flex items-start gap-2.5 ${
                      formData.fulfillmentType === 'WAREHOUSE'
                        ? 'border-gold-500 bg-gold-500/10'
                        : 'border-noir-800 bg-noir-950/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="fulfillmentType"
                      value="WAREHOUSE"
                      checked={formData.fulfillmentType === 'WAREHOUSE'}
                      onChange={() => setFormData({ ...formData, fulfillmentType: 'WAREHOUSE' })}
                      className="mt-0.5 accent-gold-500"
                    />
                    <div>
                      <span className="text-xs font-mono font-bold text-gold-400 flex items-center gap-1">
                        <Zap size={13} /> LUXE Vault Express
                      </span>
                      <p className="text-[11px] text-noir-400">Guaranteed 1–2 day dispatch via Luxe hubs.</p>
                    </div>
                  </label>

                  <label
                    className={`p-3 border rounded cursor-pointer transition-all flex items-start gap-2.5 ${
                      formData.fulfillmentType === 'DIRECT'
                        ? 'border-gold-500 bg-gold-500/10'
                        : 'border-noir-800 bg-noir-950/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="fulfillmentType"
                      value="DIRECT"
                      checked={formData.fulfillmentType === 'DIRECT'}
                      onChange={() => setFormData({ ...formData, fulfillmentType: 'DIRECT' })}
                      className="mt-0.5 accent-gold-500"
                    />
                    <div>
                      <span className="text-xs font-mono font-bold text-noir-200 flex items-center gap-1">
                        <Package size={13} /> Merchant Direct
                      </span>
                      <p className="text-[11px] text-noir-400">Dispatched from your facility (3–5 days).</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Active Toggle */}
              <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-noir-300">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="accent-gold-500"
                />
                <span>Publish offer as immediately active in catalog</span>
              </label>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-noir-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-noir-700 text-noir-300 text-xs font-mono uppercase hover:border-noir-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary text-xs font-mono uppercase font-bold py-2 px-6 disabled:opacity-50"
                >
                  {saving ? 'Publishing Offer...' : 'Save & Compete for Buy Box'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
