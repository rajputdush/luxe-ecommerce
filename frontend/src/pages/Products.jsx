import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronDown } from 'lucide-react';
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
  }, [category, search, sort, page, minPrice, maxPrice]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const setParam = (key, value) => {
    const p = new URLSearchParams(searchParams);
    if (value) p.set(key, value); else p.delete(key);
    p.delete('page');
    setSearchParams(p);
  };

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div>
            <h1 className="section-title">
              {search ? `"${search}"` : category || 'All Products'}
            </h1>
            <p className="text-noir-500 text-sm mt-1 font-mono">{total} products found</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button onClick={() => setFiltersOpen(!filtersOpen)} className="flex items-center gap-2 btn-secondary text-sm py-2">
              <SlidersHorizontal size={14} /> Filters
            </button>
            <select
              value={sort}
              onChange={(e) => setParam('sort', e.target.value)}
              className="bg-noir-900 border border-noir-700 text-sm text-noir-300 px-3 py-2 outline-none focus:border-gold-500 flex-1 sm:flex-none min-w-0"
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Sidebar Filters */}
          <aside className={`${filtersOpen ? 'block' : 'hidden'} md:block w-full md:w-56 flex-shrink-0`}>
            <div className="card p-5 sticky top-24 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-mono uppercase tracking-widest text-noir-400">Filters</h3>
                {(category || minPrice || maxPrice) && (
                  <button onClick={() => setSearchParams(new URLSearchParams())} className="text-xs text-gold-500 hover:text-gold-400">Clear all</button>
                )}
              </div>

              {/* Category */}
              <div>
                <h4 className="text-xs font-mono tracking-widest uppercase text-noir-500 mb-3">Category</h4>
                <div className="space-y-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setParam('category', cat === category ? '' : cat)}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors ${cat === category ? 'bg-gold-500/10 text-gold-400 border-l-2 border-gold-500' : 'text-noir-400 hover:text-gold-400'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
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
            {(category || search || minPrice || maxPrice) && (
              <div className="flex flex-wrap gap-2 mb-6">
                {category && <FilterChip label={category} onRemove={() => setParam('category', '')} />}
                {search && <FilterChip label={`Search: ${search}`} onRemove={() => setParam('search', '')} />}
                {minPrice && <FilterChip label={`Min: $${minPrice}`} onRemove={() => setParam('minPrice', '')} />}
                {maxPrice && <FilterChip label={`Max: $${maxPrice}`} onRemove={() => setParam('maxPrice', '')} />}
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
