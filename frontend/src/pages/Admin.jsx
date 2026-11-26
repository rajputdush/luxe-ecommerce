import { useState, useEffect } from 'react';
import {
  Package,
  ShoppingBag,
  DollarSign,
  Plus,
  Trash2,
  Edit2,
  X,
  Check,
  Store,
  Percent,
  ShieldCheck,
  AlertTriangle,
  Truck,
  Phone,
  User,
  Clock,
  CheckCircle2,
  XCircle,
  Filter,
  Sparkles,
  CreditCard,
  Tag,
  Banknote,
  Building2,
  CheckCheck,
  ArrowUpRight,
  TrendingUp,
  Bike,
  Radio,
  UserCheck,
  Navigation,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { PageLoader } from '../components/Loaders';
import APlusBuilderModal from '../components/APlusBuilderModal';
import { uploadProductImage } from '../utils/uploadProductImage';

const CATEGORIES = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Beauty', 'Toys', 'Food'];
const CARRIER_OPTIONS = ['FedEx Express Prime', 'BlueDart Express', 'DHL Express', 'Amazon Logistics', 'Delhivery Surface', 'UPS Worldwide', 'Custom Carrier'];

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  originalPrice: '',
  category: 'Electronics',
  brand: '',
  images: [''],
  stock: '',
  featured: false,
  tags: '',
};

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [aplusProduct, setAplusProduct] = useState(null);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoForm, setPromoForm] = useState({
    title: '',
    bankName: '',
    discountType: 'FLAT',
    discountValue: '',
    maxDiscount: '',
    minOrderValue: '100',
    eligibleBins: '',
    expiresAt: '',
    isActive: true,
  });
  const [savingPromo, setSavingPromo] = useState(false);
  const [loading, setLoading] = useState(true);

  // Admin Financials & Wire Payouts
  const [adminFinancials, setAdminFinancials] = useState({
    totalGMV: 0,
    totalPlatformCommission: 0,
    totalProcessingFees: 0,
    netAdminProfit: 0,
    settledGMV: 0,
    inEscrowGMV: 0,
    totalWireDisbursed: 0,
    totalOrdersCount: 0,
    otpVerifiedCount: 0,
    deliverySuccessRate: 100,
  });
  const [adminPayouts, setAdminPayouts] = useState([]);
  const [processingPayoutId, setProcessingPayoutId] = useState(null);

  // Courier Fleet Management & Analytics (Admin Only)
  const [courierList, setCourierList] = useState([]);
  const [fleetSummary, setFleetSummary] = useState(null);
  const [selectedCourierDetails, setSelectedCourierDetails] = useState(null);
  const [assigningOrder, setAssigningOrder] = useState(null);

  // Filter for orders
  const [orderFilter, setOrderFilter] = useState('ALL');

  // Product modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [uploadingProductImage, setUploadingProductImage] = useState(false);

  // Logistics / Fulfillment Modal
  const [showLogisticsModal, setShowLogisticsModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [logisticsForm, setLogisticsForm] = useState({
    status: 'SHIPPED',
    carrier: 'FedEx Express Prime',
    trackingNumber: '',
    deliveryAgentName: '',
    deliveryAgentPhone: '',
    estimatedDelivery: '',
    eventNote: '',
  });
  const [updatingLogistics, setUpdatingLogistics] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [pRes, oRes, mRes, finRes, payRes, courRes] = await Promise.all([
        api.get('/products?limit=100'),
        api.get('/orders'),
        api.get('/merchants/admin/all'),
        api.get('/merchants/admin/financials').catch(() => ({ data: null })),
        api.get('/merchants/admin/payouts').catch(() => ({ data: [] })),
        api.get('/logistics/admin/couriers').catch(() => ({ data: { couriers: [], fleetSummary: null } })),
      ]);
      setProducts(pRes.data.products);
      setOrders(oRes.data);
      setMerchants(mRes.data);
      if (finRes?.data) setAdminFinancials(finRes.data);
      if (payRes?.data) setAdminPayouts(payRes.data);
      if (courRes?.data) {
        setCourierList(courRes.data.couriers || []);
        setFleetSummary(courRes.data.fleetSummary || null);
      }
    } catch (err) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePayoutStatus = async (payoutId, status) => {
    setProcessingPayoutId(payoutId);
    try {
      await api.put(`/merchants/admin/payouts/${payoutId}/status`, { status });
      toast.success(
        status === 'PROCESSED'
          ? `Wire payout ${payoutId} approved & settled!`
          : `Payout ${payoutId} flagged / rejected`,
        { icon: status === 'PROCESSED' ? '✅' : '⚠️' }
      );
      fetchAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update payout status');
    } finally {
      setProcessingPayoutId(null);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    if (!promoForm.title || !promoForm.bankName || !promoForm.discountValue) {
      toast.error('Please fill in bank name, title and discount value');
      return;
    }
    setSavingPromo(true);
    try {
      const { data } = await api.post('/checkout/admin/promotions', promoForm);
      setPromotions((prev) => [data.data || data, ...prev]);
      toast.success('Promotion created successfully');
      setShowPromoModal(false);
      setPromoForm({
        title: '',
        bankName: '',
        discountType: 'FLAT',
        discountValue: '',
        maxDiscount: '',
        minOrderValue: '100',
        eligibleBins: '',
        expiresAt: '',
        isActive: true,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create promotion');
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromo = async (id, currentStatus) => {
    try {
      const { data } = await api.put(`/checkout/admin/promotions/${id}`, { isActive: !currentStatus });
      setPromotions((prev) => prev.map((p) => (p.id === id ? (data.data || data) : p)));
      toast.success(!currentStatus ? 'Promotion activated' : 'Promotion paused');
    } catch {
      toast.error('Failed to update promotion status');
    }
  };

  const handleDeletePromo = async (id) => {
    if (!confirm('Are you sure you want to delete this promotion?')) return;
    try {
      await api.delete(`/checkout/admin/promotions/${id}`);
      setPromotions((prev) => prev.filter((p) => p.id !== id));
      toast.success('Promotion deleted');
    } catch {
      toast.error('Failed to delete promotion');
    }
  };

  const handleToggleCourierStatus = async (courierId, currentStatus) => {
    const nextStatus = currentStatus === 'APPROVED' ? 'SUSPENDED' : 'APPROVED';
    try {
      await api.put(`/logistics/admin/couriers/${courierId}/status`, { status: nextStatus });
      toast.success(`Courier status set to ${nextStatus}`, { icon: nextStatus === 'APPROVED' ? '✅' : '⏸️' });
      fetchAdminData();
    } catch {
      toast.error('Failed to update courier status');
    }
  };

  const handleAssignOrderCourier = async (orderId, courierPartnerId) => {
    if (!courierPartnerId) return;
    try {
      await api.put(`/logistics/admin/orders/${orderId}/assign-courier`, { courierPartnerId });
      toast.success('Order assigned to courier partner!', { icon: '🛵' });
      setAssigningOrder(null);
      fetchAdminData();
    } catch {
      toast.error('Failed to assign courier partner');
    }
  };


  // Product actions
  const openCreate = () => {
    setForm(EMPTY_PRODUCT);
    setEditProduct(null);
    setShowProductModal(true);
  };

  const openEdit = (p) => {
    setForm({
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice || '',
      category: p.category,
      brand: p.brand,
      stock: p.stock,
      images: p.images?.length ? p.images : [''],
      tags: (p.tags || []).join(', '),
      featured: p.featured || false,
    });
    setEditProduct(p._id);
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
        images: form.images.filter(Boolean),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };

      if (editProduct) {
        const { data } = await api.put(`/products/${editProduct}`, payload);
        setProducts((prev) => prev.map((p) => (p._id === editProduct ? data : p)));
        toast.success('Product updated');
      } else {
        const { data } = await api.post('/products', payload);
        setProducts((prev) => [data, ...prev]);
        toast.success('Product created');
      }
      setShowProductModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleProductImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProductImage(true);
    try {
      const url = await uploadProductImage(file);
      setForm((current) => ({ ...current, images: [url] }));
      toast.success('Product image uploaded securely');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Product image upload failed');
    } finally {
      setUploadingProductImage(false);
      e.target.value = '';
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('Permanently delete this product from the marketplace?')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success('Product deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  // Open Logistics Modal
  const openLogisticsModal = (order) => {
    setSelectedOrder(order);
    setLogisticsForm({
      status: order.status || 'SHIPPED',
      carrier: order.carrier || 'FedEx Express Prime',
      trackingNumber: order.trackingNumber || `TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
      deliveryAgentName: order.deliveryAgentName || 'Marcus Vance',
      deliveryAgentPhone: order.deliveryAgentPhone || '+1 (555) 389-2140',
      estimatedDelivery: order.estimatedDelivery ? order.estimatedDelivery.slice(0, 10) : '',
      eventNote: '',
    });
    setShowLogisticsModal(true);
  };

  const handleSaveLogistics = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdatingLogistics(true);

    try {
      const { data } = await api.put(`/orders/${selectedOrder._id}/fulfillment`, logisticsForm);
      setOrders((prev) => prev.map((o) => (o._id === selectedOrder._id ? data : o)));
      toast.success(`Logistics updated to ${data.status}`);
      setShowLogisticsModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update delivery');
    } finally {
      setUpdatingLogistics(false);
    }
  };

  // Resolve Customer Cancellation Request (Approve or Reject)
  const handleResolveCancellation = async (orderId, action) => {
    const isApprove = action === 'APPROVE';
    const confirmMsg = isApprove
      ? 'Approve cancellation? This will restock inventory and refund the buyer immediately.'
      : 'Decline cancellation and continue shipment?';

    if (!confirm(confirmMsg)) return;

    try {
      const { data } = await api.put(`/orders/${orderId}/cancel-resolve`, {
        action,
        resolutionNote: isApprove
          ? 'Cancellation approved by Admin. Restocked & refunded.'
          : 'Order cancellation declined by Admin. Package is with courier.',
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      toast.success(data.message || 'Status updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  // Merchant status toggle
  const handleMerchantStatus = async (merchantId, currentStatus) => {
    const newStatus = currentStatus === 'APPROVED' ? 'SUSPENDED' : 'APPROVED';
    try {
      const { data } = await api.put(`/merchants/${merchantId}/status`, { status: newStatus });
      setMerchants((prev) => prev.map((m) => (m.id === merchantId ? data : m)));
      toast.success(`Merchant status updated to ${newStatus}`);
    } catch {
      toast.error('Failed to update merchant status');
    }
  };

  // Financial calculations
  const totalVolume = orders
    .filter((o) => o.paymentStatus?.toUpperCase() === 'PAID')
    .reduce((sum, o) => sum + o.total, 0);

  const platformEarnings = totalVolume * 0.10;
  const pendingCancelCount = orders.filter((o) => o.status === 'CANCEL_REQUESTED').length;

  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'ALL') return true;
    if (orderFilter === 'CANCEL_REQUESTED') return o.status === 'CANCEL_REQUESTED';
    if (orderFilter === 'ACTIVE') return o.status !== 'DELIVERED' && o.status !== 'CANCELLED';
    if (orderFilter === 'DELIVERED') return o.status === 'DELIVERED';
    if (orderFilter === 'CANCELLED') return o.status === 'CANCELLED';
    return o.status === orderFilter;
  });

  if (loading) return <PageLoader />;

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-1">Super Admin Console</p>
          <h1 className="section-title">Marketplace & Logistics Hub</h1>
        </div>

        {/* Cancellation Alert Badge */}
        {pendingCancelCount > 0 && (
          <div className="card border-orange-500/40 bg-orange-500/10 p-4 mb-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-orange-400 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-orange-400">
                  {pendingCancelCount} Urgent Cancellation Request{pendingCancelCount > 1 ? 's' : ''} Require Resolution
                </p>
                <p className="text-xs text-noir-300">
                  Customers requested cancellation before delivery. Resolve at the earliest to prevent shipping costs.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setTab('orders');
                setOrderFilter('CANCEL_REQUESTED');
              }}
              className="bg-orange-500 text-noir-950 font-mono text-xs uppercase px-3 py-1.5 font-bold hover:bg-orange-400 transition-colors"
            >
              View Requests
            </button>
          </div>
        )}

        {/* Global Platform KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Gross Volume', value: `₹${totalVolume.toFixed(2)}`, Icon: DollarSign, color: 'text-amber-600 dark:text-gold-400', bg: 'bg-amber-500/10' },
            { label: 'Platform Take (10%)', value: `₹${platformEarnings.toFixed(2)}`, Icon: Percent, color: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-500/10' },
            { label: 'Active Sellers', value: merchants.filter((m) => m.status === 'APPROVED').length, Icon: Store, color: 'text-blue-700 dark:text-blue-400', bg: 'bg-blue-500/10' },
            { label: 'Orders Placed', value: orders.length, Icon: ShoppingBag, color: 'text-purple-700 dark:text-purple-400', bg: 'bg-purple-500/10' },
            { label: 'Catalog SKUs', value: products.length, Icon: Package, color: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-500/10' },
          ].map(({ label, value, Icon, color, bg }) => (
            <div key={label} className="card p-4 hover:border-slate-300 dark:hover:border-noir-700 transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-noir-400">{label}</span>
                <div className={`w-7 h-7 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon size={15} className={color} />
                </div>
              </div>
              <p className={`font-display text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6 border-b border-slate-200 dark:border-noir-800 overflow-x-auto pb-px">
          {[
            { id: 'overview', label: 'Overview & Profitability' },
            { id: 'payouts', label: `Wire Approvals (${adminPayouts.length})` },
            { id: 'sellers', label: `Sellers (${merchants.length})` },
            { id: 'products', label: `Products (${products.length})` },
            { id: 'orders', label: `Orders & Logistics (${orders.length})` },
            { id: 'couriers', label: `Courier Fleet (${courierList.length})` },
            { id: 'promotions', label: `Bank Promotions (${promotions.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all relative whitespace-nowrap rounded-t-lg ${
                tab === t.id
                  ? 'text-amber-700 dark:text-gold-400 border-b-2 border-amber-600 dark:border-gold-500 bg-amber-500/10 dark:bg-gold-500/10'
                  : 'text-slate-600 dark:text-noir-400 hover:text-slate-900 dark:hover:text-noir-200'
              }`}
            >
              {t.label}
              {t.id === 'orders' && pendingCancelCount > 0 && (
                <span className="ml-2 bg-orange-500 text-white dark:text-noir-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {pendingCancelCount}
                </span>
              )}
              {t.id === 'payouts' && adminPayouts.filter((p) => p.status === 'PENDING').length > 0 && (
                <span className="ml-2 bg-amber-500 text-white dark:text-noir-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {adminPayouts.filter((p) => p.status === 'PENDING').length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 1. Overview & Profitability Tab */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Enterprise Platform Financial Statement */}
            <div className="card p-6 border-slate-200 dark:border-gold-500/30 bg-white dark:bg-gradient-to-r dark:from-noir-900 dark:via-noir-950 dark:to-noir-900 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-noir-800 mb-6 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[11px] font-mono uppercase tracking-widest text-amber-700 dark:text-gold-400 font-bold">
                      LUXE Treasury & Marketplace Economics
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">Platform Profitability & P&L Statement</h2>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs font-mono text-slate-500 dark:text-noir-400 block font-medium">Courier OTP Handover Rate</span>
                  <span className="font-display text-lg text-emerald-700 dark:text-emerald-400 font-bold">
                    {adminFinancials.deliverySuccessRate || 100}% Verified
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl">
                  <span className="text-[11px] font-mono font-semibold uppercase text-slate-600 dark:text-noir-400">Gross Marketplace Sales (GMV)</span>
                  <p className="font-display text-2xl text-slate-900 dark:text-white font-bold mt-1">
                    ₹{Number(adminFinancials.totalGMV || totalVolume).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-noir-500 font-mono">Total customer checkout value</span>
                </div>

                <div className="p-4 bg-purple-50/70 dark:bg-noir-950 border border-purple-200 dark:border-purple-500/30 rounded-xl">
                  <span className="text-[11px] font-mono font-bold uppercase text-purple-700 dark:text-purple-400">Retained Commission (10%)</span>
                  <p className="font-display text-2xl text-purple-700 dark:text-purple-400 font-bold mt-1">
                    +₹{Number(adminFinancials.totalPlatformCommission || platformEarnings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <span className="text-[11px] text-purple-600/80 dark:text-noir-500 font-mono">Platform marketplace fee</span>
                </div>

                <div className="p-4 bg-emerald-50/70 dark:bg-noir-950 border border-emerald-200 dark:border-emerald-500/30 rounded-xl">
                  <span className="text-[11px] font-mono font-bold uppercase text-emerald-700 dark:text-emerald-400">Net Platform Operating Margin</span>
                  <p className="font-display text-2xl text-emerald-700 dark:text-emerald-400 font-bold mt-1">
                    ₹{Number(adminFinancials.netAdminProfit || (platformEarnings * 0.8)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <span className="text-[11px] text-emerald-600/80 dark:text-emerald-500/80 font-mono">After gateway card costs (2%)</span>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl">
                  <span className="text-[11px] font-mono font-semibold uppercase text-slate-600 dark:text-noir-400">Merchant Disbursed Wires</span>
                  <p className="font-display text-2xl text-slate-900 dark:text-noir-200 font-bold mt-1">
                    ₹{Number(adminFinancials.totalWireDisbursed || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <span className="text-[11px] text-amber-700 dark:text-gold-400 font-mono font-medium">Cleared via Fedwire / ACH</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card p-6">
                <h2 className="font-display text-xl text-slate-900 dark:text-noir-50 font-bold mb-4 flex items-center gap-2">
                  <Store size={18} className="text-amber-600 dark:text-gold-400" /> Active Merchants ({merchants.length})
                </h2>
                <div className="space-y-3">
                  {merchants.slice(0, 5).map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-noir-800/40 border border-slate-200 dark:border-noir-800 rounded-lg">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-noir-200">{m.businessName}</p>
                        <p className="text-xs text-slate-500 dark:text-noir-500 font-mono">{m.user?.email}</p>
                      </div>
                      <span className={`text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded border font-bold ${
                        m.status === 'APPROVED' ? 'bg-emerald-50 dark:bg-green-500/10 text-emerald-700 dark:text-green-400 border-emerald-300 dark:border-green-500/30' : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-300 dark:border-red-500/30'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-6">
                <h2 className="font-display text-xl text-slate-900 dark:text-noir-50 font-bold mb-4 flex items-center gap-2">
                  <ShoppingBag size={18} className="text-amber-600 dark:text-gold-400" /> Recent Marketplace Orders ({orders.length})
                </h2>
                <div className="space-y-3">
                  {orders.slice(0, 5).map((o) => (
                    <div key={o._id} className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-noir-800/40 border border-slate-200 dark:border-noir-800 rounded-lg">
                      <div>
                        <p className="font-mono text-sm font-bold text-slate-900 dark:text-noir-200">#{o._id.slice(-8).toUpperCase()}</p>
                        <p className="text-xs text-slate-600 dark:text-noir-500 font-medium">{o.user?.name || 'Customer'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-amber-600 dark:text-gold-400 font-bold">₹{o.total?.toFixed(2)}</p>
                        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-semibold ${
                          o.status === 'CANCELLED'
                            ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30'
                            : o.status === 'DELIVERED'
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                            : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
                        }`}>
                          {o.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}


        {/* 2. Wire Payout Approvals Tab */}
        {tab === 'payouts' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-noir-800">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Banknote size={20} className="text-amber-600 dark:text-gold-400" />
                  Merchant Wire Payout Approvals Queue
                </h2>
                <p className="text-xs text-slate-500 dark:text-noir-400 mt-1 font-medium">
                  Review, approve, or hold wire disbursements requested by verified marketplace sellers before bank settlement.
                </p>
              </div>
              <button
                onClick={fetchAdminData}
                className="px-3 py-1.5 border border-slate-300 dark:border-noir-700 bg-white dark:bg-noir-900 text-slate-700 dark:text-noir-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-noir-800 text-xs font-mono uppercase rounded transition-colors shadow-sm"
              >
                Refresh Queue
              </button>
            </div>

            <div className="card overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-noir-900/90 text-slate-700 dark:text-noir-400 font-mono uppercase tracking-wider border-b border-slate-200 dark:border-noir-800 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Payout Ref</th>
                    <th className="px-4 py-3">Merchant</th>
                    <th className="px-4 py-3">Destination Bank & Account</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3 text-right">Amount Requested</th>
                    <th className="px-4 py-3 text-center">Treasury Status</th>
                    <th className="px-4 py-3 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-noir-800/60 font-mono">
                  {adminPayouts.map((payout) => (
                    <tr key={payout.id} className="hover:bg-slate-50 dark:hover:bg-noir-900/40 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {payout.id}
                        <span className="block text-[10px] text-slate-500 dark:text-noir-500 font-sans mt-0.5">
                          {new Date(payout.processedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-semibold text-slate-900 dark:text-noir-100 font-sans">{payout.merchantName}</p>
                        <p className="text-[10px] text-slate-500 dark:text-noir-500">{payout.merchantEmail || 'Seller'}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-slate-800 dark:text-noir-200 font-sans font-medium">{payout.bankName}</p>
                        <p className="text-[10px] text-slate-500 dark:text-noir-500 font-mono">
                          Acct •••• {payout.accountMask} (ABA: {payout.routingNumber || '021000021'})
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="text-xs text-slate-700 dark:text-noir-300 bg-slate-100 dark:bg-noir-800 px-2 py-0.5 rounded border border-slate-200 dark:border-noir-700">
                          {payout.transferMethod || 'Fedwire Instant'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-amber-600 dark:text-gold-400 text-sm whitespace-nowrap">
                        ₹{Number(payout.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        {payout.status === 'PROCESSED' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 px-2 py-0.5 rounded">
                            <CheckCheck size={12} /> Settled
                          </span>
                        ) : payout.status === 'REJECTED' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-300 dark:border-red-500/30 px-2 py-0.5 rounded">
                            <X size={12} /> Held / Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 px-2 py-0.5 rounded">
                            <Clock size={12} /> Pending Approval
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleUpdatePayoutStatus(payout.id, 'PROCESSED')}
                            disabled={processingPayoutId === payout.id || payout.status === 'PROCESSED'}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 rounded text-xs font-semibold transition-colors disabled:opacity-40"
                            title="Approve and release wire disbursement"
                          >
                            Approve Wire
                          </button>
                          <button
                            onClick={() => handleUpdatePayoutStatus(payout.id, 'REJECTED')}
                            disabled={processingPayoutId === payout.id || payout.status === 'REJECTED'}
                            className="px-2.5 py-1 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-500/30 rounded text-xs font-semibold transition-colors disabled:opacity-40"
                            title="Flag and hold wire payout"
                          >
                            Hold / Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {adminPayouts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-noir-500 font-mono text-xs">
                        No merchant wire payouts submitted.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. Sellers Tab */}
        {tab === 'sellers' && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-noir-800 bg-slate-100 dark:bg-noir-900/50">
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Merchant</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Owner</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Catalog Size</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Commission</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Status</th>
                    <th className="text-right px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-noir-800/40">
                  {merchants.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-noir-800/20 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={m.logo || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=100'}
                            alt=""
                            className="w-10 h-10 object-cover bg-slate-100 dark:bg-noir-800 rounded"
                          />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-noir-200">{m.businessName}</p>
                            <p className="text-xs text-slate-500 dark:text-noir-500 font-mono">/{m.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-800 dark:text-noir-300">
                        {m.user?.name}<br />
                        <span className="text-xs text-slate-500 dark:text-noir-500 font-mono">{m.user?.email}</span>
                      </td>
                      <td className="px-5 py-4 font-mono text-slate-700 dark:text-noir-400 font-medium">{m._count?.products || 0} items</td>
                      <td className="px-5 py-4 font-mono text-amber-600 dark:text-gold-400 font-bold">{m.commissionRate || 10}%</td>
                      <td className="px-5 py-4">
                        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-bold ${
                          m.status === 'APPROVED' ? 'bg-emerald-50 dark:bg-green-500/10 text-emerald-700 dark:text-green-400 border-emerald-300 dark:border-green-500/20' : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-300 dark:border-red-500/20'
                        }`}>
                          {m.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => handleMerchantStatus(m.id, m.status)}
                          className={`text-xs font-mono px-3 py-1 border transition-colors rounded font-semibold ${
                            m.status === 'APPROVED'
                              ? 'border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10'
                              : 'border-emerald-300 dark:border-green-500/40 text-emerald-700 dark:text-green-400 hover:bg-emerald-50 dark:hover:bg-green-500/10'
                          }`}
                        >
                          {m.status === 'APPROVED' ? 'Suspend' : 'Approve'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. Products Tab */}
        {tab === 'products' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 dark:text-noir-500 font-mono font-medium">{products.length} products listed</p>
              <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm py-2">
                <Plus size={14} /> Add Product
              </button>
            </div>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-noir-800 bg-slate-100 dark:bg-noir-900/50">
                      <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Product</th>
                      <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Seller</th>
                      <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Category</th>
                      <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Price</th>
                      <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Stock</th>
                      <th className="text-right px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-slate-700 dark:text-noir-500 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-noir-800/40">
                    {products.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-noir-800/20 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'}
                              alt=""
                              className="w-12 h-12 object-cover bg-slate-100 dark:bg-noir-800 rounded"
                            />
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-noir-200">{p.name}</p>
                              <p className="text-xs text-slate-500 dark:text-noir-500 font-mono">{p.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs font-mono text-amber-700 dark:text-gold-500/90 bg-amber-50 dark:bg-gold-500/10 px-2 py-0.5 border border-amber-300 dark:border-gold-500/20 rounded font-semibold">
                            {p.merchant?.businessName || 'Platform Direct'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-700 dark:text-noir-400 font-medium">{p.category}</td>
                        <td className="px-5 py-4 font-mono text-amber-600 dark:text-gold-400 font-bold">₹{p.price}</td>
                        <td className="px-5 py-4 font-mono text-slate-800 dark:text-noir-300 font-semibold">{p.stock}</td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setAplusProduct(p)}
                              className="flex items-center gap-1 px-2 py-1 text-xs font-mono uppercase bg-amber-50 dark:bg-gold-500/10 hover:bg-amber-100 dark:hover:bg-gold-500/20 text-amber-700 dark:text-gold-400 border border-amber-300 dark:border-gold-500/30 rounded transition-colors font-bold"
                              title="A+ Visual Page Studio"
                            >
                              <Sparkles size={12} /> A+
                            </button>
                            <button
                              onClick={() => openEdit(p)}
                              className="p-1.5 text-slate-500 dark:text-noir-400 hover:text-amber-600 dark:hover:text-gold-400 transition-colors"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p._id)}
                              className="p-1.5 text-slate-500 dark:text-noir-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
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


        {/* 4. Orders & Delivery Logistics Tab */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {/* Order Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-noir-800">
              <span className="text-xs font-mono text-slate-600 dark:text-noir-500 font-semibold flex items-center gap-1 mr-2">
                <Filter size={12} /> Filter:
              </span>
              {[
                { id: 'ALL', label: 'All Orders' },
                { id: 'CANCEL_REQUESTED', label: `Cancel Requested (${pendingCancelCount})` },
                { id: 'ACTIVE', label: 'Active In-Flight' },
                { id: 'CONFIRMED', label: 'Confirmed' },
                { id: 'PICKED_UP', label: 'Picked Up' },
                { id: 'SHIPPED', label: 'In Transit' },
                { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
                { id: 'DELIVERED', label: 'Delivered' },
                { id: 'CANCELLED', label: 'Cancelled' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setOrderFilter(f.id)}
                  className={`px-3 py-1 text-xs font-mono uppercase whitespace-nowrap transition-colors border rounded ${
                    orderFilter === f.id
                      ? 'bg-amber-500 text-white border-amber-600 font-bold shadow-sm'
                      : f.id === 'CANCEL_REQUESTED' && pendingCancelCount > 0
                      ? 'border-orange-400 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 font-bold'
                      : 'border-slate-300 dark:border-noir-800 bg-white dark:bg-noir-900 text-slate-700 dark:text-noir-400 hover:text-slate-900 dark:hover:text-noir-200 hover:border-slate-400 dark:hover:border-noir-700 font-medium'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="card p-12 text-center text-slate-500 dark:text-noir-500 font-mono">
                No orders match the selected filter.
              </div>
            ) : (
              filteredOrders.map((o) => {
                const isCancelReq = o.status === 'CANCEL_REQUESTED';
                const isCancelled = o.status === 'CANCELLED';

                return (
                  <div key={o._id} className={`card p-5 ${isCancelReq ? 'border-orange-500/40 bg-orange-50/20 dark:bg-orange-500/[0.02]' : ''}`}>
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-noir-800 pb-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-slate-900 dark:text-noir-200 font-bold font-mono">ORDER #{o._id.slice(-8).toUpperCase()}</p>
                          <span className="text-[10px] font-mono text-slate-400 dark:text-noir-500">•</span>
                          <span className="text-xs text-slate-500 dark:text-noir-400 font-medium">{new Date(o.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-noir-200 mt-0.5">
                          Buyer: {o.user?.name} ({o.user?.email})
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div>
                          <p className="text-[10px] font-mono text-slate-500 dark:text-noir-500 uppercase font-semibold">Total Amount</p>
                          <p className="text-base font-display text-amber-600 dark:text-gold-400 font-bold">₹{o.total?.toFixed(2)}</p>
                        </div>

                        <span className={`text-xs font-mono uppercase tracking-widest px-3 py-1 rounded border font-bold ${
                          isCancelled
                            ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-300 dark:border-red-500/30'
                            : isCancelReq
                            ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-500/30'
                            : o.status === 'DELIVERED'
                            ? 'bg-emerald-50 dark:bg-green-500/10 text-emerald-700 dark:text-green-400 border-emerald-300 dark:border-green-500/30'
                            : 'bg-amber-50 dark:bg-gold-500/10 text-amber-700 dark:text-gold-400 border-amber-300 dark:border-gold-500/30'
                        }`}>
                          {o.status}
                        </span>

                        <button
                          onClick={() => openLogisticsModal(o)}
                          className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5 font-semibold"
                        >
                          <Truck size={13} /> Manage Logistics
                        </button>
                      </div>
                    </div>

                    {/* Cancellation Action Box */}
                    {isCancelReq && (
                      <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-300 dark:border-orange-500/30 p-3.5 mb-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle size={16} className="text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-orange-700 dark:text-orange-400 uppercase tracking-wider">
                              Customer Cancellation Request (Earliest Resolution)
                            </p>
                            <p className="text-xs text-slate-800 dark:text-noir-200 mt-0.5">
                              Reason provided: <span className="italic">"{o.cancellationReason || 'No reason provided'}"</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleResolveCancellation(o._id, 'APPROVE')}
                            className="bg-red-500 hover:bg-red-600 text-white text-xs font-mono uppercase px-3 py-1.5 transition-colors font-bold rounded"
                          >
                            Approve & Refund
                          </button>
                          <button
                            onClick={() => handleResolveCancellation(o._id, 'REJECT')}
                            className="btn-secondary text-xs py-1.5 px-3 font-mono uppercase font-semibold"
                          >
                            Decline & Ship
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Logistics and Delivery Information Banner */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-slate-50 dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 text-xs font-mono mb-4 rounded-lg">
                      <div>
                        <span className="text-slate-500 dark:text-noir-500 uppercase block text-[10px] font-semibold">Logistics Partner ("Who")</span>
                        <span className="text-slate-900 dark:text-noir-200 font-bold">{o.carrier || 'LUXE Express Prime'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-noir-500 uppercase block text-[10px] font-semibold">Tracking Number</span>
                        <span className="text-amber-600 dark:text-gold-400 font-bold">{o.trackingNumber || 'Pending'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-noir-500 uppercase block text-[10px] font-semibold">Assigned Fleet Courier</span>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className="text-slate-900 dark:text-noir-100 font-bold text-xs truncate max-w-[130px]">
                            {o.deliveryAgentName || 'Unassigned'}
                          </span>
                          <select
                            onChange={(e) => handleAssignOrderCourier(o._id || o.id, e.target.value)}
                            defaultValue=""
                            className="text-[10px] bg-white dark:bg-noir-800 border border-slate-300 dark:border-noir-700 rounded px-1.5 py-0.5 text-slate-700 dark:text-noir-200 outline-none"
                            title="Assign to registered courier partner"
                          >
                            <option value="" disabled>Assign Courier...</option>
                            {courierList.map((cp) => (
                              <option key={cp.id} value={cp.id}>
                                {cp.fullName} ({cp.vehicleType} • {cp.city})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Items & Shipping Destination */}
                    <div className="flex flex-col md:flex-row justify-between gap-6">
                      <div className="flex-1 space-y-2">
                        <p className="text-xs font-mono uppercase tracking-widest text-slate-500 dark:text-noir-500 mb-2 font-semibold">Order Items & Sellers</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {o.items?.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-noir-800/30 border border-slate-200 dark:border-noir-800 rounded-lg">
                              <img src={item.image} alt="" className="w-10 h-10 object-cover bg-slate-100 dark:bg-noir-800 rounded" />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-900 dark:text-noir-200 truncate">{item.name}</p>
                                <p className="text-[11px] text-slate-600 dark:text-noir-500 font-mono font-medium">Qty: {item.quantity} · ₹{item.price}</p>
                                {item.merchant?.businessName && (
                                  <p className="text-[10px] text-amber-700 dark:text-gold-500/80 font-mono font-semibold">Seller: {item.merchant.businessName}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="md:w-64 border-t md:border-t-0 md:border-l border-slate-200 dark:border-noir-800 pt-4 md:pt-0 md:pl-6">
                        <p className="text-xs font-mono uppercase tracking-widest text-slate-500 dark:text-noir-500 mb-2 flex items-center gap-1.5 font-semibold">
                          <Truck size={13} /> Destination
                        </p>
                        <p className="text-xs text-slate-700 dark:text-noir-300 leading-relaxed font-medium">
                          {o.shippingAddress?.street}<br />
                          {o.shippingAddress?.city}, {o.shippingAddress?.state} {o.shippingAddress?.zipCode}<br />
                          {o.shippingAddress?.country}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* COURIER FLEET & DELIVERY CONTROL TOWER TAB (Admin Only) */}
        {tab === 'couriers' && (
          <div className="space-y-6">
            {/* Header & Registration CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-gold-400 border border-amber-500/30 px-2 py-0.5 rounded">
                    Admin Master Logistics Hub
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-noir-500">
                    Confidential &bull; Super Admin Only
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-noir-50 mt-1 flex items-center gap-2">
                  <Truck size={22} className="text-amber-600 dark:text-gold-400" />
                  Courier Fleet & Delivery Partner Network
                </h2>
                <p className="text-xs text-slate-600 dark:text-noir-400 mt-1">
                  Only Administrators have global visibility into all registered courier partners, product delivery tallies, live duty states, and handover verification records.
                </p>
              </div>

              <Link
                to="/courier/register"
                className="btn-primary text-xs py-2.5 px-4 flex items-center gap-2 font-bold whitespace-nowrap self-start sm:self-auto shadow-sm"
              >
                <Plus size={15} />
                <span>Onboard Delivery Partner</span>
              </Link>
            </div>

            {/* Fleet Analytics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase text-slate-500 dark:text-noir-400">Total Registered Couriers</span>
                  <Truck size={16} className="text-amber-600 dark:text-gold-400" />
                </div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-noir-50">{courierList.length}</p>
                <span className="text-[10px] text-slate-500 dark:text-noir-500 font-mono">Blinkit-style partner fleet</span>
              </div>

              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase text-emerald-800 dark:text-emerald-400">On Duty (Online Now)</span>
                  <Radio size={16} className="text-emerald-600 animate-pulse" />
                </div>
                <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  {courierList.filter((c) => c.isOnline && c.status === 'APPROVED').length}
                </p>
                <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 font-mono">Active on route</span>
              </div>

              <div className="p-4 bg-purple-50/70 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase text-purple-800 dark:text-purple-400">Total Products Delivered</span>
                  <Package size={16} className="text-purple-600 dark:text-purple-400" />
                </div>
                <p className="text-2xl font-extrabold text-purple-700 dark:text-purple-300">
                  {courierList.reduce((acc, c) => acc + (c.totalProductsDelivered || 0), 0)}
                </p>
                <span className="text-[10px] text-purple-600/80 dark:text-noir-500 font-mono">Across all marketplace sellers</span>
              </div>

              <div className="p-4 bg-amber-50/70 dark:bg-gold-500/10 border border-amber-200 dark:border-gold-500/20 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase text-amber-800 dark:text-gold-400">Total Delivery Value</span>
                  <ShieldCheck size={16} className="text-amber-600 dark:text-gold-400" />
                </div>
                <p className="text-2xl font-extrabold text-amber-700 dark:text-gold-300">
                  ₹{courierList.reduce((acc, c) => acc + (c.totalDeliveredValue || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-[10px] text-amber-700/80 dark:text-gold-400/80 font-mono">Escrow-verified deliveries</span>
              </div>
            </div>

            {/* Couriers Table */}
            <div className="card overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-noir-800 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-noir-50 text-sm">
                    Registered Delivery Fleet Partners ({courierList.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-noir-400 mt-0.5">
                    Click "View Delivered Products" on any courier to inspect exact merchandise lines, seller stores, and drop-off timestamps.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-noir-900/80 border-b border-slate-200 dark:border-noir-800 text-[10px] uppercase font-mono tracking-wider text-slate-500 dark:text-noir-400">
                    <tr>
                      <th className="p-4">Delivery Partner</th>
                      <th className="p-4">Vehicle & License</th>
                      <th className="p-4">City & Hub</th>
                      <th className="p-4 text-center">Duty Status</th>
                      <th className="p-4 text-right">Orders Delivered</th>
                      <th className="p-4 text-right">Products Delivered</th>
                      <th className="p-4 text-right">Escrow GMV</th>
                      <th className="p-4 text-center">OTP Rate</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-noir-800">
                    {courierList.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-slate-500 dark:text-noir-500 font-mono">
                          No courier partners registered yet. Use "Onboard Delivery Partner" to register couriers.
                        </td>
                      </tr>
                    ) : (
                      courierList.map((cp) => (
                        <tr key={cp.id} className="hover:bg-slate-50/50 dark:hover:bg-noir-800/30 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-600 dark:text-gold-400 font-bold flex items-center justify-center font-mono">
                                {cp.fullName.charAt(0)}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 dark:text-noir-100">{cp.fullName}</p>
                                <p className="text-[11px] text-slate-500 dark:text-noir-400 font-mono">{cp.email || cp.phone}</p>
                              </div>
                            </div>
                          </td>

                          <td className="p-4 font-mono text-[11px]">
                            <p className="font-semibold text-slate-800 dark:text-noir-200">{cp.vehicleType}</p>
                            <p className="text-slate-500 dark:text-noir-400">{cp.vehicleNumber} • {cp.drivingLicense || 'Verified'}</p>
                          </td>

                          <td className="p-4 font-mono text-[11px]">
                            <p className="font-bold text-slate-900 dark:text-noir-100">{cp.city}</p>
                            <p className="text-slate-500 dark:text-noir-400 text-[10px]">{cp.hub}</p>
                          </td>

                          <td className="p-4 text-center whitespace-nowrap">
                            {cp.isOnline ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-500/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                On Duty
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-noir-400 bg-slate-100 dark:bg-noir-800 px-2 py-0.5 rounded border border-slate-200 dark:border-noir-700">
                                Offline
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-right font-mono font-bold text-slate-800 dark:text-noir-200">
                            {cp.totalOrdersDelivered || 0}
                          </td>

                          <td className="p-4 text-right">
                            <span className="px-2 py-0.5 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 font-mono font-extrabold text-xs rounded">
                              {cp.totalProductsDelivered || 0} Products
                            </span>
                          </td>

                          <td className="p-4 text-right font-mono font-bold text-amber-600 dark:text-gold-400">
                            ₹{Number(cp.totalDeliveredValue || 0).toFixed(2)}
                          </td>

                          <td className="p-4 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {cp.otpRate || 100}%
                          </td>

                          <td className="p-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedCourierDetails(cp)}
                                className="px-2.5 py-1 bg-amber-50 dark:bg-gold-500/10 hover:bg-amber-100 dark:hover:bg-gold-500/20 text-amber-800 dark:text-gold-400 border border-amber-300 dark:border-gold-500/30 text-[11px] font-bold rounded transition-colors flex items-center gap-1"
                                title="Inspect product delivery details"
                              >
                                <Package size={12} />
                                <span>Delivered Products</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleCourierStatus(cp.id, cp.status)}
                                className={`px-2 py-1 text-[11px] font-bold rounded border transition-colors ${
                                  cp.status === 'APPROVED'
                                    ? 'bg-slate-100 dark:bg-noir-800 text-slate-600 dark:text-noir-400 border-slate-300 dark:border-noir-700 hover:text-red-600'
                                    : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30'
                                }`}
                              >
                                {cp.status === 'APPROVED' ? 'Suspend' : 'Approve'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 5. Bank Promotions & Instant Card Discounts Tab */}
        {tab === 'promotions' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl text-slate-900 dark:text-noir-100 font-bold flex items-center gap-2">
                  <CreditCard size={20} className="text-amber-600 dark:text-gold-400" />
                  Bank Promotions & Card BIN Engine
                </h2>
                <p className="text-xs text-slate-500 dark:text-noir-400 font-mono mt-1 font-medium">
                  Configure instant card discounts applied automatically at checkout when the customer enters their card BIN.
                </p>
              </div>

              <button
                onClick={() => setShowPromoModal(true)}
                className="btn-primary flex items-center gap-2 py-2 px-4 text-xs font-mono uppercase font-bold self-start sm:self-auto shadow-sm"
              >
                <Plus size={14} /> Create Bank Promotion
              </button>
            </div>

            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-100 dark:bg-noir-900 border-b border-slate-200 dark:border-noir-800 text-slate-700 dark:text-noir-400 font-semibold uppercase">
                    <tr>
                      <th className="p-4">Bank & Offer Title</th>
                      <th className="p-4">Discount Rules</th>
                      <th className="p-4">Min Spend</th>
                      <th className="p-4">Eligible BINs</th>
                      <th className="p-4">Validity Window</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-noir-800">
                    {promotions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500 dark:text-noir-500">
                          No bank promotions configured yet. Click "+ Create Bank Promotion" to add one.
                        </td>
                      </tr>
                    ) : (
                      promotions.map((pr) => (
                        <tr key={pr.id} className="hover:bg-slate-50 dark:hover:bg-noir-800/30 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-xs font-bold text-amber-600 dark:text-gold-400 flex-shrink-0">
                                💳
                              </span>
                              <div>
                                <span className="text-amber-600 dark:text-gold-400 font-bold block">{pr.bankName}</span>
                                <span className="text-slate-800 dark:text-noir-200 font-sans text-xs font-medium">{pr.title}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="font-bold text-slate-900 dark:text-noir-100">
                              {pr.discountType === 'PERCENTAGE'
                                ? `${pr.discountValue}% OFF`
                                : `-₹${pr.discountValue.toFixed(2)} FLAT`}
                            </span>
                            {pr.maxDiscount && (
                              <span className="block text-[10px] text-slate-500 dark:text-noir-500 font-medium">
                                Max cap: ₹{pr.maxDiscount.toFixed(2)}
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-slate-800 dark:text-noir-300 font-semibold">
                            ₹{pr.minOrderValue.toFixed(2)}
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1 max-w-[160px]">
                              {(pr.eligibleBins || []).slice(0, 3).map((bin, i) => (
                                <span
                                  key={i}
                                  className="px-1.5 py-0.5 bg-slate-100 dark:bg-noir-800 border border-slate-200 dark:border-noir-700 text-[10px] text-slate-700 dark:text-noir-300 rounded font-medium"
                                >
                                  {bin}
                                </span>
                              ))}
                              {pr.eligibleBins?.length > 3 && (
                                <span className="text-[10px] text-amber-600 dark:text-gold-400 font-bold">
                                  +{pr.eligibleBins.length - 3} more
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-slate-600 dark:text-noir-400 text-[11px] font-medium">
                            Until {new Date(pr.expiresAt).toLocaleDateString()}
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleTogglePromo(pr.id, pr.isActive)}
                              className={`px-2.5 py-1 text-[10px] uppercase font-bold rounded border transition-colors ${
                                pr.isActive
                                  ? 'bg-emerald-50 dark:bg-green-500/10 text-emerald-700 dark:text-green-400 border-emerald-300 dark:border-green-500/30 hover:bg-emerald-100 dark:hover:bg-green-500/20'
                                  : 'bg-slate-100 dark:bg-noir-800 text-slate-500 dark:text-noir-500 border-slate-300 dark:border-noir-700 hover:text-slate-700 dark:hover:text-noir-300'
                              }`}
                            >
                              {pr.isActive ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleDeletePromo(pr.id)}
                              className="p-1.5 text-slate-400 dark:text-noir-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                              title="Delete Promotion"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}



        {/* LOGISTICS & DISPATCH MODAL */}
        {showLogisticsModal && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-noir-800 mb-6">
                <div>
                  <h2 className="font-display text-xl text-noir-50 flex items-center gap-2">
                    <Truck size={18} className="text-gold-400" /> Dispatch & Delivery Logistics
                  </h2>
                  <p className="text-xs font-mono text-noir-400 mt-0.5">
                    Order #{selectedOrder?._id.slice(-8).toUpperCase()}
                  </p>
                </div>
                <button onClick={() => setShowLogisticsModal(false)} className="text-noir-500 hover:text-noir-200">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveLogistics} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Delivery Status *
                  </label>
                  <select
                    value={logisticsForm.status}
                    onChange={(e) => setLogisticsForm({ ...logisticsForm, status: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="CONFIRMED">CONFIRMED (Order Placed & Verified)</option>
                    <option value="PICKED_UP">PICKED_UP (Picked from Merchant Warehouse)</option>
                    <option value="SHIPPED">SHIPPED (In Transit with Courier)</option>
                    <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY (Out with Courier Agent)</option>
                    <option value="DELIVERED">DELIVERED (Successfully Handed to Customer)</option>
                    <option value="CANCELLED">CANCELLED (Cancel & Restore Stock)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Logistics Courier ("Who")
                    </label>
                    <select
                      value={logisticsForm.carrier}
                      onChange={(e) => setLogisticsForm({ ...logisticsForm, carrier: e.target.value })}
                      className="input-field text-sm"
                    >
                      {CARRIER_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Tracking / AWB Number *
                    </label>
                    <input
                      required
                      value={logisticsForm.trackingNumber}
                      onChange={(e) => setLogisticsForm({ ...logisticsForm, trackingNumber: e.target.value })}
                      className="input-field text-sm font-mono"
                      placeholder="e.g. TRK-982149"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Delivery Person Name
                    </label>
                    <input
                      value={logisticsForm.deliveryAgentName}
                      onChange={(e) => setLogisticsForm({ ...logisticsForm, deliveryAgentName: e.target.value })}
                      className="input-field text-sm"
                      placeholder="e.g. Marcus Vance"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Delivery Person Phone Number
                    </label>
                    <input
                      value={logisticsForm.deliveryAgentPhone}
                      onChange={(e) => setLogisticsForm({ ...logisticsForm, deliveryAgentPhone: e.target.value })}
                      className="input-field text-sm font-mono"
                      placeholder="e.g. +1 (555) 389-2140"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Estimated Delivery Date
                  </label>
                  <input
                    type="date"
                    value={logisticsForm.estimatedDelivery}
                    onChange={(e) => setLogisticsForm({ ...logisticsForm, estimatedDelivery: e.target.value })}
                    className="input-field text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Milestone Event Note (Customer Timeline)
                  </label>
                  <input
                    value={logisticsForm.eventNote}
                    onChange={(e) => setLogisticsForm({ ...logisticsForm, eventNote: e.target.value })}
                    className="input-field text-sm"
                    placeholder="e.g. Dispatched from primary hub via express air"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowLogisticsModal(false)}
                    className="btn-secondary text-sm py-2 px-4"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingLogistics}
                    className="btn-primary text-sm py-2 px-5 disabled:opacity-50"
                  >
                    {updatingLogistics ? 'Saving...' : 'Update Logistics'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Product Modal */}
        {showProductModal && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
              <div className="flex items-center justify-between pb-4 border-b border-noir-800 mb-6">
                <h2 className="font-display text-xl text-noir-50">
                  {editProduct ? 'Edit Product' : 'Add Product'}
                </h2>
                <button onClick={() => setShowProductModal(false)} className="text-noir-500 hover:text-noir-200">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Title *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Compare Price (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.originalPrice}
                      onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="input-field"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Brand *
                    </label>
                    <input
                      required
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Stock Units *
                  </label>
                  <input
                    type="number"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Image URL
                  </label>
                  <input
                    type="url"
                    value={form.images[0] || ''}
                    onChange={(e) => setForm({ ...form, images: [e.target.value] })}
                    className="input-field"
                    placeholder="https://images.unsplash.com/..."
                  />
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mt-3 mb-1">
                    Or upload a product image (max 50 MB)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProductImageUpload}
                    disabled={uploadingProductImage}
                    className="input-field"
                  />
                  {uploadingProductImage && <p className="text-xs text-gold-400 mt-1">Uploading securely…</p>}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowProductModal(false)}
                    className="btn-secondary text-sm py-2 px-4"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary text-sm py-2 px-5 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editProduct ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CREATE PROMOTION MODAL */}
        {showPromoModal && (
          <div className="fixed inset-0 z-50 bg-noir-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="card max-w-lg w-full p-6 border-noir-700 shadow-2xl animate-fade-in space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-noir-800">
                <h3 className="font-display text-lg text-noir-100 font-bold flex items-center gap-2">
                  <CreditCard size={18} className="text-gold-400" /> Create Bank Card Promotion
                </h3>
                <button onClick={() => setShowPromoModal(false)} className="text-noir-400 hover:text-noir-100">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreatePromo} className="space-y-4 text-xs font-mono">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="uppercase text-noir-400 block mb-1">Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={promoForm.bankName}
                      onChange={(e) => setPromoForm({ ...promoForm, bankName: e.target.value })}
                      placeholder="e.g. HDFC Bank, Chase"
                      className="input-field text-xs"
                    />
                  </div>
                  <div>
                    <label className="uppercase text-noir-400 block mb-1">Discount Type *</label>
                    <select
                      value={promoForm.discountType}
                      onChange={(e) => setPromoForm({ ...promoForm, discountType: e.target.value })}
                      className="input-field text-xs"
                    >
                      <option value="FLAT">FLAT (₹ amount off)</option>
                      <option value="PERCENTAGE">PERCENTAGE (% off)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="uppercase text-noir-400 block mb-1">Offer Title *</label>
                  <input
                    type="text"
                    required
                    value={promoForm.title}
                    onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
                    placeholder="e.g. Flat ₹50 Off on HDFC Credit Cards"
                    className="input-field text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="uppercase text-noir-400 block mb-1">
                      {promoForm.discountType === 'PERCENTAGE' ? 'Discount %' : 'Discount (₹)'} *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={promoForm.discountValue}
                      onChange={(e) => setPromoForm({ ...promoForm, discountValue: e.target.value })}
                      placeholder={promoForm.discountType === 'PERCENTAGE' ? '10' : '50'}
                      className="input-field text-xs"
                    />
                  </div>

                  <div>
                    <label className="uppercase text-noir-400 block mb-1">Max Discount (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={promoForm.maxDiscount}
                      onChange={(e) => setPromoForm({ ...promoForm, maxDiscount: e.target.value })}
                      placeholder="150 (Optional)"
                      className="input-field text-xs"
                    />
                  </div>

                  <div>
                    <label className="uppercase text-noir-400 block mb-1">Min Spend (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={promoForm.minOrderValue}
                      onChange={(e) => setPromoForm({ ...promoForm, minOrderValue: e.target.value })}
                      placeholder="100"
                      className="input-field text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="uppercase text-noir-400 block mb-1">
                    Eligible Card BINs (First 6 digits, comma separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={promoForm.eligibleBins}
                    onChange={(e) => setPromoForm({ ...promoForm, eligibleBins: e.target.value })}
                    placeholder="e.g. 411111, 412345, 524123"
                    className="input-field text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="uppercase text-noir-400 block mb-1">Offer Expiration Date</label>
                  <input
                    type="date"
                    value={promoForm.expiresAt}
                    onChange={(e) => setPromoForm({ ...promoForm, expiresAt: e.target.value })}
                    className="input-field text-xs font-mono"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowPromoModal(false)}
                    className="btn-secondary text-xs uppercase py-2 px-4"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPromo}
                    className="btn-primary text-xs uppercase font-bold py-2 px-5"
                  >
                    {savingPromo ? 'Creating...' : 'Create Promotion'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Dynamic A+ Content Studio Modal for Admins */}
        
        {/* COURIER PARTNER DELIVERED PRODUCTS INSPECTION MODAL */}
        {selectedCourierDetails && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-4xl p-6 max-h-[90vh] overflow-y-auto space-y-6">
              {/* Modal Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-noir-800">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-gold-400 flex items-center justify-center font-bold text-lg font-mono">
                    <Bike size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold font-display text-slate-900 dark:text-noir-50">
                        {selectedCourierDetails.fullName}
                      </h2>
                      {selectedCourierDetails.isOnline ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                          On Duty
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-500 dark:text-noir-400 bg-slate-100 dark:bg-noir-800 px-2 py-0.5 rounded border border-slate-200 dark:border-noir-700">
                          Offline
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-500 dark:text-noir-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span><Phone size={12} className="inline mr-1" />{selectedCourierDetails.phone}</span>
                      <span>•</span>
                      <span>{selectedCourierDetails.vehicleType} ({selectedCourierDetails.vehicleNumber})</span>
                      <span>•</span>
                      <span>Hub: {selectedCourierDetails.hub}, {selectedCourierDetails.city}</span>
                      <span>•</span>
                      <span>DL: {selectedCourierDetails.drivingLicense || 'Verified'}</span>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCourierDetails(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-noir-200 rounded-lg hover:bg-slate-100 dark:hover:bg-noir-800 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Courier Performance Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-purple-50/70 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 rounded-xl">
                  <span className="text-[10px] font-mono font-bold uppercase text-purple-700 dark:text-purple-400">Products Delivered</span>
                  <p className="text-xl font-extrabold text-purple-800 dark:text-purple-300 mt-0.5">
                    {selectedCourierDetails.totalProductsDelivered || 0}
                  </p>
                </div>

                <div className="p-3 bg-amber-50/70 dark:bg-gold-500/10 border border-amber-200 dark:border-gold-500/20 rounded-xl">
                  <span className="text-[10px] font-mono font-bold uppercase text-amber-700 dark:text-gold-400">Total GMV Delivered</span>
                  <p className="text-xl font-extrabold text-amber-700 dark:text-gold-300 mt-0.5">
                    ₹{Number(selectedCourierDetails.totalDeliveredValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>

                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl">
                  <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 dark:text-emerald-400">OTP Handover Rate</span>
                  <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {selectedCourierDetails.otpRate || 100}%
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-xl">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-noir-400">Partner Rating</span>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-noir-50 mt-0.5">
                    ★ {selectedCourierDetails.rating || 4.9}
                  </p>
                </div>
              </div>

              {/* Delivery History Manifest */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-noir-100 flex items-center gap-1.5">
                    <Package size={16} className="text-amber-600 dark:text-gold-400" />
                    Delivered Merchandise Breakdown ({selectedCourierDetails.deliveryLog?.length || 0} Orders)
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-noir-400">
                    Product-level seller tracking logs
                  </span>
                </div>

                {(!selectedCourierDetails.deliveryLog || selectedCourierDetails.deliveryLog.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-noir-900/40 border border-dashed border-slate-200 dark:border-noir-800 rounded-2xl">
                    <Package size={32} className="mx-auto text-slate-400 dark:text-noir-600 mb-2" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-noir-300">
                      No delivery runs completed yet
                    </p>
                    <p className="text-xs text-slate-500 dark:text-noir-500 mt-1 font-mono">
                      Once orders assigned to {selectedCourierDetails.fullName} are fulfilled, product-level logs will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedCourierDetails.deliveryLog.map((orderLog, idx) => (
                      <div
                        key={orderLog.orderId || idx}
                        className="p-4 bg-slate-50/70 dark:bg-noir-900/50 border border-slate-200 dark:border-noir-800 rounded-xl space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-noir-800 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900 dark:text-noir-100">
                              Order #{orderLog.orderNumber || orderLog.orderId?.slice(-8).toUpperCase()}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              orderLog.status === 'DELIVERED'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-gold-500/20 dark:text-gold-300'
                            }`}>
                              {orderLog.status || 'DELIVERED'}
                            </span>
                            {orderLog.isOtpVerified && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCheck size={12} /> OTP Verified
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-slate-500 dark:text-noir-400 text-[11px] flex items-center gap-2">
                            <span>Delivered: {orderLog.deliveredAt ? new Date(orderLog.deliveredAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'In Transit'}</span>
                            <span className="font-bold text-amber-600 dark:text-gold-400">Total: ₹{Number(orderLog.total || 0).toFixed(2)}</span>
                          </div>
                        </div>

                        {/* Items Table for this order */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-[10px] font-mono uppercase text-slate-400 dark:text-noir-500 border-b border-slate-200 dark:border-noir-800/60">
                                <th className="pb-1.5 font-semibold">Delivered Product</th>
                                <th className="pb-1.5 font-semibold">Origin Seller</th>
                                <th className="pb-1.5 text-center font-semibold">Qty</th>
                                <th className="pb-1.5 text-right font-semibold">Price</th>
                                <th className="pb-1.5 font-semibold">Sent by Courier</th>
                                <th className="pb-1.5 font-semibold">Delivered At</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-noir-800/40">
                              {orderLog.products?.map((prod, pIdx) => (
                                <tr key={prod.itemId || pIdx} className="hover:bg-white/60 dark:hover:bg-noir-800/40 transition-colors">
                                  <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-noir-100">
                                    {prod.name}
                                  </td>
                                  <td className="py-2 pr-3">
                                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-noir-300">
                                      <Store size={11} className="text-amber-500" />
                                      {prod.sellerName}
                                    </span>
                                  </td>
                                  <td className="py-2 text-center font-mono font-bold text-slate-700 dark:text-noir-300">
                                    {prod.quantity}
                                  </td>
                                  <td className="py-2 text-right font-mono font-bold text-amber-600 dark:text-gold-400 pr-3">
                                    ₹{Number(prod.price * prod.quantity).toFixed(2)}
                                  </td>
                                  <td className="py-2 pr-3 font-mono text-[10px] text-slate-500 dark:text-noir-400">
                                    {prod.sentByCourierAt ? new Date(prod.sentByCourierAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                                  </td>
                                  <td className="py-2 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                                    {prod.deliveredAt ? new Date(prod.deliveredAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Close Button */}
              <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-noir-800">
                <button
                  type="button"
                  onClick={() => setSelectedCourierDetails(null)}
                  className="btn-secondary text-xs uppercase py-2 px-5 font-bold"
                >
                  Close Manifest
                </button>
              </div>
            </div>
          </div>
        )}

        <APlusBuilderModal
          product={aplusProduct}
          isOpen={!!aplusProduct}
          onClose={() => setAplusProduct(null)}
          onSaved={(updated) => {
            setProducts((prev) =>
              prev.map((p) =>
                (p._id || p.id) === (updated._id || updated.id) ? { ...p, ...updated } : p
              )
            );
          }}
        />

      </div>
    </div>
  );
}
