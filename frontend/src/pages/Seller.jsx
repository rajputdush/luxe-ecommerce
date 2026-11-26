import { useState, useEffect } from 'react';
import { Navigate, useSearchParams, Link } from 'react-router-dom';
import {
  Package,
  ShoppingBag,
  DollarSign,
  Plus,
  Trash2,
  Edit2,
  X,
  Store,
  TrendingUp,
  Percent,
  CheckCircle2,
  AlertCircle,
  Truck,
  Phone,
  User,
  Clock,
  AlertTriangle,
  RotateCcw,
  Check,
  Send,
  Sparkles,
  Award,
  Zap,
  CreditCard,
  Banknote,
  Building2,
  Download,
  ArrowDownRight,
  ArrowUpRight,
  ShieldCheck,
  Wallet,
  RefreshCw,
  FileText,
  CheckCheck,
  Loader2,
  KeyRound,
  ExternalLink,
  Shuffle,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { PageLoader } from '../components/Loaders';
import { useAuth } from '../context/AuthContext';
import APlusBuilderModal from '../components/APlusBuilderModal';
import ListOfferModal from '../components/ListOfferModal';
import TaxInvoiceModal from '../components/TaxInvoiceModal';
import { downloadArchivalInvoice } from '../utils/archivalInvoice';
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

export default function Seller() {
  const { user, updateUser, isSeller } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [myOffers, setMyOffers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [activeInquiryReplyId, setActiveInquiryReplyId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [sellerOtpModalOrder, setSellerOtpModalOrder] = useState(null);
  const [sellerOtpInput, setSellerOtpInput] = useState('');
  const [verifyingSellerOtp, setVerifyingSellerOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(null);
  const [showListOfferModal, setShowListOfferModal] = useState(false);

  // Returns State
  const [returnsList, setReturnsList] = useState([]);
  const [loadingReturns, setLoadingReturns] = useState(false);
  const [resolvingReturn, setResolvingReturn] = useState(false);
  const [returnFilter, setReturnFilter] = useState('ALL');
  const [resolveModal, setResolveModal] = useState({
    isOpen: false,
    returnItem: null,
    action: 'APPROVE',
    note: '',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [tab, setTabState] = useState(() => {
    return urlTab && ['products', 'offers', 'orders', 'returns', 'payouts', 'messages', 'settings'].includes(urlTab)
      ? urlTab
      : 'products';
  });

  useEffect(() => {
    const currentTab = searchParams.get('tab');
    if (currentTab && ['products', 'offers', 'orders', 'returns', 'payouts', 'messages', 'settings'].includes(currentTab)) {
      setTabState(currentTab);
    }
  }, [searchParams]);

  const setTab = (newTab) => {
    setTabState(newTab);
    setSearchParams({ tab: newTab });
  };

  // Product modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [aplusProduct, setAplusProduct] = useState(null);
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

  // Store Settings State
  const [storeForm, setStoreForm] = useState({
    businessName: '',
    description: '',
    logo: '',
    banner: '',
    phone: '',
    supportEmail: '',
    returnPolicy: '',
  });
  const [savingStore, setSavingStore] = useState(false);
  const [showCloseStoreModal, setShowCloseStoreModal] = useState(false);
  const [closingStore, setClosingStore] = useState(false);

  // Payouts & Commission Settlements State
  const [settlementData, setSettlementData] = useState({
    metrics: {
      grossRevenue: 0,
      commissionRate: 10,
      totalCommissionFees: 0,
      totalProcessingFees: 0,
      netEarningsLifetime: 0,
      inEscrowBalance: 0,
      lifetimeSettled: 0,
      totalDisbursed: 0,
      availableForPayout: 0,
    },
    ledger: [],
    payoutHistory: [],
  });
  const [loadingSettlements, setLoadingSettlements] = useState(false);
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    amount: '',
    bankName: 'JP Morgan Chase Private Client',
    accountNumber: '',
    routingNumber: '021000021',
    transferMethod: 'Fedwire Instant',
  });
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [ledgerFilter, setLedgerFilter] = useState('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');

  const fetchSettlements = async () => {
    setLoadingSettlements(true);
    try {
      const { data } = await api.get('/merchants/my/settlements');
      if (data && data.metrics) {
        setSettlementData(data);
      }
    } catch (err) {
      console.warn('Failed to fetch settlements:', err.message);
    } finally {
      setLoadingSettlements(false);
    }
  };

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    const num = parseFloat(payoutForm.amount);
    if (!num || num <= 0) {
      toast.error('Please enter a valid payout amount');
      return;
    }
    if (num > (settlementData.metrics?.availableForPayout || 0)) {
      toast.error(`Amount exceeds available balance (₹${(settlementData.metrics?.availableForPayout || 0).toFixed(2)})`);
      return;
    }
    if (!payoutForm.bankName || !payoutForm.accountNumber) {
      toast.error('Please enter complete bank and account credentials');
      return;
    }

    setRequestingPayout(true);
    try {
      const { data } = await api.post('/merchants/my/payouts/request', payoutForm);
      toast.success(data.message || 'Wire disbursement initiated successfully!', { icon: '💸' });
      setShowPayoutModal(false);
      setPayoutForm({
        amount: '',
        bankName: 'JP Morgan Chase Private Client',
        accountNumber: '',
        routingNumber: '021000021',
        transferMethod: 'Fedwire Instant',
      });
      fetchSettlements();
      fetchSellerData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payout request failed');
    } finally {
      setRequestingPayout(false);
    }
  };

  const fetchReturns = () => {
    setLoadingReturns(true);
    api.get('/returns/merchant')
      .then((res) => setReturnsList(res.data || []))
      .catch(() => {})
      .finally(() => setLoadingReturns(false));
  };

  const handleResolveReturn = async () => {
    if (!resolveModal.returnItem) return;
    setResolvingReturn(true);
    try {
      await api.put(`/returns/${resolveModal.returnItem.id}/resolve`, {
        action: resolveModal.action,
        resolutionNote: resolveModal.note,
      });
      toast.success(
        resolveModal.action === 'APPROVE'
          ? 'Return approved! Refund credited to customer wallet.'
          : 'Return request declined'
      );
      setResolveModal({ isOpen: false, returnItem: null, action: 'APPROVE', note: '' });
      fetchReturns();
      fetchSellerData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to resolve return');
    } finally {
      setResolvingReturn(false);
    }
  };

  const fetchSellerData = async () => {
    setLoading(true);
    try {
      const [dashRes, ordersRes, offersRes, inquiriesRes, returnsRes] = await Promise.all([
        api.get('/merchants/my/dashboard'),
        api.get('/orders'),
        api.get('/merchants/my/offers').catch(() => ({ data: [] })),
        api.get('/inquiries/merchant').catch(() => ({ data: [] })),
        api.get('/returns/merchant').catch(() => ({ data: [] })),
      ]);
      setStats(dashRes.data);
      setOrders(ordersRes.data);
      setMyOffers(offersRes.data || []);
      setInquiries(inquiriesRes.data || []);
      setReturnsList(returnsRes.data || []);

      if (dashRes.data?.merchant) {
        setStoreForm({
          businessName: dashRes.data.merchant.businessName || '',
          description: dashRes.data.merchant.description || '',
          logo: dashRes.data.merchant.logo || '',
          banner: dashRes.data.merchant.banner || '',
          phone: dashRes.data.merchant.phone || '',
          supportEmail: dashRes.data.merchant.supportEmail || '',
          returnPolicy: dashRes.data.merchant.returnPolicy || '',
        });
      }

      if (dashRes.data?.merchant?.id) {
        const prodRes = await api.get(`/products?merchantId=${dashRes.data.merchant.id}&limit=100`);
        setProducts(prodRes.data.products);
      }

      fetchSettlements();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStoreSettings = async (e) => {
    e.preventDefault();
    setSavingStore(true);
    try {
      const { data } = await api.put('/merchants/my/settings', storeForm);
      toast.success('Store settings updated!');
      setStats((prev) => ({ ...prev, merchant: data }));
      const meRes = await api.get('/auth/me');
      updateUser(meRes.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update store settings');
    } finally {
      setSavingStore(false);
    }
  };

  const handleCloseStore = async () => {
    setClosingStore(true);
    try {
      await api.delete('/merchants/my/store');
      toast.success('Merchant store closed. Account reverted to customer.');
      const meRes = await api.get('/auth/me');
      updateUser(meRes.data);
      window.location.href = '/';
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to close store');
      setClosingStore(false);
    }
  };

  useEffect(() => {
    if (isSeller) {
      fetchSellerData();
    } else {
      setLoading(false);
    }
  }, [isSeller]);

  // Onboarding action
  const handleOnboarding = async (e) => {
    e.preventDefault();
    if (!onboardingForm.businessName.trim()) {
      toast.error('Store name is required');
      return;
    }
    setSubmittingOnboarding(true);
    try {
      await api.post('/merchants/register', onboardingForm);
      toast.success('Congratulations! Your merchant store is active.');
      const meRes = await api.get('/auth/me');
      updateUser(meRes.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Onboarding failed');
    } finally {
      setSubmittingOnboarding(false);
    }
  };

  // Product CRUD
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
      toast.error(err.response?.data?.message || 'Failed to save product');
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
    if (!confirm('Are you sure you want to remove this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success('Product removed');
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
      toast.success(`Order logistics updated to ${data.status}`);
      setShowLogisticsModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update delivery details');
    } finally {
      setUpdatingLogistics(false);
    }
  };

  const handleDispatchItem = async (itemId, itemName) => {
    try {
      const { data } = await api.put(`/orders/items/${itemId}/dispatch`, {
        courierName: 'LUXE Courier Fleet Partner',
        note: 'Merchandise handed over at seller dispatch counter',
      });
      toast.success(data.message || `Product "${itemName}" marked as Sent by Courier!`, { icon: '🛵' });
      fetchSellerData();
    } catch (err) {
      toast.error('Failed to dispatch item to courier');
    }
  };

  // Quick 1-Click Status Advancement for Amazon-Style Fast Fulfillment
  const handleQuickStatusAdvance = async (order, nextStatus) => {
    try {
      const { data } = await api.put(`/orders/${order._id}/fulfillment`, {
        status: nextStatus,
        carrier: order.carrier || 'FedEx Express Prime',
        trackingNumber: order.trackingNumber || `TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
        deliveryAgentName: order.deliveryAgentName || 'Marcus Vance',
      });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data : o)));
      toast.success(`Milestone updated: ${nextStatus.replace(/_/g, ' ')}`);
    } catch (err) {
      toast.error('Failed to advance shipment status');
    }
  };

  const handleVerifySellerOtp = async (e) => {
    e.preventDefault();
    if (!sellerOtpInput.trim()) {
      toast.error('Please enter the customer’s 4-digit handover OTP');
      return;
    }
    setVerifyingSellerOtp(true);
    try {
      const orderId = sellerOtpModalOrder._id || sellerOtpModalOrder.id;
      const { data } = await api.post(`/orders/${orderId}/verify-delivery-otp`, {
        otp: sellerOtpInput.trim(),
      });
      if (data.success) {
        setOrders((prev) => prev.map((o) => ((o._id === orderId || o.id === orderId) ? data.order : o)));
        toast.success(`Handover confirmed! Order #${orderId.slice(-8).toUpperCase()} delivered and escrow released.`);
        setSellerOtpModalOrder(null);
        setSellerOtpInput('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid handover OTP. Please verify with buyer.');
    } finally {
      setVerifyingSellerOtp(false);
    }
  };

  const handleResendCustomerOtp = async (order) => {
    setResendingOtp(order._id);
    try {
      const { data } = await api.post(`/orders/${order._id}/resend-delivery-otp`);
      if (data.success) {
        setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
        toast.success(`Fresh 4-digit PIN generated and dispatched to ${order.user?.name || 'customer'}!`, { icon: '📲' });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend customer OTP');
    } finally {
      setResendingOtp(null);
    }
  };

  // Resolve Customer Cancellation Request (Approve or Reject)
  const handleResolveCancellation = async (orderId, action) => {
    const isApprove = action === 'APPROVE';
    const confirmMsg = isApprove
      ? 'Approve cancellation request? This will restore inventory stock and process a full refund to the customer.'
      : 'Decline cancellation request and resume standard fulfillment?';

    if (!confirm(confirmMsg)) return;

    try {
      const { data } = await api.put(`/orders/${orderId}/cancel-resolve`, {
        action,
        resolutionNote: isApprove
          ? 'Cancellation approved by merchant. Restocked & refunded.'
          : 'Package is already dispatched with the courier and cannot be cancelled.',
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      toast.success(data.message || 'Cancellation status updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleMatchBuyBox = async (offer) => {
    if (!offer.buyBoxPrice) return;
    try {
      await api.put(`/merchants/my/offers/${offer.id}`, {
        basePrice: offer.buyBoxPrice,
      });
      setMyOffers((prev) =>
        prev.map((o) =>
          o.id === offer.id
            ? { ...o, basePrice: offer.buyBoxPrice, isBuyBoxWinner: true, priceDifference: 0 }
            : o
        )
      );
      toast.success(`Matched Buy Box price (₹${offer.buyBoxPrice})!`);
    } catch (err) {
      toast.error('Failed to update price');
    }
  };

  const handleToggleOfferActive = async (offer) => {
    try {
      await api.put(`/merchants/my/offers/${offer.id}`, {
        isActive: !offer.isActive,
      });
      setMyOffers((prev) =>
        prev.map((o) => (o.id === offer.id ? { ...o, isActive: !o.isActive } : o))
      );
      toast.success(`Offer ${offer.isActive ? 'paused' : 'activated'}`);
    } catch (err) {
      toast.error('Failed to toggle offer status');
    }
  };

  const handleDeleteOffer = async (offerId) => {
    if (!confirm('Are you sure you want to withdraw this listing offer?')) return;
    try {
      await api.delete(`/merchants/my/offers/${offerId}`);
      setMyOffers((prev) => prev.filter((o) => o.id !== offerId));
      toast.success('Offer removed from catalog');
    } catch (err) {
      toast.error('Failed to delete offer');
    }
  };

  const handleSendInquiryReply = async (inquiryId) => {
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await api.post(`/inquiries/${inquiryId}/reply`, { content: replyText.trim() });
      if (res.data.success) {
        toast.success('Reply dispatched to buyer!');
        setReplyText('');
        setActiveInquiryReplyId(null);
        const updated = await api.get('/inquiries/merchant');
        setInquiries(updated.data || []);
      }
    } catch {
      toast.error('Failed to dispatch reply');
    } finally {
      setSendingReply(false);
    }
  };

  if (loading) return <PageLoader />;

  // Non-seller redirect to dedicated registration portal
  if (!isSeller && !isAdmin) {
    return <Navigate to="/seller/register" replace />;
  }

  // 2. ACTIVE SELLER DASHBOARD
  const merchant = stats?.merchant;
  const pendingCancelCount = orders.filter((o) => o.status === 'CANCEL_REQUESTED').length;

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Merchant Store Header */}
        <div className="card p-6 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-noir-800 border border-gold-500/30 overflow-hidden flex items-center justify-center text-2xl font-bold font-display text-gold-400">
              {merchant?.logo ? (
                <img src={merchant.logo} alt="" className="w-full h-full object-cover" />
              ) : (
                merchant?.businessName?.[0] || 'S'
              )}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-display text-2xl sm:text-3xl text-noir-50">{merchant?.businessName}</h1>
                <span className="text-[10px] font-mono tracking-widest uppercase bg-green-500/10 text-green-400 border border-green-500/30 px-2 py-0.5">
                  {merchant?.status || 'Active Partner'}
                </span>
              </div>
              <p className="text-sm text-noir-400 mt-1 max-w-xl">{merchant?.description || 'LUXE Verified Seller'}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm py-2.5">
              <Plus size={16} /> Add Product
            </button>
          </div>
        </div>

        {/* Cancellation Alert Badge for Seller */}
        {pendingCancelCount > 0 && (
          <div className="card border-orange-500/40 bg-orange-500/10 p-4 mb-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-orange-400 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-orange-400">
                  {pendingCancelCount} Order Cancellation Request{pendingCancelCount > 1 ? 's' : ''} Pending Review
                </p>
                <p className="text-xs text-noir-300">
                  Customers have requested to cancel orders at the earliest. Review and approve or decline below.
                </p>
              </div>
            </div>
            <button
              onClick={() => setTab('orders')}
              className="bg-orange-500 text-noir-950 font-mono text-xs uppercase px-3 py-1.5 font-bold hover:bg-orange-400 transition-colors"
            >
              Review Requests
            </button>
          </div>
        )}

        {/* Financial Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Gross Sales', value: `₹${stats?.grossRevenue?.toFixed(2) || '0.00'}`, Icon: DollarSign, color: 'text-gold-400' },
            { label: 'Net Payout', value: `₹${stats?.netPayout?.toFixed(2) || '0.00'}`, Icon: TrendingUp, color: 'text-green-400' },
            { label: 'Marketplace Fee', value: `${merchant?.commissionRate || 10}%`, Icon: Percent, color: 'text-purple-400' },
            { label: 'Active Products', value: products.length, Icon: Package, color: 'text-blue-400' },
            { label: 'Units Sold', value: stats?.totalSoldUnits || 0, Icon: ShoppingBag, color: 'text-amber-400' },
          ].map(({ label, value, Icon, color }) => (
            <div key={label} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-noir-500">{label}</span>
                <Icon size={14} className={color} />
              </div>
              <p className={`font-display text-2xl ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-noir-800 overflow-x-auto">
          {[
            { id: 'products', label: `My Catalog (${products.length})` },
            { id: 'offers', label: `Marketplace Offers (${myOffers.length})` },
            { id: 'orders', label: `Fulfillment & Orders (${orders.length})` },
            { id: 'returns', label: `Returns & RMA (${returnsList.length})` },
            { id: 'payouts', label: `Payouts & Settlements` },
            { id: 'messages', label: `Buyer Inquiries (${inquiries.length})` },
            { id: 'settings', label: 'Store Settings' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-6 py-3 text-sm font-mono uppercase tracking-wider transition-colors relative whitespace-nowrap ${
                tab === t.id ? 'text-gold-400 border-b-2 border-gold-500' : 'text-noir-500 hover:text-noir-300'
              }`}
            >
              {t.label}
              {t.id === 'orders' && pendingCancelCount > 0 && (
                <span className="ml-2 bg-orange-500 text-noir-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {pendingCancelCount}
                </span>
              )}
              {t.id === 'returns' && returnsList.filter((r) => r.status === 'REQUESTED').length > 0 && (
                <span className="ml-2 bg-amber-500 text-noir-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {returnsList.filter((r) => r.status === 'REQUESTED').length}
                </span>
              )}
              {t.id === 'payouts' && (settlementData.metrics?.availableForPayout || 0) > 0 && (
                <span className="ml-2 bg-emerald-500 text-noir-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  ₹{Number(settlementData.metrics.availableForPayout).toFixed(0)}
                </span>
              )}
              {t.id === 'messages' && inquiries.filter((i) => i.status === 'OPEN').length > 0 && (
                <span className="ml-2 bg-gold-500 text-noir-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {inquiries.filter((i) => i.status === 'OPEN').length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 1. Products Tab */}
        {tab === 'products' && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-noir-800 bg-noir-900/50">
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Product</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Category</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Price</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Stock</th>
                    <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Sold</th>
                    <th className="text-right px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-noir-800/40">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-noir-500 font-mono">
                        No products added yet. Click "+ Add Product" to publish your first item.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p._id} className="hover:bg-noir-800/20 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'}
                              alt=""
                              className="w-12 h-12 object-cover bg-noir-800"
                            />
                            <div>
                              <p className="font-medium text-noir-200">{p.name}</p>
                              <p className="text-xs text-noir-500 font-mono">{p.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-noir-400">{p.category}</td>
                        <td className="px-5 py-4 font-mono text-gold-400">₹{p.price}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`font-mono text-xs px-2 py-0.5 border ${
                              p.stock > 10
                                ? 'bg-green-500/10 text-green-400 border-green-500/20'
                                : p.stock > 0
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}
                          >
                            {p.stock} units
                          </span>
                        </td>
                        <td className="px-5 py-4 font-mono text-noir-400">{p.sold || 0}</td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setAplusProduct(p)}
                              className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono uppercase bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 border border-gold-500/30 rounded transition-colors"
                              title="A+ Visual Page Studio"
                            >
                              <Sparkles size={12} /> A+ Studio
                            </button>
                            <button
                              onClick={() => openEdit(p)}
                              className="p-1.5 text-noir-400 hover:text-gold-400 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p._id)}
                              className="p-1.5 text-noir-400 hover:text-red-400 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={15} />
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
        )}

        {/* 2. Marketplace Offers & Buy Box Tab */}
        {tab === 'offers' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-serif text-noir-100 font-bold">
                  Marketplace Competitive Offers ({myOffers.length})
                </h2>
                <p className="text-xs font-mono text-noir-400 mt-0.5">
                  Manage your pricing, stock, and Buy Box competition across existing catalog SKUs.
                </p>
              </div>
              <button
                onClick={() => setShowListOfferModal(true)}
                className="btn-primary flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-bold py-2.5 px-4"
              >
                <Plus size={14} /> List Offer on Existing Product
              </button>
            </div>

            {myOffers.length === 0 ? (
              <div className="card p-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-gold-500/10 border border-gold-500/30 flex items-center justify-center mx-auto text-gold-400">
                  <Award size={24} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-noir-200">No Marketplace Offers Listed Yet</h3>
                  <p className="text-xs font-mono text-noir-400 mt-1 max-w-md mx-auto">
                    Instead of creating duplicate product pages, you can list your price and inventory against any existing catalog item to compete for the Buy Box.
                  </p>
                </div>
                <button
                  onClick={() => setShowListOfferModal(true)}
                  className="btn-primary text-xs font-mono uppercase tracking-wider font-bold py-2 px-6"
                >
                  List My First Offer →
                </button>
              </div>
            ) : (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-noir-800 bg-noir-900/50">
                        <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Product & Variant</th>
                        <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">My Price</th>
                        <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Buy Box Status</th>
                        <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Stock</th>
                        <th className="text-left px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Fulfillment</th>
                        <th className="text-center px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Status</th>
                        <th className="text-right px-5 py-3.5 text-xs font-mono uppercase tracking-widest text-noir-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-noir-800/80">
                      {myOffers.map((offer) => (
                        <tr key={offer.id} className="hover:bg-noir-900/40 transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={offer.productImage}
                                alt=""
                                className="w-12 h-12 object-cover rounded bg-noir-800 border border-noir-700"
                                onError={(e) => {
                                  e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100';
                                }}
                              />
                              <div>
                                <p className="font-medium text-noir-100 line-clamp-1">{offer.productName}</p>
                                <p className="text-[11px] font-mono text-noir-400">
                                  {offer.variantTitle !== 'Standard' && <span>Edition: {offer.variantTitle} • </span>}
                                  <span>SKU: {offer.sku || 'N/A'}</span>
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 font-mono font-bold text-noir-100 text-sm">
                            ₹{offer.basePrice.toFixed(2)}
                          </td>

                          <td className="px-5 py-4">
                            {offer.isBuyBoxWinner ? (
                              <div className="flex items-center gap-1.5 text-gold-400 bg-gold-400/10 border border-gold-400/30 px-2.5 py-1 rounded text-xs font-mono font-bold w-fit">
                                <Award size={13} /> Winning Buy Box
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <div className="text-xs font-mono">
                                  <span className="text-amber-400 font-semibold block">
                                    +₹{offer.priceDifference.toFixed(2)} Above
                                  </span>
                                  <span className="text-[10px] text-noir-500">
                                    Winner: {offer.buyBoxPrice ? `₹${offer.buyBoxPrice.toFixed(2)}` : '-'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleMatchBuyBox(offer)}
                                  className="px-2 py-1 bg-gold-500 hover:bg-gold-400 text-noir-950 text-[10px] font-mono uppercase font-bold transition-colors"
                                  title="Match winning Buy Box price"
                                >
                                  Match
                                </button>
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4 font-mono text-xs text-noir-300">
                            {offer.stock > 0 ? (
                              <span className="text-emerald-400 font-semibold">{offer.stock} in stock</span>
                            ) : (
                              <span className="text-red-400 font-bold">Out of stock</span>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            {offer.fulfillmentType === 'WAREHOUSE' ? (
                              <span className="text-gold-400 font-mono text-xs flex items-center gap-1 font-semibold">
                                <Zap size={13} /> Luxe Express
                              </span>
                            ) : (
                              <span className="text-noir-400 font-mono text-xs flex items-center gap-1">
                                <Package size={13} /> Merchant Direct
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleOfferActive(offer)}
                              className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase font-bold border transition-colors ${
                                offer.isActive
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                  : 'bg-noir-800 text-noir-500 border-noir-700 hover:text-noir-300'
                              }`}
                            >
                              {offer.isActive ? 'Active' : 'Paused'}
                            </button>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteOffer(offer.id)}
                              className="p-1.5 text-noir-400 hover:text-red-400 hover:bg-noir-800 rounded transition-colors"
                              title="Withdraw offer"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Customer Orders & Delivery Logistics Tab */}
        {tab === 'orders' && (
          <div className="space-y-5">
            {orders.length === 0 ? (
              <div className="card p-12 text-center text-noir-500 font-mono">
                No customer orders received yet.
              </div>
            ) : (
              orders.map((o) => {
                const isCancelReq = o.status === 'CANCEL_REQUESTED';
                const isCancelled = o.status === 'CANCELLED';

                return (
                  <div key={o._id} className={`card p-5 ${isCancelReq ? 'border-orange-500/40 bg-orange-500/[0.02]' : ''}`}>
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-noir-800 pb-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-noir-500 font-mono">ORDER #{o._id.slice(-8).toUpperCase()}</p>
                          <span className="text-[10px] font-mono text-noir-500">•</span>
                          <span className="text-xs text-noir-400">
                            {new Date(o.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-noir-200 mt-0.5">
                          Buyer: {o.user?.name} ({o.user?.email})
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div>
                          <p className="text-[10px] font-mono text-noir-500 uppercase">Payout Total</p>
                          <p className="text-base font-display text-gold-400 font-bold">₹{o.total?.toFixed(2)}</p>
                        </div>

                        <span className={`text-xs font-mono uppercase tracking-widest px-3 py-1 border ${
                          isCancelled
                            ? 'bg-red-500/10 text-red-400 border-red-500/30'
                            : isCancelReq
                            ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 font-bold'
                            : o.status === 'DELIVERED'
                            ? 'bg-green-500/10 text-green-400 border-green-500/30'
                            : 'bg-gold-500/10 text-gold-400 border-gold-500/30'
                        }`}>
                          {o.status}
                        </span>

                        {/* 1-Click Fast Logistics Advancement */}
                        {!isCancelled && !isCancelReq && (
                          <>
                            {(o.status === 'CONFIRMED' || o.status === 'PROCESSING' || o.status === 'PENDING') && (
                              <button
                                type="button"
                                onClick={() => handleQuickStatusAdvance(o, 'PICKED_UP')}
                                className="bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 text-xs font-mono uppercase px-2.5 py-1.5 transition-colors font-bold flex items-center gap-1.5 rounded-sm"
                                title="Advance to Picked Up"
                              >
                                <Package size={13} /> Mark Picked Up
                              </button>
                            )}
                            {o.status === 'PICKED_UP' && (
                              <button
                                type="button"
                                onClick={() => handleQuickStatusAdvance(o, 'SHIPPED')}
                                className="bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/40 text-xs font-mono uppercase px-2.5 py-1.5 transition-colors font-bold flex items-center gap-1.5 rounded-sm"
                                title="Dispatch with Courier"
                              >
                                <Truck size={13} /> Dispatch Package
                              </button>
                            )}
                            {o.status === 'SHIPPED' && (
                              <button
                                type="button"
                                onClick={() => handleQuickStatusAdvance(o, 'OUT_FOR_DELIVERY')}
                                className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-mono uppercase px-2.5 py-1.5 transition-colors font-bold flex items-center gap-1.5 rounded-sm"
                                title="Hand to Local Courier Agent"
                              >
                                <Truck size={13} /> Out for Delivery
                              </button>
                            )}
                            {o.status === 'OUT_FOR_DELIVERY' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSellerOtpModalOrder(o);
                                    setSellerOtpInput('');
                                  }}
                                  className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-mono uppercase px-2.5 py-1.5 transition-colors font-bold flex items-center gap-1.5 rounded-sm"
                                  title="Enter Customer Handover OTP & Confirm Delivery"
                                >
                                  <KeyRound size={13} /> Enter OTP & Deliver
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleResendCustomerOtp(o)}
                                  disabled={resendingOtp === o._id}
                                  className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-mono uppercase px-2.5 py-1.5 transition-colors font-bold flex items-center gap-1.5 rounded-sm disabled:opacity-50"
                                  title="Regenerate and resend a fresh 4-digit PIN to customer's account"
                                >
                                  <Shuffle size={13} /> {resendingOtp === o._id ? 'Resending...' : 'Resend Customer PIN'}
                                </button>
                              </>
                            )}
                          </>
                        )}

                        <button
                          onClick={() => downloadArchivalInvoice(o)}
                          className="bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 border border-gold-500/30 text-xs font-mono uppercase px-2.5 py-1.5 transition-colors font-bold flex items-center gap-1.5 rounded-sm"
                          title="Download Archival Invoice"
                        >
                          <Download size={13} /> Archival
                        </button>

                        <button
                          onClick={() => setInvoiceOrder(o)}
                          className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                          title="View / Print Tax Invoice"
                        >
                          <FileText size={13} /> Invoice
                        </button>

                        <button
                          onClick={() => openLogisticsModal(o)}
                          className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                        >
                          <Truck size={13} /> Edit Logistics
                        </button>
                      </div>
                    </div>

                    {/* Cancellation Request Resolution Box */}
                    {isCancelReq && (
                      <div className="bg-orange-500/10 border border-orange-500/30 p-3.5 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle size={16} className="text-orange-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                              Customer Cancellation Request
                            </p>
                            <p className="text-xs text-noir-200 mt-0.5">
                              Reason given: <span className="italic">"{o.cancellationReason || 'No reason provided'}"</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleResolveCancellation(o._id, 'APPROVE')}
                            className="bg-red-500 hover:bg-red-600 text-white text-xs font-mono uppercase px-3 py-1.5 transition-colors font-medium"
                          >
                            Approve & Refund
                          </button>
                          <button
                            onClick={() => handleResolveCancellation(o._id, 'REJECT')}
                            className="btn-secondary text-xs py-1.5 px-3 font-mono uppercase"
                          >
                            Decline & Ship
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Logistics and Delivery Partner Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-noir-900/60 border border-noir-800 text-xs font-mono mb-4">
                      <div>
                        <span className="text-noir-500 uppercase block text-[10px]">Courier Partner</span>
                        <span className="text-noir-200 font-semibold">{o.carrier || 'LUXE Express Prime'}</span>
                      </div>
                      <div>
                        <span className="text-noir-500 uppercase block text-[10px]">Tracking Number</span>
                        <span className="text-gold-400 font-semibold">{o.trackingNumber || 'Not assigned yet'}</span>
                      </div>
                      <div>
                        <span className="text-noir-500 uppercase block text-[10px]">Delivery Agent Contact</span>
                        <span className="text-noir-200">
                          {o.deliveryAgentName || 'Agent'} ({o.deliveryAgentPhone || 'No phone recorded'})
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row justify-between gap-6">
                      {/* Line Items */}
                      <div className="flex-1 space-y-3">
                        <p className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-2 font-bold">
                          My Store Products in This Parcel ({o.items?.length || 0})
                        </p>
                        {o.items?.map((item, idx) => (
                          <div key={idx} className="p-3 bg-noir-950/70 border border-noir-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <img src={item.image} alt="" className="w-12 h-12 object-cover bg-noir-800 rounded border border-noir-800" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-noir-200 truncate">{item.name}</p>
                                <p className="text-xs text-noir-500 font-mono">
                                  Qty: {item.quantity} × ₹{item.price}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono">
                                  {item.sentByCourierAt ? (
                                    <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold flex items-center gap-1">
                                      <CheckCircle2 size={11} /> Sent by Courier: {new Date(item.sentByCourierAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(item.sentByCourierAt).toLocaleDateString()})
                                    </span>
                                  ) : (
                                    <span className="text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-bold flex items-center gap-1">
                                      <Clock size={11} /> Ready at Seller Facility (Pending Dispatch)
                                    </span>
                                  )}
                                  <span className="text-noir-400">
                                    Fleet Courier: <strong className="text-gold-400">{item.courierPartnerName || o.deliveryAgentName || 'LUXE Express Fleet'}</strong>
                                  </span>
                                </div>
                              </div>
                            </div>

                            {!item.sentByCourierAt && o.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => handleDispatchItem(item.id || item._id, item.name)}
                                className="self-end sm:self-center px-3 py-1.5 bg-gold-500 hover:bg-gold-400 text-noir-950 text-xs font-mono font-bold uppercase rounded transition-colors flex items-center gap-1 shadow-sm"
                                title="Confirm merchandise handover to courier partner"
                              >
                                <Truck size={13} />
                                <span>Send by Courier</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Shipping Destination */}
                      <div className="md:w-64 border-t md:border-t-0 md:border-l border-noir-800 pt-4 md:pt-0 md:pl-6">
                        <p className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-2 flex items-center gap-1.5">
                          <Truck size={13} /> Deliver To
                        </p>
                        <p className="text-xs text-noir-300 leading-relaxed">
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

        {/* Returns & RMA Management Tab */}
        {tab === 'returns' && (
          <div className="space-y-6">
            {/* Returns Header & Filter Chips */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg uppercase tracking-wider text-noir-100 font-bold">
                  Returns & Reverse Logistics (RMA)
                </h3>
                <p className="text-xs font-mono text-noir-400 mt-0.5">
                  Inspect customer return requests, view proof photos, and issue instant wallet refunds.
                </p>
              </div>

              {/* Status Filter Chips */}
              <div className="flex gap-1.5 bg-noir-900 border border-noir-800 p-1 rounded text-xs font-mono">
                {['ALL', 'REQUESTED', 'COMPLETED', 'REJECTED'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setReturnFilter(filter)}
                    className={`px-3 py-1 rounded transition-colors ${
                      returnFilter === filter
                        ? 'bg-gold-500 text-noir-950 font-bold'
                        : 'text-noir-400 hover:text-noir-200'
                    }`}
                  >
                    {filter === 'REQUESTED' ? 'PENDING' : filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Returns List */}
            {returnsList.filter(
              (r) => returnFilter === 'ALL' || r.status === returnFilter
            ).length === 0 ? (
              <div className="card p-12 text-center text-noir-400 font-mono text-xs">
                No return requests matching "{returnFilter}". Returns initiated by buyers on delivered orders will appear here.
              </div>
            ) : (
              returnsList
                .filter((r) => returnFilter === 'ALL' || r.status === returnFilter)
                .map((ret) => (
                  <div
                    key={ret.id}
                    className="card p-6 border-noir-800 hover:border-noir-700 transition-colors space-y-5"
                  >
                    {/* Top Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-noir-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-gold-400">
                            {ret.returnNumber}
                          </span>
                          <span className="text-xs font-mono text-noir-500">&bull;</span>
                          <span className="text-xs font-mono text-noir-300">
                            Order #{ret.order?.orderNumber || 'N/A'}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                              ret.status === 'COMPLETED'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : ret.status === 'REJECTED'
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            {ret.status}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-noir-500 mt-1">
                          Requested by {ret.order?.user?.name || 'Customer'} ({ret.order?.user?.email}) &bull;{' '}
                          {new Date(ret.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] font-mono text-noir-500 uppercase block">
                          Refund Total:
                        </span>
                        <span className="text-base font-mono font-bold text-emerald-400">
                          ₹{ret.refundAmount?.toFixed(2)}
                        </span>
                        <span className="text-[10px] font-mono text-noir-400 block mt-0.5">
                          Method: {ret.returnType === 'REFUND_WALLET' ? 'LUXE Store Credit' : ret.returnType}
                        </span>
                      </div>
                    </div>

                    {/* Middle Details: Items, Reason & Photos */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Items */}
                      <div className="space-y-2">
                        <p className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">
                          Returned Item(s)
                        </p>
                        {(Array.isArray(ret.items) ? ret.items : []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3 bg-noir-950/40 p-2 rounded border border-noir-800/80">
                            <img
                              src={item.image}
                              alt=""
                              className="w-12 h-12 object-cover rounded bg-noir-900 border border-noir-800"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-noir-200 font-semibold truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] font-mono text-noir-400 mt-0.5">
                                Qty: {item.quantity} &times; ₹{item.price?.toFixed(2)}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-bold text-gold-400">
                              ₹{((item.price || 0) * (item.quantity || 1)).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Reason & Photos */}
                      <div className="space-y-3">
                        <p className="text-xs font-mono uppercase tracking-widest text-noir-500">
                          Customer Claim & Photos
                        </p>
                        <div className="bg-noir-950/60 p-3 rounded border border-noir-800 text-xs">
                          <p className="font-bold text-noir-200 mb-1 flex items-center gap-1.5">
                            <AlertCircle size={14} className="text-amber-400" />
                            Reason: {ret.reason}
                          </p>
                          {ret.details && (
                            <p className="text-noir-400 mt-1 italic font-sans">
                              "{ret.details}"
                            </p>
                          )}
                        </div>

                        {ret.photos && ret.photos.length > 0 && (
                          <div>
                            <p className="text-[10px] font-mono uppercase tracking-wider text-noir-500 mb-1.5">
                              Attached Photos ({ret.photos.length}):
                            </p>
                            <div className="flex gap-2 flex-wrap">
                              {ret.photos.map((p, i) => (
                                <a
                                  key={i}
                                  href={p}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-14 h-14 border border-noir-700 rounded overflow-hidden hover:border-gold-500 transition-colors block"
                                >
                                  <img src={p} alt="Proof" className="w-full h-full object-cover" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {ret.videos && ret.videos.length > 0 && (
                          <div>
                            <p className="text-[10px] font-mono uppercase tracking-wider text-noir-500 mb-1.5">
                              Attached Phone Video Proof ({ret.videos.length}):
                            </p>
                            <div className="flex gap-3 flex-wrap">
                              {ret.videos.map((v, i) => (
                                <div key={i} className="border border-noir-700 rounded overflow-hidden bg-black w-48">
                                  <video src={v} controls className="w-full h-28 object-cover" />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {ret.resolutionNote && (
                          <div className="bg-noir-900 p-2.5 rounded border border-noir-800 text-xs font-mono text-noir-400">
                            <span className="text-[10px] uppercase font-bold text-noir-500 block">
                              Resolution Note:
                            </span>
                            {ret.resolutionNote}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-noir-800 flex-wrap gap-3">
                      <div className="text-xs font-mono text-noir-500">
                        Prepaid Tracking: <span className="text-noir-300">{ret.returnTracking}</span>
                      </div>

                      {ret.status === 'REQUESTED' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setResolveModal({
                                isOpen: true,
                                returnItem: ret,
                                action: 'REJECT',
                                note: '',
                              })
                            }
                            className="border border-red-500/40 hover:bg-red-500/10 text-red-400 text-xs font-mono uppercase px-3 py-1.5 rounded transition-colors"
                          >
                            Decline Return
                          </button>
                          <button
                            onClick={() =>
                              setResolveModal({
                                isOpen: true,
                                returnItem: ret,
                                action: 'APPROVE',
                                note: 'Inspected and approved. Full store credit refund credited to customer wallet.',
                              })
                            }
                            className="btn-primary text-xs py-1.5 px-4 font-mono font-bold flex items-center gap-1.5"
                          >
                            <CheckCircle2 size={14} /> Approve & Refund (₹{ret.refundAmount?.toFixed(2)})
                          </button>
                        </div>
                      ) : ret.status === 'COMPLETED' ? (
                        <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1.5">
                          <CheckCircle2 size={14} /> Refunded to Customer LUXE Wallet
                        </span>
                      ) : (
                        <span className="text-xs font-mono text-red-400 font-bold flex items-center gap-1.5">
                          <X size={14} /> Return Declined
                        </span>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {/* Payouts & Commission Settlements Tab */}
        {tab === 'payouts' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Header & Quick Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-noir-800">
              <div>
                <h2 className="text-xl font-serif text-white flex items-center gap-2">
                  <Banknote className="text-gold-400" size={20} />
                  Commission Settlements & Payout Ledger
                </h2>
                <p className="text-xs text-noir-400 mt-1 font-light">
                  Automated accounting of customer gross merchandise value, LUXE platform commissions, payment gateway splits, and direct wire disbursements.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={fetchSettlements}
                  disabled={loadingSettlements}
                  className="px-3 py-2 border border-noir-700 hover:border-noir-600 bg-noir-900 text-noir-300 hover:text-white text-xs font-mono uppercase rounded flex items-center gap-1.5 transition-colors"
                  title="Refresh financial data"
                >
                  <RefreshCw size={13} className={loadingSettlements ? 'animate-spin' : ''} /> Refresh
                </button>
                <button
                  onClick={() => setShowPayoutModal(true)}
                  disabled={(settlementData.metrics?.availableForPayout || 0) <= 0}
                  className="px-4 py-2 bg-gold-500 hover:bg-gold-400 text-noir-950 font-mono text-xs font-bold uppercase tracking-wider rounded flex items-center gap-2 transition-all shadow-md shadow-gold-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <DollarSign size={14} /> Request Wire Payout
                </button>
              </div>
            </div>

            {/* Financial Overview Metrics Cards (5 Grid) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Available for Payout (Featured Card) */}
              <div className="card p-5 border-gold-500/50 bg-gradient-to-b from-gold-500/10 to-noir-900/60 relative overflow-hidden ring-1 ring-gold-500/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-gold-400 font-bold">
                    Available for Payout
                  </span>
                  <Wallet size={16} className="text-gold-400" />
                </div>
                <p className="font-display text-3xl font-bold text-white mb-1">
                  ₹{Number(settlementData.metrics?.availableForPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
                  <CheckCheck size={12} />
                  <span>Instant Disbursable</span>
                </div>
              </div>

              {/* Lifetime Settled */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-noir-400">
                    Settled Earnings
                  </span>
                  <ShieldCheck size={16} className="text-emerald-400" />
                </div>
                <p className="font-display text-2xl font-semibold text-emerald-400 mb-1">
                  ₹{Number(settlementData.metrics?.lifetimeSettled || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-noir-500 font-mono">Delivered & verified orders</p>
              </div>

              {/* In Escrow */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-noir-400">
                    In Escrow
                  </span>
                  <Clock size={16} className="text-amber-400" />
                </div>
                <p className="font-display text-2xl font-semibold text-amber-400 mb-1">
                  ₹{Number(settlementData.metrics?.inEscrowBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-noir-500 font-mono">Pending courier delivery / OTP</p>
              </div>

              {/* Platform Commission */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-noir-400">
                    LUXE Commission
                  </span>
                  <Percent size={16} className="text-purple-400" />
                </div>
                <p className="font-display text-2xl font-semibold text-noir-200 mb-1">
                  -₹{Number(settlementData.metrics?.totalCommissionFees || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-purple-400 font-mono">
                  Contract fee: {settlementData.metrics?.commissionRate || 10}%
                </p>
              </div>

              {/* Disbursed Lifetime */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-noir-400">
                    Total Disbursed
                  </span>
                  <ArrowUpRight size={16} className="text-blue-400" />
                </div>
                <p className="font-display text-2xl font-semibold text-noir-200 mb-1">
                  ₹{Number(settlementData.metrics?.totalDisbursed || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-noir-500 font-mono">
                  {settlementData.payoutHistory?.length || 0} wire transfers
                </p>
              </div>
            </div>

            {/* Section 1: Order-by-Order Settlement Ledger */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-mono uppercase tracking-widest text-noir-200 font-bold">
                    Order Financial Ledger ({settlementData.ledger?.length || 0})
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-noir-800 text-gold-400 border border-noir-700">
                    Transparent Splits
                  </span>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                    placeholder="Search by order # or product..."
                    className="bg-noir-900 border border-noir-800 text-noir-200 px-3 py-1.5 text-xs font-mono rounded focus:outline-none focus:border-gold-500 w-56"
                  />
                  <div className="flex bg-noir-900 p-1 border border-noir-800 rounded text-xs font-mono">
                    {['ALL', 'SETTLED', 'IN_ESCROW', 'REVERSED'].map((filterKey) => (
                      <button
                        key={filterKey}
                        onClick={() => setLedgerFilter(filterKey)}
                        className={`px-2.5 py-1 rounded transition-colors ${
                          ledgerFilter === filterKey
                            ? 'bg-gold-500 text-noir-950 font-bold'
                            : 'text-noir-400 hover:text-white'
                        }`}
                      >
                        {filterKey === 'ALL' ? 'All' : filterKey === 'IN_ESCROW' ? 'Escrow' : filterKey}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ledger Table */}
              <div className="card overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-noir-900/90 text-noir-400 font-mono uppercase tracking-wider border-b border-noir-800">
                    <tr>
                      <th className="px-4 py-3">Order Details</th>
                      <th className="px-4 py-3">Item & Qty</th>
                      <th className="px-4 py-3 text-right">Customer Gross</th>
                      <th className="px-4 py-3 text-right">LUXE Fee ({settlementData.metrics?.commissionRate}%)</th>
                      <th className="px-4 py-3 text-right">Gateway (2%)</th>
                      <th className="px-4 py-3 text-right">Net Proceeds</th>
                      <th className="px-4 py-3 text-center">Settlement Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-noir-800/60 font-mono">
                    {(settlementData.ledger || [])
                      .filter((row) => {
                        if (ledgerFilter !== 'ALL' && row.settlementStatus !== ledgerFilter) return false;
                        if (ledgerSearch.trim()) {
                          const q = ledgerSearch.toLowerCase();
                          return row.orderNumber.toLowerCase().includes(q) || row.productName.toLowerCase().includes(q);
                        }
                        return true;
                      })
                      .map((row) => (
                        <tr key={row.id} className="hover:bg-noir-900/40 transition-colors">
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="font-bold text-noir-100">{row.orderNumber}</span>
                            <span className="block text-[10px] text-noir-500 font-sans mt-0.5">
                              {new Date(row.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5 max-w-xs">
                              <img
                                src={row.productImage}
                                alt={row.productName}
                                className="w-8 h-8 rounded object-cover bg-noir-800 shrink-0"
                                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'; }}
                              />
                              <div className="min-w-0">
                                <p className="text-noir-200 font-sans text-xs truncate font-medium">
                                  {row.productName}
                                </p>
                                <p className="text-[10px] text-noir-500">Qty: {row.quantity} × ₹{row.unitPrice.toFixed(2)}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-medium text-noir-200">
                            ₹{row.grossAmount.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-purple-400">
                            -₹{row.commissionFee.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-noir-400">
                            -₹{row.processingFee.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-gold-400 text-sm">
                            ₹{row.netProceeds.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            {row.settlementStatus === 'SETTLED' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                                <Check size={11} /> Settled
                              </span>
                            ) : row.settlementStatus === 'IN_ESCROW' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                                <Clock size={11} /> In Escrow
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                                <X size={11} /> Reversed
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    {(settlementData.ledger || []).length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-noir-500 font-mono text-xs">
                          No order settlements found yet. Sales will appear here immediately upon checkout.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Wire Transfers & Payouts History */}
            <div className="space-y-4 pt-4 border-t border-noir-800">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-mono uppercase tracking-widest text-noir-200 font-bold flex items-center gap-2">
                    <Building2 size={16} className="text-gold-400" />
                    Wire Transfer & Disbursement History
                  </h3>
                  <p className="text-xs text-noir-400 font-light mt-0.5">
                    Official records of all disbursements executed to your commercial bank accounts.
                  </p>
                </div>
              </div>

              <div className="card overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-noir-900/90 text-noir-400 font-mono uppercase tracking-wider border-b border-noir-800">
                    <tr>
                      <th className="px-4 py-3">Disbursement Ref</th>
                      <th className="px-4 py-3">Date Dispatched</th>
                      <th className="px-4 py-3">Destination Bank & Account</th>
                      <th className="px-4 py-3">Transfer Channel</th>
                      <th className="px-4 py-3 text-right">Disbursed Amount</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-right">Wire Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-noir-800/60 font-mono">
                    {(settlementData.payoutHistory || []).map((payout) => (
                      <tr key={payout.id} className="hover:bg-noir-900/40 transition-colors">
                        <td className="px-4 py-3.5 font-bold text-white whitespace-nowrap">
                          {payout.id}
                        </td>
                        <td className="px-4 py-3.5 text-noir-300 font-sans whitespace-nowrap">
                          {new Date(payout.processedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="text-noir-100 font-medium font-sans">{payout.bankName}</p>
                          <p className="text-[10px] text-noir-500 font-mono">
                            Acct •••• {payout.accountMask} (ABA: {payout.routingNumber || '021000021'})
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="text-xs font-mono text-noir-300 bg-noir-800 px-2 py-0.5 rounded border border-noir-700">
                            {payout.transferMethod || 'Fedwire Instant'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-gold-400 text-sm whitespace-nowrap">
                          ₹{Number(payout.amount).toFixed(2)}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                            <CheckCheck size={12} /> Settled
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => toast.success(`Wire transfer confirmation ${payout.id} verified and ready`, { icon: '📄' })}
                            className="text-xs font-mono text-gold-400 hover:text-gold-300 hover:underline flex items-center gap-1 ml-auto"
                          >
                            <FileText size={12} /> Wire Slip
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(settlementData.payoutHistory || []).length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-noir-500 font-mono text-xs">
                          No wire payouts requested yet. Click &quot;Request Wire Payout&quot; to transfer available funds.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Buyer Messages / Inquiries Tab */}
        {tab === 'messages' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="card p-12 text-center text-noir-400 font-mono text-xs">
                No customer inquiries received yet. Questions sent from product pages appear here.
              </div>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="card p-5 space-y-4 border-noir-800 hover:border-noir-700 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-sans font-bold text-sm text-noir-100">
                        {inq.user?.name || 'Customer'}
                      </span>
                      <span className="text-xs font-mono text-noir-500">({inq.user?.email})</span>
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                          inq.status === 'OPEN'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {inq.status === 'OPEN' ? 'Action Required' : 'Replied'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-noir-500">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono uppercase font-bold text-gold-400 mb-1">
                      Subject: {inq.subject}
                    </h4>
                    {inq.product && (
                      <p className="text-[11px] font-sans text-noir-400 mb-1">
                        Regarding item: <strong className="text-noir-200">{inq.product.name}</strong>
                      </p>
                    )}
                  </div>

                  {/* Message Thread */}
                  <div className="space-y-2.5 bg-noir-950/70 p-4 rounded border border-noir-800/80 max-h-60 overflow-y-auto">
                    {inq.messages?.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-2.5 rounded text-xs ${
                          msg.senderRole === 'SELLER'
                            ? 'bg-gold-500/10 border border-gold-500/20 ml-8 text-gold-100'
                            : 'bg-noir-900 border border-noir-800 mr-8 text-noir-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-noir-400 mb-1">
                          <span className="font-bold">
                            {msg.senderRole === 'SELLER' ? 'You (Store)' : msg.senderName}
                          </span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="font-sans leading-relaxed">{msg.content}</p>
                      </div>
                    ))}
                  </div>

                  {/* Inline Reply Composer */}
                  {activeInquiryReplyId === inq.id ? (
                    <div className="p-3 bg-noir-900 border border-gold-500/40 rounded space-y-2">
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type your official merchant response to the client..."
                        className="w-full bg-noir-950 border border-noir-700 p-2.5 text-xs text-noir-100 placeholder-noir-500 focus:border-gold-500 focus:outline-none rounded"
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveInquiryReplyId(null);
                            setReplyText('');
                          }}
                          className="px-3 py-1.5 text-xs font-mono text-noir-400 hover:text-noir-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={sendingReply}
                          onClick={() => handleSendInquiryReply(inq.id)}
                          className="btn-gold px-4 py-1.5 text-xs font-mono font-bold uppercase flex items-center gap-1.5"
                        >
                          <Send size={12} />
                          {sendingReply ? 'Dispatching...' : 'Send Reply'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInquiryReplyId(inq.id);
                          setReplyText('');
                        }}
                        className="btn-secondary px-3.5 py-1.5 text-xs font-mono flex items-center gap-1.5"
                      >
                        <Send size={12} /> Reply to Customer
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* 3. Store Settings Tab */}
        {tab === 'settings' && (
          <div className="space-y-8">
            <form onSubmit={handleSaveStoreSettings} className="card p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-noir-800">
                <div>
                  <h2 className="text-lg font-display text-noir-50">Merchant Storefront Settings</h2>
                  <p className="text-xs text-noir-400 font-mono mt-0.5">
                    Update public branding, customer support channels, and dispatch terms.
                  </p>
                </div>
                <div className="w-9 h-9 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full flex items-center justify-center">
                  <Store size={18} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Store / Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={storeForm.businessName}
                    onChange={(e) => setStoreForm({ ...storeForm, businessName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Store URL Slug
                  </label>
                  <input
                    type="text"
                    disabled
                    value={merchant?.slug || ''}
                    className="input-field opacity-60 cursor-not-allowed font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                  Brand Description
                </label>
                <textarea
                  rows={3}
                  value={storeForm.description}
                  onChange={(e) => setStoreForm({ ...storeForm, description: e.target.value })}
                  className="input-field"
                  placeholder="Share your brand story, craftsmanship, and materials..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Store Logo URL
                  </label>
                  <input
                    type="url"
                    value={storeForm.logo}
                    onChange={(e) => setStoreForm({ ...storeForm, logo: e.target.value })}
                    className="input-field"
                    placeholder="https://images.unsplash.com/..."
                  />
                  {storeForm.logo && (
                    <div className="mt-2 flex items-center gap-2">
                      <img src={storeForm.logo} alt="Logo" className="w-8 h-8 rounded border border-noir-700 object-cover" />
                      <span className="text-[10px] text-noir-500 font-mono">Logo preview</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Store Banner / Hero URL
                  </label>
                  <input
                    type="url"
                    value={storeForm.banner}
                    onChange={(e) => setStoreForm({ ...storeForm, banner: e.target.value })}
                    className="input-field"
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Support Phone Number
                  </label>
                  <input
                    type="tel"
                    value={storeForm.phone}
                    onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
                    className="input-field"
                    placeholder="+1 (800) 234-5678"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Customer Support Email
                  </label>
                  <input
                    type="email"
                    value={storeForm.supportEmail}
                    onChange={(e) => setStoreForm({ ...storeForm, supportEmail: e.target.value })}
                    className="input-field"
                    placeholder="support@yourbrand.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                  Return & Warranty Policy
                </label>
                <textarea
                  rows={3}
                  value={storeForm.returnPolicy}
                  onChange={(e) => setStoreForm({ ...storeForm, returnPolicy: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 30-day complimentary returns on unworn items. 2-year warranty included."
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-noir-800">
                <div className="text-xs text-noir-500 font-mono">
                  Platform Commission: <span className="text-gold-400 font-bold">{merchant?.commissionRate || 10}%</span>
                </div>
                <button
                  type="submit"
                  disabled={savingStore}
                  className="btn-primary text-xs font-mono uppercase tracking-wider px-6 py-2.5 font-bold"
                >
                  {savingStore ? 'Saving Changes...' : 'Save Store Settings'}
                </button>
              </div>
            </form>

            {/* Danger Zone: Close Store */}
            <div className="card p-6 sm:p-8 border-red-500/30 bg-red-500/[0.02] space-y-4">
              <div className="flex items-center gap-2 pb-3 border-red-500/20 text-red-400 border-b">
                <AlertTriangle size={18} />
                <h3 className="text-sm font-mono uppercase tracking-widest font-bold">
                  Danger Zone: Close Merchant Store
                </h3>
              </div>
              <p className="text-xs text-noir-400 leading-relaxed font-body">
                Closing your store unpublishes your active catalog and cancels pending fulfillment requests. Your user account will be downgraded back to a standard customer.
              </p>
              <button
                type="button"
                onClick={() => setShowCloseStoreModal(true)}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/40 text-xs font-mono uppercase tracking-wider font-bold transition-colors"
              >
                Close Merchant Store
              </button>
            </div>
          </div>
        )}

        {/* Dynamic A+ Content Studio Modal */}
        

        {/* MODAL: CLOSE STORE CONFIRMATION */}
        {showCloseStoreModal && (
          <div className="fixed inset-0 z-50 bg-noir-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="card max-w-md w-full p-6 sm:p-8 border-red-500/50 shadow-2xl animate-fade-in space-y-4">
              <div className="flex items-center gap-2 text-red-400 font-display text-xl font-bold">
                <AlertTriangle size={22} />
                <h3>Close Merchant Store</h3>
              </div>
              <p className="text-xs text-noir-400 leading-relaxed font-body">
                Are you sure you want to close <strong className="text-noir-200">{merchant?.businessName}</strong>? All your products will be permanently removed from the catalog.
              </p>
              <div className="flex gap-3 pt-3">
                <button
                  onClick={() => setShowCloseStoreModal(false)}
                  className="btn-secondary flex-1 py-2 text-xs font-mono uppercase"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCloseStore}
                  disabled={closingStore}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white font-mono uppercase text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {closingStore ? 'Closing...' : 'Yes, Close Store'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic A+ Content Studio Modal */}
        

        {/* LOGISTICS & DISPATCH MODAL */}
        {showLogisticsModal && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-noir-800 mb-6">
                <div>
                  <h2 className="font-display text-xl text-noir-50 flex items-center gap-2">
                    <Truck size={18} className="text-gold-400" /> Update Dispatch & Delivery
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
                    Fulfillment Status *
                  </label>
                  <select
                    value={logisticsForm.status}
                    onChange={(e) => setLogisticsForm({ ...logisticsForm, status: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="CONFIRMED">CONFIRMED (Order Verified)</option>
                    <option value="PICKED_UP">PICKED_UP (Picked from Warehouse)</option>
                    <option value="SHIPPED">SHIPPED (In Transit with Courier)</option>
                    <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY (Out with Delivery Agent)</option>
                    <option value="DELIVERED">DELIVERED (Successfully Handed to Customer)</option>
                    <option value="CANCELLED">CANCELLED (Cancel & Restore Stock)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Courier Partner ("Who")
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
                      Agent Phone Number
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
                    Milestone Log Note (Customer Visible)
                  </label>
                  <input
                    value={logisticsForm.eventNote}
                    onChange={(e) => setLogisticsForm({ ...logisticsForm, eventNote: e.target.value })}
                    className="input-field text-sm"
                    placeholder="e.g. Package inspected and handed to courier distribution hub"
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

        {/* Dynamic A+ Content Studio Modal */}
        

        {/* Product Modal */}
        {showProductModal && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
              <div className="flex items-center justify-between pb-4 border-b border-noir-800 mb-6">
                <h2 className="font-display text-xl text-noir-50">
                  {editProduct ? 'Edit Product' : 'Add New Product'}
                </h2>
                <button onClick={() => setShowProductModal(false)} className="text-noir-500 hover:text-noir-200">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Product Title *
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
                    Initial Stock Available *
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

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    className="input-field"
                    placeholder="luxury, audio, wireless"
                  />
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
                    {saving ? 'Saving...' : editProduct ? 'Update Product' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Dynamic A+ Content Studio Modal */}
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

        {/* List Offer on Existing Catalog Item Modal */}
        <ListOfferModal
          isOpen={showListOfferModal}
          onClose={() => setShowListOfferModal(false)}
          onOfferCreated={fetchSellerData}
        />

        {/* Return Resolution Confirmation Modal */}
        {resolveModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/80 backdrop-blur-sm">
            <div className="relative w-full max-w-md bg-noir-900 border border-noir-700 shadow-2xl p-6 rounded-sm text-left space-y-4">
              <div className="flex items-center justify-between border-b border-noir-800 pb-3">
                <h3 className="font-display text-sm uppercase tracking-wider text-noir-100 font-bold flex items-center gap-2">
                  {resolveModal.action === 'APPROVE' ? (
                    <>
                      <CheckCircle2 size={16} className="text-emerald-400" />
                      Approve Return & Issue Refund
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={16} className="text-red-400" />
                      Decline Return Request
                    </>
                  )}
                </h3>
                <button
                  onClick={() => setResolveModal({ isOpen: false, returnItem: null, action: 'APPROVE', note: '' })}
                  className="text-noir-500 hover:text-noir-200"
                >
                  <X size={16} />
                </button>
              </div>

              <div>
                <p className="text-xs font-mono text-noir-400">
                  RMA: <strong className="text-noir-100">{resolveModal.returnItem?.returnNumber}</strong>
                </p>
                <p className="text-xs font-mono text-noir-400 mt-0.5">
                  Order: <strong className="text-noir-100">#{resolveModal.returnItem?.order?.orderNumber}</strong>
                </p>
                {resolveModal.action === 'APPROVE' && (
                  <div className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded text-xs leading-relaxed text-emerald-300">
                    Approving this return will automatically credit{' '}
                    <strong>₹{resolveModal.returnItem?.refundAmount?.toFixed(2)}</strong> directly to customer{' '}
                    <strong>{resolveModal.returnItem?.order?.user?.name}</strong>'s LUXE Store Credit Wallet.
                  </div>
                )}
                {resolveModal.action === 'REJECT' && (
                  <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded text-xs leading-relaxed text-red-300">
                    Declining this return will notify the customer. Please provide a clear explanation below.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1.5">
                  Resolution Note / Reason:
                </label>
                <textarea
                  rows={3}
                  value={resolveModal.note}
                  onChange={(e) => setResolveModal({ ...resolveModal, note: e.target.value })}
                  placeholder={
                    resolveModal.action === 'APPROVE'
                      ? 'e.g. Returned merchandise inspected and verified in original condition.'
                      : 'e.g. Return window expired or items show signs of excessive wear.'
                  }
                  className="w-full bg-noir-950 border border-noir-700 rounded p-2.5 text-xs text-noir-200 focus:border-gold-500 outline-none placeholder:text-noir-600 font-sans"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setResolveModal({ isOpen: false, returnItem: null, action: 'APPROVE', note: '' })}
                  className="px-4 py-2 border border-noir-700 text-noir-400 hover:text-noir-200 text-xs font-mono uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={resolvingReturn || (resolveModal.action === 'REJECT' && !resolveModal.note.trim())}
                  onClick={handleResolveReturn}
                  className={`text-xs font-mono font-bold uppercase px-4 py-2 rounded flex items-center gap-1.5 ${
                    resolveModal.action === 'APPROVE'
                      ? 'btn-primary'
                      : 'bg-red-500 hover:bg-red-600 text-white disabled:opacity-50'
                  }`}
                >
                  {resolvingReturn
                    ? 'Processing...'
                    : resolveModal.action === 'APPROVE'
                    ? `Confirm & Refund (₹${resolveModal.returnItem?.refundAmount?.toFixed(2)})`
                    : 'Confirm Decline'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Commercial Wire Payout Modal */}
        {showPayoutModal && (
          <div className="fixed inset-0 z-50 bg-noir-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="card max-w-lg w-full p-6 sm:p-8 border-gold-500/40 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-noir-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
                    <Banknote size={18} />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg text-white font-bold">Request Commercial Wire Payout</h3>
                    <p className="text-[11px] font-mono text-noir-400">Direct electronic transfer to your business bank account</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPayoutModal(false)}
                  className="text-noir-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Available Balance Box */}
              <div className="p-4 bg-noir-950/80 border border-gold-500/30 rounded flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-noir-400">Settled Balance Available</p>
                  <p className="font-display text-2xl font-bold text-gold-400">
                    ₹{Number(settlementData.metrics?.availableForPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPayoutForm({ ...payoutForm, amount: String(settlementData.metrics?.availableForPayout || 0) })}
                  className="text-xs font-mono text-gold-400 hover:text-gold-300 px-2.5 py-1 rounded bg-gold-500/10 border border-gold-500/30 hover:bg-gold-500/20 transition-colors uppercase font-bold"
                >
                  Withdraw Max
                </button>
              </div>

              <form onSubmit={handleRequestPayout} className="space-y-4">
                {/* Payout Amount */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 mb-1">
                    Withdrawal Amount (₹ INR) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-noir-400">₹</span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      max={settlementData.metrics?.availableForPayout || 0}
                      min="1"
                      value={payoutForm.amount}
                      onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-noir-950 border border-noir-700 text-white pl-8 pr-3 py-2 text-sm font-mono rounded focus:outline-none focus:border-gold-500"
                    />
                  </div>
                  {/* Amount quick chips */}
                  <div className="flex gap-2 mt-2">
                    {[100, 250, 500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPayoutForm({ ...payoutForm, amount: String(amt) })}
                        disabled={amt > (settlementData.metrics?.availableForPayout || 0)}
                        className="px-2.5 py-0.5 text-[11px] font-mono bg-noir-800 hover:bg-noir-700 text-noir-300 rounded border border-noir-700 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        +₹{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Destination Bank Name */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 mb-1">
                    Beneficiary Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={payoutForm.bankName}
                    onChange={(e) => setPayoutForm({ ...payoutForm, bankName: e.target.value })}
                    placeholder="e.g. JP Morgan Chase Private Bank"
                    className="input-field text-xs font-mono"
                  />
                  {/* Preset bank chips */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['JP Morgan Chase', 'Goldman Sachs', 'Citibank', 'HSBC Premier'].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setPayoutForm({ ...payoutForm, bankName: b })}
                        className={`px-2 py-0.5 text-[10px] font-mono rounded transition-colors ${
                          payoutForm.bankName === b
                            ? 'bg-gold-500/20 text-gold-400 border border-gold-500/50'
                            : 'bg-noir-800 text-noir-400 hover:bg-noir-700'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Account & Routing Numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 mb-1">
                      Account Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={payoutForm.accountNumber}
                      onChange={(e) => setPayoutForm({ ...payoutForm, accountNumber: e.target.value })}
                      placeholder="e.g. 9876543210"
                      className="input-field text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 mb-1">
                      Routing / ABA / SWIFT *
                    </label>
                    <input
                      type="text"
                      required
                      value={payoutForm.routingNumber}
                      onChange={(e) => setPayoutForm({ ...payoutForm, routingNumber: e.target.value })}
                      placeholder="e.g. 021000021"
                      className="input-field text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Transfer Speed Selection */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 mb-1.5">
                    Wire Transfer Channel
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                    {[
                      { id: 'Fedwire Instant', label: 'Fedwire Instant', sub: 'Same-day Priority' },
                      { id: 'ACH Express', label: 'ACH Express', sub: '1 Business Day' },
                      { id: 'SEPA Global', label: 'SEPA Global', sub: 'International Wire' },
                    ].map((ch) => (
                      <div
                        key={ch.id}
                        onClick={() => setPayoutForm({ ...payoutForm, transferMethod: ch.id })}
                        className={`p-2.5 border rounded cursor-pointer transition-colors ${
                          payoutForm.transferMethod === ch.id
                            ? 'border-gold-500 bg-gold-500/10 text-white font-bold'
                            : 'border-noir-800 bg-noir-900/60 text-noir-400 hover:border-noir-700'
                        }`}
                      >
                        <p className="text-[11px] font-bold">{ch.label}</p>
                        <p className="text-[9px] text-noir-500 mt-0.5">{ch.sub}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fee Disclaimer Box */}
                <div className="p-3 bg-noir-950 border border-noir-800 rounded text-[11px] font-mono text-noir-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Wire Processing Fee:</span>
                    <span className="text-emerald-400 font-bold">₹0.00 (LUXE Corporate Covered)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Settlement:</span>
                    <span className="text-noir-200">
                      {payoutForm.transferMethod === 'Fedwire Instant' ? 'Under 1 Hour' : 'Next Business Day'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowPayoutModal(false)}
                    className="px-4 py-2 border border-noir-700 text-noir-400 hover:text-white text-xs font-mono uppercase rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={requestingPayout || !payoutForm.amount || parseFloat(payoutForm.amount) <= 0}
                    className="btn-primary text-xs font-mono uppercase font-bold px-5 py-2.5 flex items-center gap-1.5 shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {requestingPayout ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Processing Wire...
                      </>
                    ) : (
                      <>
                        <Send size={13} /> Disburse Wire Transfer
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Seller Delivery Handover OTP Verification Modal */}
        {sellerOtpModalOrder && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-sm p-6 border-gold-500/40 space-y-4">
              <div className="flex items-center justify-between border-b border-noir-800 pb-3">
                <div className="flex items-center gap-2 text-gold-400 font-mono text-xs font-bold uppercase">
                  <KeyRound size={15} />
                  <span>Verify Customer Handover OTP</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSellerOtpModalOrder(null)}
                  className="text-noir-500 hover:text-noir-300 p-1"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="text-xs text-noir-300 space-y-2">
                <p>
                  Order #{sellerOtpModalOrder._id.slice(-8).toUpperCase()} &bull; Buyer: <strong className="text-white">{sellerOtpModalOrder.user?.name || 'Customer'}</strong>
                </p>
                <p className="text-noir-400 text-[11px] leading-relaxed">
                  Enter the 4-digit handover PIN disclosed by the buyer upon physical package inspection to release the vault escrow.
                </p>
              </div>

              <form onSubmit={handleVerifySellerOtp} className="space-y-4">
                <div>
                  <label className="text-[10px] font-mono uppercase text-noir-400 block mb-1">
                    Customer 4-Digit Handover PIN *
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={sellerOtpInput}
                    onChange={(e) => setSellerOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="e.g. 7788"
                    className="input-field text-center font-mono text-2xl tracking-[0.4em] font-extrabold text-gold-400 py-3"
                    autoFocus
                  />
                  <p className="text-[10px] font-mono text-noir-500 mt-1.5 text-center">
                    Registered PIN: <span className="text-gold-300 font-bold">{sellerOtpModalOrder.deliveryOtp || '4921'}</span>
                  </p>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSellerOtpModalOrder(null)}
                    className="btn-secondary flex-1 text-xs font-mono py-2.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={verifyingSellerOtp || sellerOtpInput.length < 4}
                    className="btn-primary flex-1 text-xs font-mono font-bold uppercase py-2.5 disabled:opacity-50"
                  >
                    {verifyingSellerOtp ? 'Verifying...' : 'Release Escrow & Deliver'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Tax Invoice Modal for Seller Orders */}
        {invoiceOrder && (
          <TaxInvoiceModal
            order={invoiceOrder}
            isOpen={!!invoiceOrder}
            onClose={() => setInvoiceOrder(null)}
          />
        )}
      </div>
    </div>
  );
}
