import { useState, useEffect } from 'react';
import { Package, Users, ShoppingBag, DollarSign, Plus, Trash2, Edit2, X, Check } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { PageLoader } from '../components/Loaders';

const CATEGORIES = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Beauty', 'Toys', 'Food'];
const EMPTY_PRODUCT = { name: '', description: '', price: '', originalPrice: '', category: 'Electronics', brand: '', images: [''], stock: '', featured: false, tags: '' };

export default function Admin() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [pRes, oRes] = await Promise.all([api.get('/products?limit=100'), api.get('/orders')]);
        setProducts(pRes.data.products);
        setOrders(oRes.data);
      } catch (err) {
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const openCreate = () => { setForm(EMPTY_PRODUCT); setEditProduct(null); setShowForm(true); };
  const openEdit = (p) => {
    setForm({ ...p, price: p.price, originalPrice: p.originalPrice || '', stock: p.stock, images: p.images?.length ? p.images : [''], tags: (p.tags || []).join(', ') });
    setEditProduct(p._id);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price), stock: Number(form.stock), originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined, images: form.images.filter(Boolean), tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) };
      if (editProduct) {
        const { data } = await api.put(`/products/${editProduct}`, payload);
        setProducts((prev) => prev.map((p) => (p._id === editProduct ? data : p)));
        toast.success('Product updated');
      } else {
        const { data } = await api.post('/products', payload);
        setProducts((prev) => [data, ...prev]);
        toast.success('Product created');
      }
      setShowForm(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success('Product deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data : o)));
      toast.success('Status updated');
    } catch {
      toast.error('Update failed');
    }
  };

  const revenue = orders.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0);

  if (loading) return <PageLoader />;

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-10">
          <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">Dashboard</p>
          <h1 className="section-title">Admin Panel</h1>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Products', value: products.length, Icon: Package, color: 'text-blue-400' },
            { label: 'Orders', value: orders.length, Icon: ShoppingBag, color: 'text-purple-400' },
            { label: 'Revenue', value: `$${revenue.toFixed(0)}`, Icon: DollarSign, color: 'text-gold-400' },
            { label: 'Delivered', value: orders.filter((o) => o.status === 'delivered').length, Icon: Check, color: 'text-green-400' },
          ].map(({ label, value, Icon, color }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-mono uppercase tracking-widest text-noir-500">{label}</p>
                <Icon size={16} className={color} />
              </div>
              <p className={`font-display text-3xl ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-noir-800">
          {['products', 'orders'].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-6 py-3 text-sm font-mono uppercase tracking-widest transition-colors capitalize ${tab === t ? 'text-gold-400 border-b-2 border-gold-500' : 'text-noir-500 hover:text-noir-300'}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Products Tab */}
        {tab === 'products' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-noir-500 font-mono">{products.length} products</p>
              <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm py-2">
                <Plus size={14} /> Add Product
              </button>
            </div>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-noir-800">
                      <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Product</th>
                      <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Category</th>
                      <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Price</th>
                      <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Stock</th>
                      <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Rating</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-noir-800/50">
                    {products.map((p) => (
                      <tr key={p._id} className="hover:bg-noir-800/30 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-noir-800 overflow-hidden flex-shrink-0">
                              <img src={p.images?.[0]} alt="" className="w-full h-full object-cover"
                                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=60'; }} />
                            </div>
                            <div>
                              <p className="font-medium text-noir-200 truncate max-w-[200px]">{p.name}</p>
                              <p className="text-xs text-noir-500">{p.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-noir-400">{p.category}</td>
                        <td className="px-5 py-3 text-gold-400 font-mono">${p.price}</td>
                        <td className="px-5 py-3">
                          <span className={`text-xs font-mono px-2 py-0.5 ${p.stock > 10 ? 'text-green-400 bg-green-400/10' : p.stock > 0 ? 'text-amber-400 bg-amber-400/10' : 'text-red-400 bg-red-400/10'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-noir-400 font-mono">★ {Number(p.rating).toFixed(1)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2 justify-end">
                            <button onClick={() => openEdit(p)} className="p-1.5 text-noir-500 hover:text-gold-400 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => handleDelete(p._id)} className="p-1.5 text-noir-500 hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-noir-800">
                    <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Order ID</th>
                    <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Customer</th>
                    <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Total</th>
                    <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Date</th>
                    <th className="text-left px-5 py-3 text-xs font-mono uppercase tracking-widest text-noir-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-noir-800/50">
                  {orders.map((o) => (
                    <tr key={o._id} className="hover:bg-noir-800/30 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-noir-400">#{o._id.slice(-8).toUpperCase()}</td>
                      <td className="px-5 py-3">
                        <p className="text-noir-200">{o.user?.name}</p>
                        <p className="text-xs text-noir-500">{o.user?.email}</p>
                      </td>
                      <td className="px-5 py-3 text-gold-400 font-mono">${o.total?.toFixed(2)}</td>
                      <td className="px-5 py-3 text-noir-400 text-xs">{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td className="px-5 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatus(o._id, e.target.value)}
                          className="bg-noir-800 border border-noir-700 text-xs text-noir-300 px-2 py-1.5 outline-none focus:border-gold-500"
                        >
                          {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Product Form Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 bg-noir-950/90 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-noir-900 border border-noir-700 w-full max-w-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-noir-800 sticky top-0 bg-noir-900 z-10">
                <h2 className="text-sm font-mono uppercase tracking-widest text-noir-300">{editProduct ? 'Edit Product' : 'New Product'}</h2>
                <button onClick={() => setShowForm(false)} className="text-noir-500 hover:text-gold-400 transition-colors"><X size={18} /></button>
              </div>
              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Name *</label>
                    <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Brand *</label>
                    <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="input-field" />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Category *</label>
                    <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Price *</label>
                    <input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-field" />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Original Price</label>
                    <input type="number" min="0" step="0.01" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} className="input-field" placeholder="Optional" />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Stock *</label>
                    <input required type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="input-field" />
                  </div>
                  <div className="flex items-center gap-3 pt-5">
                    <input type="checkbox" id="featured" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-gold-500 w-4 h-4" />
                    <label htmlFor="featured" className="text-sm text-noir-300">Featured product</label>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Image URL</label>
                    <input value={form.images[0]} onChange={(e) => setForm({ ...form, images: [e.target.value] })} className="input-field" placeholder="https://..." />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Description *</label>
                    <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field resize-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-1.5 block">Tags (comma separated)</label>
                    <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="input-field" placeholder="wireless, premium, sale" />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 text-sm py-2">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary flex-1 text-sm py-2 flex items-center justify-center gap-2">
                    {saving ? <><div className="w-3.5 h-3.5 border-2 border-noir-700 border-t-noir-950 rounded-full animate-spin" /> Saving...</> : <><Check size={14} /> Save</>}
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
