import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronDown, Zap, Star } from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import { ProductSkeleton } from '../components/Loaders';

const CATEGORIES = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Beauty', 'Toys', 'Food'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'popular', label: 'Most Popular' },
];

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page') || '1');
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const luxeExpress = searchParams.get('luxeExpress') || '';
  const minRating = searchParams.get('minRating') || '';
  const inStock = searchParams.get('inStock') || '';

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (search) params.set('search', search);
      if (sort) params.set('sort', sort);
      if (page > 1) params.set('page', page);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (luxeExpress) params.set('luxeExpress', luxeExpress);
      if (minRating) params.set('minRating', minRating);
      if (inStock) params.set('inStock', inStock);
      params.set('limit', '12');

      const { data } = await api.get(`/products?${params}`);
      setProducts(data.products);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [category, search, sort, page, minPrice, maxPrice, luxeExpress, minRating, inStock]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const setParam = (key, value) => {
    const p = new URLSearchParams(searchParams);
    if (value) p.set(key, value); else p.delete(key);
    p.delete('page');
    setSearchParams(p);
  };

  return (
    <div className="min-h-screen bg-slate-100/60 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-28 sm:pt-36 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 mb-8 border-b border-slate-200 dark:border-noir-800 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1 text-[11px] font-bold text-amber-700 dark:text-gold-400 uppercase tracking-wider">
              <span>Catalog & Marketplace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-noir-50 flex items-center gap-2.5">
              {search ? `Results for "${search}"` : category || 'All Products'}
              <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-50 dark:bg-gold-500/15 border border-amber-300 dark:border-gold-500/30 text-amber-800 dark:text-gold-300 rounded-full">
                {total} products
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-noir-400 mt-1 font-medium">
              Verified luxury items, high-precision electronics, and artisanal goods.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              className="md:hidden flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-noir-700 bg-white dark:bg-noir-900 text-slate-700 dark:text-noir-200 hover:text-slate-900 dark:hover:text-white text-xs font-bold shadow-xs transition-colors"
            >
              <SlidersHorizontal size={14} /> Filters
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-noir-400 hidden sm:inline">Sort by:</span>
              <select
                value={sort}
                onChange={(e) => setParam('sort', e.target.value)}
                className="bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 rounded-lg text-xs font-bold text-slate-800 dark:text-noir-200 px-3 py-2 outline-none focus:border-amber-500 shadow-xs cursor-pointer"
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Sidebar Filters */}
          <aside className={`${filtersOpen ? 'block' : 'hidden'} md:block w-full md:w-56 flex-shrink-0`}>
            <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl p-5 sticky top-32 sm:top-36 space-y-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-noir-400">Filters</h3>
                {(category || minPrice || maxPrice || luxeExpress || minRating || inStock) && (
                  <button onClick={() => setSearchParams(new URLSearchParams())} className="text-xs text-amber-600 dark:text-gold-500 hover:text-amber-700 font-bold">Clear all</button>
                )}
              </div>

              {/* Delivery Speed (Amazon Prime / Luxe Express) */}
              <div>
                <h4 className="text-xs font-mono tracking-widest uppercase text-noir-500 mb-2.5">Delivery Speed</h4>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-noir-300 hover:text-gold-400">
                  <input
                    type="checkbox"
                    checked={luxeExpress === 'true'}
                    onChange={(e) => setParam('luxeExpress', e.target.checked ? 'true' : '')}
                    className="accent-gold-500"
                  />
                  <span className="flex items-center gap-1 font-bold text-gold-400">
                    <Zap size={13} className="fill-gold-400" /> LUXE Express
                  </span>
                </label>
              </div>

              {/* Category */}
              <div>
                <h4 className="text-xs font-mono tracking-widest uppercase text-noir-500 mb-3">Category</h4>
                <div className="space-y-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setParam('category', cat === category ? '' : cat)}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors ${cat === category ? 'bg-gold-500/10 text-gold-400 border-l-2 border-gold-500 font-semibold' : 'text-noir-400 hover:text-gold-400'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Rating Filter */}
              <div>
                <h4 className="text-xs font-mono tracking-widest uppercase text-noir-500 mb-2.5">Customer Reviews</h4>
                <div className="space-y-1">
                  {['4', '3'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setParam('minRating', minRating === r ? '' : r)}
                      className={`flex items-center gap-1.5 text-xs font-mono py-1.5 px-2 rounded w-full transition-colors ${
                        minRating === r ? 'bg-gold-500/15 text-gold-400 font-bold' : 'text-noir-400 hover:text-gold-300'
                      }`}
                    >
                      <div className="flex gap-0.5 text-gold-400">
                        {Array.from({ length: Number(r) }).map((_, i) => (
                          <Star key={i} size={11} className="fill-gold-400 text-gold-400" />
                        ))}
                      </div>
                      <span>& Up</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability Filter */}
              <div>
                <h4 className="text-xs font-mono tracking-widest uppercase text-noir-500 mb-2.5">Availability</h4>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-noir-300 hover:text-gold-400">
                  <input
                    type="checkbox"
                    checked={inStock === 'true'}
                    onChange={(e) => setParam('inStock', e.target.checked ? 'true' : '')}
                    className="accent-gold-500"
                  />
                  <span>In Stock Only</span>
                </label>
              </div>

              {/* Price Range */}
              <div>
                <h4 className="text-xs font-mono tracking-widest uppercase text-noir-500 mb-3">Price Range</h4>
                <div className="flex gap-2">
                  <input type="number" placeholder="Min" value={minPrice} onChange={(e) => setParam('minPrice', e.target.value)}
                    className="input-field text-sm py-2 px-3 w-full" />
                  <input type="number" placeholder="Max" value={maxPrice} onChange={(e) => setParam('maxPrice', e.target.value)}
                    className="input-field text-sm py-2 px-3 w-full" />
                </div>
              </div>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            {/* Active Filters */}
            {(category || search || minPrice || maxPrice || luxeExpress || minRating || inStock) && (
              <div className="flex flex-wrap gap-2 mb-6">
                {category && <FilterChip label={category} onRemove={() => setParam('category', '')} />}
                {search && <FilterChip label={`Search: ${search}`} onRemove={() => setParam('search', '')} />}
                {luxeExpress && <FilterChip label="⚡ LUXE Express" onRemove={() => setParam('luxeExpress', '')} />}
                {minRating && <FilterChip label={`★ ${minRating} & Up`} onRemove={() => setParam('minRating', '')} />}
                {inStock && <FilterChip label="In Stock Only" onRemove={() => setParam('inStock', '')} />}
                {minPrice && <FilterChip label={`Min: ₹${minPrice}`} onRemove={() => setParam('minPrice', '')} />}
                {maxPrice && <FilterChip label={`Max: ₹${maxPrice}`} onRemove={() => setParam('maxPrice', '')} />}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array(12).fill(0).map((_, i) => <ProductSkeleton key={i} />)}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-24">
                <p className="text-6xl mb-4">🔍</p>
                <p className="text-noir-300 text-lg">No products found</p>
                <p className="text-noir-600 text-sm mt-2">Try adjusting your filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
            )}

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setParam('page', p === 1 ? '' : String(p))}
                    className={`w-9 h-9 text-sm font-mono transition-colors ${p === page ? 'bg-gold-500 text-noir-950 font-bold' : 'bg-noir-900 text-noir-400 hover:text-gold-400 border border-noir-800'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterChip({ label, onRemove }) {
  return (
    <div className="flex items-center gap-1.5 bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs px-3 py-1.5 font-mono">
      {label}
      <button onClick={onRemove} className="hover:text-gold-300">
        <X size={12} />
      </button>
    </div>
  );
}
