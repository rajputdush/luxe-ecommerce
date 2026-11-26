import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Trash2,
  UploadCloud,
  Loader2,
  Sparkles,
  Layers,
  Image as ImageIcon,
  Check,
  Save,
  Eye,
  Sliders,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function APlusBuilderModal({ product, isOpen, onClose, onSaved }) {
  if (!isOpen || !product) return null;

  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('hero'); // 'hero' | 'features' | 'comparison' | 'specs'

  // Module 1: Hero Banner
  const [heroData, setHeroData] = useState({
    headline: `${product.name} — Signature Atelier Edition`,
    subheadline: 'Engineered for pure luxury, architectural precision, and enduring tactile elegance.',
    imageUrl: product.images?.[0] || 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1200',
    textPosition: 'left',
  });

  // Module 2: Feature Grid
  const [featureGridData, setFeatureGridData] = useState({
    title: 'Master Metallurgy & Engineering Precision',
    subtitle: 'Every curve, surface, and component is crafted to deliver uncompromising performance.',
    items: [
      {
        title: 'Architectural Metallurgy',
        description: 'Immune to micro-flexural stress, keeping structural integrity razor-tight under continuous use.',
        imageUrl: product.images?.[1] || product.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
      },
      {
        title: 'Precision Calibration',
        description: 'Engineered tolerances calibrated for consistency, sensory satisfaction, and tactile balance.',
        imageUrl: product.images?.[2] || product.images?.[0] || 'https://images.unsplash.com/photo-1572536147248-ac59a8abfa4b?w=600',
      },
      {
        title: 'Enduring Luxury Finish',
        description: 'Resilient surface coatings designed to resist scratching, tarnishing, and environmental wear.',
        imageUrl: product.images?.[0] || 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600',
      },
    ],
  });

  // Module 3: Comparison Table
  const [comparisonData, setComparisonData] = useState({
    title: 'Model Comparison Matrix',
    columns: [
      {
        id: 'current',
        name: `${product.name} (This Model)`,
        imageUrl: product.images?.[0] || '',
        highlight: true,
      },
      {
        id: 'standard',
        name: 'Standard Heritage Edition',
        imageUrl: product.images?.[1] || product.images?.[0] || '',
        highlight: false,
      },
      {
        id: 'compact',
        name: 'Artisan Travel Variant',
        imageUrl: product.images?.[2] || product.images?.[0] || '',
        highlight: false,
      },
    ],
    rows: [
      {
        featureName: 'Chassis Material',
        values: {
          current: 'Aerospace Grade 5 Titanium',
          standard: 'Anodized 6000-series Aluminum',
          compact: 'Composite Polymer & Steel',
        },
      },
      {
        featureName: 'Performance Rating',
        values: {
          current: 'Studio Flagship Calibrated',
          standard: 'Standard Consumer Grade',
          compact: 'Compact Travel Optimized',
        },
      },
      {
        featureName: 'Warranty Coverage',
        values: {
          current: '2-Year Global Concierge',
          standard: '1-Year Limited',
          compact: '1-Year Limited',
        },
      },
    ],
  });

  // Specifications Key-Value Pairs
  const [specs, setSpecs] = useState([
    { key: 'Brand', value: product.brand || '' },
    { key: 'Category', value: product.category || '' },
    { key: 'Materials', value: 'Aerospace Alloy & Artisanal Finish' },
    { key: 'Warranty', value: '2-Year Global Concierge' },
  ]);

  // Load existing rich content if present
  useEffect(() => {
    if (Array.isArray(product.richContent) && product.richContent.length > 0) {
      product.richContent.forEach((block) => {
        if (block.type === 'hero_banner' && block.data) {
          setHeroData(block.data);
        } else if (block.type === 'feature_grid' && block.data) {
          setFeatureGridData(block.data);
        } else if (block.type === 'comparison_table' && block.data) {
          setComparisonData(block.data);
        }
      });
    }

    if (product.specifications && typeof product.specifications === 'object') {
      const parsed = Object.entries(product.specifications).map(([key, value]) => ({
        key,
        value: String(value),
      }));
      if (parsed.length > 0) setSpecs(parsed);
    }
  }, [product]);

  // Image upload helper
  const [uploadingField, setUploadingField] = useState(null);

  const handleFileUpload = async (e, callback, fieldId) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(fieldId);
    try {
      const formData = new FormData();
      formData.append('files', file);

      const { data } = await api.post('/upload/product-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.urls && data.urls[0]) {
        callback(data.urls[0]);
        toast.success('Photo uploaded from gallery');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cloud image upload failed');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const richContentPayload = [
        {
          id: `hero-${product._id || product.id}`,
          type: 'hero_banner',
          order: 1,
          data: heroData,
        },
        {
          id: `features-${product._id || product.id}`,
          type: 'feature_grid',
          order: 2,
          data: featureGridData,
        },
        {
          id: `compare-${product._id || product.id}`,
          type: 'comparison_table',
          order: 3,
          data: comparisonData,
        },
      ];

      const specificationsMap = specs.reduce((acc, item) => {
        if (item.key.trim()) acc[item.key.trim()] = item.value.trim();
        return acc;
      }, {});

      const { data } = await api.put(`/products/${product._id || product.id}/rich-content`, {
        richContent: richContentPayload,
        specifications: specificationsMap,
      });

      toast.success('A+ Visual Content successfully published!');
      if (onSaved) onSaved(data.data || data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish A+ content');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/85 backdrop-blur-md">
      <div className="card w-full max-w-4xl max-h-[90vh] flex flex-col bg-noir-900 border border-noir-700 rounded-xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-noir-800 flex items-center justify-between bg-noir-950">
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-gold-400 font-bold flex items-center gap-1.5">
              <Sparkles size={12} /> A+ Visual Content Studio
            </span>
            <h3 className="font-display text-xl text-noir-100 font-bold truncate max-w-lg">
              {product.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-noir-400 hover:text-noir-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigator */}
        <div className="flex border-b border-noir-800 bg-noir-950/60 px-5 text-xs font-mono uppercase">
          {[
            { id: 'hero', label: '1. Hero Showcase' },
            { id: 'features', label: '2. 3-Card Feature Grid' },
            { id: 'comparison', label: '3. Comparison Matrix' },
            { id: 'specs', label: '4. Technical Specs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`py-3 px-4 border-b-2 font-semibold transition-colors ${
                activeTab === t.id
                  ? 'border-gold-500 text-gold-400'
                  : 'border-transparent text-noir-400 hover:text-noir-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Studio Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* TAB 1: HERO SHOWCASE */}
          {activeTab === 'hero' && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-mono uppercase text-noir-400 block mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  value={heroData.headline}
                  onChange={(e) => setHeroData({ ...heroData, headline: e.target.value })}
                  placeholder="Product Slogan / Flagship Title"
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-noir-400 block mb-1">
                  Subheadline / Architectural Story
                </label>
                <textarea
                  rows={2}
                  value={heroData.subheadline}
                  onChange={(e) => setHeroData({ ...heroData, subheadline: e.target.value })}
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-noir-400 block mb-1.5">
                  Hero Showcase Photo
                </label>
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-full sm:w-64 h-36 rounded overflow-hidden border border-noir-700 bg-noir-950 flex-shrink-0 relative group">
                    <img
                      src={heroData.imageUrl}
                      alt="Hero preview"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <label className="btn-secondary text-xs font-mono uppercase flex items-center justify-center gap-2 cursor-pointer py-2.5">
                      {uploadingField === 'hero' ? (
                        <Loader2 size={14} className="animate-spin text-gold-400" />
                      ) : (
                        <UploadCloud size={14} className="text-gold-500" />
                      )}
                      <span>Upload Banner from Device</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e, (url) => setHeroData({ ...heroData, imageUrl: url }), 'hero')
                        }
                      />
                    </label>

                    <input
                      type="url"
                      value={heroData.imageUrl}
                      onChange={(e) => setHeroData({ ...heroData, imageUrl: e.target.value })}
                      placeholder="Or paste direct image URL (https://...)"
                      className="input-field text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 3-CARD FEATURE GRID */}
          {activeTab === 'features' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono uppercase text-noir-400 block mb-1">
                    Section Main Title
                  </label>
                  <input
                    type="text"
                    value={featureGridData.title}
                    onChange={(e) => setFeatureGridData({ ...featureGridData, title: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-mono uppercase text-noir-400 block mb-1">
                    Section Subtitle
                  </label>
                  <input
                    type="text"
                    value={featureGridData.subtitle}
                    onChange={(e) => setFeatureGridData({ ...featureGridData, subtitle: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <span className="text-xs font-mono uppercase tracking-wider text-gold-400 block font-bold">
                  3 Visual Feature Cards:
                </span>

                {featureGridData.items.map((item, idx) => (
                  <div key={idx} className="p-4 rounded border border-noir-800 bg-noir-950 space-y-3">
                    <span className="text-[11px] font-mono text-noir-400 uppercase font-semibold">
                      Card #{idx + 1}
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <div className="md:col-span-3 h-24 rounded overflow-hidden border border-noir-700 bg-noir-900 relative">
                        <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                        <label className="absolute inset-0 bg-noir-950/70 opacity-0 hover:opacity-100 flex items-center justify-center text-xs font-mono text-gold-400 cursor-pointer transition-opacity">
                          Change
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleFileUpload(
                                e,
                                (url) => {
                                  const updated = [...featureGridData.items];
                                  updated[idx].imageUrl = url;
                                  setFeatureGridData({ ...featureGridData, items: updated });
                                },
                                `card-${idx}`
                              )
                            }
                          />
                        </label>
                      </div>

                      <div className="md:col-span-9 space-y-2">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const updated = [...featureGridData.items];
                            updated[idx].title = e.target.value;
                            setFeatureGridData({ ...featureGridData, items: updated });
                          }}
                          placeholder="Feature Title (e.g. Counterbalanced Grip)"
                          className="input-field text-xs"
                        />
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) => {
                            const updated = [...featureGridData.items];
                            updated[idx].description = e.target.value;
                            setFeatureGridData({ ...featureGridData, items: updated });
                          }}
                          placeholder="Detailed engineering explanation..."
                          className="input-field text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: COMPARISON MATRIX */}
          {activeTab === 'comparison' && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-mono uppercase text-noir-400 block mb-1">
                  Matrix Title
                </label>
                <input
                  type="text"
                  value={comparisonData.title}
                  onChange={(e) => setComparisonData({ ...comparisonData, title: e.target.value })}
                  className="input-field text-xs"
                />
              </div>

              <div className="space-y-3">
                <span className="text-xs font-mono uppercase tracking-wider text-gold-400 block font-bold">
                  Comparison Feature Rows:
                </span>
                {comparisonData.rows.map((row, rIdx) => (
                  <div key={rIdx} className="p-3 bg-noir-950 rounded border border-noir-800 space-y-2 text-xs font-mono">
                    <div className="flex items-center justify-between">
                      <input
                        type="text"
                        value={row.featureName}
                        onChange={(e) => {
                          const updated = [...comparisonData.rows];
                          updated[rIdx].featureName = e.target.value;
                          setComparisonData({ ...comparisonData, rows: updated });
                        }}
                        className="input-field max-w-xs font-bold text-xs"
                        placeholder="Feature name (e.g. Spout Geometry)"
                      />
                      {comparisonData.rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = comparisonData.rows.filter((_, i) => i !== rIdx);
                            setComparisonData({ ...comparisonData, rows: updated });
                          }}
                          className="text-red-400 hover:text-red-300 p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {comparisonData.columns.map((col) => (
                        <input
                          key={col.id}
                          type="text"
                          value={row.values?.[col.id] || ''}
                          onChange={(e) => {
                            const updated = [...comparisonData.rows];
                            if (!updated[rIdx].values) updated[rIdx].values = {};
                            updated[rIdx].values[col.id] = e.target.value;
                            setComparisonData({ ...comparisonData, rows: updated });
                          }}
                          placeholder={`${col.name.slice(0, 15)}...`}
                          className="input-field text-[11px]"
                        />
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const newRow = {
                      featureName: 'New Specification',
                      values: { current: 'Premium Value', standard: 'Standard', compact: 'Compact' },
                    };
                    setComparisonData({ ...comparisonData, rows: [...comparisonData.rows, newRow] });
                  }}
                  className="btn-secondary text-xs font-mono uppercase flex items-center gap-1.5 py-2 px-3"
                >
                  <Plus size={13} /> Add Comparison Row
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: TECHNICAL SPECIFICATIONS */}
          {activeTab === 'specs' && (
            <div className="space-y-4">
              <span className="text-xs font-mono uppercase tracking-wider text-gold-400 block font-bold">
                Key Product Specifications (Amazon-Style Table):
              </span>

              <div className="space-y-2">
                {specs.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={item.key}
                      onChange={(e) => {
                        const updated = [...specs];
                        updated[idx].key = e.target.value;
                        setSpecs(updated);
                      }}
                      placeholder="Spec label (e.g. Capacity)"
                      className="input-field w-1/3 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={item.value}
                      onChange={(e) => {
                        const updated = [...specs];
                        updated[idx].value = e.target.value;
                        setSpecs(updated);
                      }}
                      placeholder="Spec value (e.g. 0.9 Liter)"
                      className="input-field flex-1 text-xs"
                    />
                    {specs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSpecs(specs.filter((_, i) => i !== idx))}
                        className="text-red-400 hover:text-red-300 p-2"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setSpecs([...specs, { key: '', value: '' }])}
                  className="btn-secondary text-xs font-mono uppercase flex items-center gap-1.5 py-2 px-3 mt-2"
                >
                  <Plus size={13} /> Add Specification Field
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-noir-800 bg-noir-950 flex justify-between items-center">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary text-xs font-mono uppercase py-2.5 px-5"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn-primary text-xs font-mono uppercase font-bold py-2.5 px-6 flex items-center gap-2"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Publishing...' : 'Save & Publish A+ Content'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
