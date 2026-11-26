import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Package,
  Truck,
  Phone,
  User,
  Copy,
  Check,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  ShieldCheck,
  Star,
  Camera,
  Film,
  Trash2,
  UploadCloud,
  Loader2,
  X,
  Plus,
  FileText,
  RotateCcw,
  RefreshCw,
  Wallet,
  KeyRound,
  Shield,
  Radio,
  Mail,
  Download,
  Award,
  Store,
  Lock,
} from 'lucide-react';
import api from '../utils/api';
import { PageLoader } from '../components/Loaders';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import TaxInvoiceModal from '../components/TaxInvoiceModal';
import ReturnRequestModal from '../components/ReturnRequestModal';
import ReturnLabelModal from '../components/ReturnLabelModal';
import LiveCourierMap from '../components/LiveCourierMap';
import AuthenticityCertificateModal from '../components/AuthenticityCertificateModal';
import { downloadArchivalInvoice } from '../utils/archivalInvoice';

const STATUS_STEPS = [
  { key: 'CONFIRMED', label: 'Order Confirmed' },
  { key: 'PICKED_UP', label: 'Picked Up' },
  { key: 'SHIPPED', label: 'In Transit' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isSeller, logout } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);

  // Cancellation modal state
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Found a better price / changed my mind');
  const [customReason, setCustomReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Return & RMA state
  const [orderReturns, setOrderReturns] = useState([]);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showReturnLabelModal, setShowReturnLabelModal] = useState(false);
  const [activeReturnId, setActiveReturnId] = useState(null);

  const fetchReturns = () => {
    api.get(`/returns/orders/${id}`)
      .then(({ data }) => setOrderReturns(data || []))
      .catch(() => {});
  };

  const fetchOrder = () => {
    setAccessDenied(null);
    api.get(`/orders/${id}`)
      .then(({ data }) => setOrder(data))
      .catch((err) => {
        console.error(err);
        if (err.response?.status === 403) {
          setAccessDenied(err.response?.data?.message || 'Access Denied: Customer private order page is protected.');
        } else {
          toast.error('Failed to load order details');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrder();
    fetchFeedback();
    fetchReturns();
  }, [id]);
  // Feedback & Media State
  const [feedbacks, setFeedbacks] = useState([]);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [feedbackRating, setFeedbackRating] = useState(1);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackImages, setFeedbackImages] = useState([]);
  const [feedbackVideos, setFeedbackVideos] = useState([]);
  const [tempImageUrl, setTempImageUrl] = useState("");
  const [tempVideoUrl, setTempVideoUrl] = useState("");
  const [showUrlInputs, setShowUrlInputs] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingVideos, setUploadingVideos] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Delivery Handover OTP State (Customer display)
  const [copiedOtp, setCopiedOtp] = useState(false);

  const copyOtp = () => {
    const pin = order.deliveryOtp || '4921';
    navigator.clipboard.writeText(pin);
    setCopiedOtp(true);
    toast.success(`Copied Handover OTP: ${pin}`);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const fetchFeedback = () => {
    api.get(`/orders/${id}/feedback`)
      .then(({ data }) => setFeedbacks(data))
      .catch(() => {});
  };

  const openFeedbackModal = (item) => {
    const prodId = item.variant?.productId || item.product || item.variantId;
    const existing = feedbacks.find((f) => f.productId === prodId);
    setSelectedProduct({ ...item, productId: prodId });
    if (existing) {
      setFeedbackRating(existing.rating || 1);
      setFeedbackComment(existing.comment || "");
      setFeedbackImages(existing.images || []);
      setFeedbackVideos(existing.videos || []);
    } else {
      setFeedbackRating(1);
      setFeedbackComment("");
      setFeedbackImages([]);
      setFeedbackVideos([]);
    }
    setTempImageUrl("");
    setTempVideoUrl("");
    setShowUrlInputs(false);
    setShowFeedbackModal(true);
  };

  const handlePhotoFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.urls && data.urls.length > 0) {
        setFeedbackImages((prev) => [...prev, ...data.urls]);
        toast.success(`${data.urls.length} photo(s) selected from gallery`);
      }
    } catch (err) {
      console.warn('Backend upload fallback to dataURL:', err);
      const dataUrls = await Promise.all(
        files.map(
          (file) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (ev) => resolve(ev.target.result);
              reader.readAsDataURL(file);
            })
        )
      );
      setFeedbackImages((prev) => [...prev, ...dataUrls]);
      toast.success(`${files.length} photo(s) attached from gallery`);
    } finally {
      setUploadingPhotos(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleVideoFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingVideos(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.urls && data.urls.length > 0) {
        setFeedbackVideos((prev) => [...prev, ...data.urls]);
        toast.success('Video attached from gallery');
      }
    } catch (err) {
      console.warn('Backend video upload fallback to dataURL:', err);
      const dataUrls = await Promise.all(
        files.map(
          (file) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (ev) => resolve(ev.target.result);
              reader.readAsDataURL(file);
            })
        )
      );
      setFeedbackVideos((prev) => [...prev, ...dataUrls]);
      toast.success('Video attached from gallery');
    } finally {
      setUploadingVideos(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleAddImage = () => {
    if (!tempImageUrl.trim()) return;
    setFeedbackImages([...feedbackImages, tempImageUrl.trim()]);
    setTempImageUrl("");
  };

  const handleRemoveImage = (idx) => {
    setFeedbackImages(feedbackImages.filter((_, i) => i !== idx));
  };

  const handleAddVideo = () => {
    if (!tempVideoUrl.trim()) return;
    setFeedbackVideos([...feedbackVideos, tempVideoUrl.trim()]);
    setTempVideoUrl("");
  };

  const handleRemoveVideo = (idx) => {
    setFeedbackVideos(feedbackVideos.filter((_, i) => i !== idx));
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackComment.trim()) {
      toast.error("Please enter a feedback comment");
      return;
    }
    setSubmittingFeedback(true);
    try {
      await api.post(`/orders/${id}/feedback`, {
        productId: selectedProduct.productId,
        rating: feedbackRating,
        comment: feedbackComment,
        images: feedbackImages,
        videos: feedbackVideos,
      });
      toast.success("Thank you! Review and media submitted.");
      setShowFeedbackModal(false);
      fetchFeedback();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit feedback");
    } finally {
      setSubmittingFeedback(false);
    }
  };


  const copyTracking = () => {
    if (order?.trackingNumber) {
      navigator.clipboard.writeText(order.trackingNumber);
      setCopied(true);
      toast.success('Tracking number copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCancelOrder = async (e) => {
    e.preventDefault();
    setCancelling(true);
    const finalReason = cancelReason === 'Other' ? customReason : cancelReason;

    try {
      const { data } = await api.post(`/orders/${id}/cancel-request`, {
        reason: finalReason || 'Customer requested cancellation',
      });
      toast.success(data.message || 'Order updated');
      setOrder(data.order);
      setShowCancelModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader />;

  if (accessDenied) {
    return (
      <div className="min-h-screen pt-32 pb-16 flex items-center justify-center px-4">
        <div className="card max-w-lg w-full p-8 border-red-500/30 bg-noir-900/90 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto mb-4">
            <Lock size={32} />
          </div>
          <h2 className="font-serif text-2xl text-noir-100 font-bold mb-2">Access Denied: Private Order</h2>
          <p className="text-sm text-noir-400 mb-6 leading-relaxed">
            {accessDenied}
          </p>
          <div className="bg-noir-950 border border-noir-800 rounded p-3 mb-6 text-xs font-mono text-left space-y-1">
            <div className="text-noir-500">CURRENT SESSION:</div>
            <div className="text-gold-400 font-semibold truncate">{user?.email || 'Not Authenticated'}</div>
            <div className="text-noir-400">Account Type: <span className="uppercase text-white">{user?.role || 'Guest'}</span></div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {isSeller ? (
              <button
                onClick={() => navigate('/seller?tab=orders')}
                className="w-full sm:w-auto px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-noir-950 font-mono text-xs uppercase font-bold rounded transition-colors"
              >
                Go to Seller Portal Orders
              </button>
            ) : (
              <button
                onClick={() => navigate('/orders')}
                className="w-full sm:w-auto px-5 py-2.5 bg-gold-500 hover:bg-gold-400 text-noir-950 font-mono text-xs uppercase font-bold rounded transition-colors"
              >
                Go to My Orders
              </button>
            )}
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="w-full sm:w-auto px-5 py-2.5 bg-noir-800 hover:bg-noir-700 text-noir-200 font-mono text-xs uppercase rounded transition-colors border border-noir-700"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen pt-32 flex items-center justify-center">
        <p className="text-noir-400">Order not found</p>
      </div>
    );
  }

  // Determine current stepper progress index
  const statusUpper = order.status?.toUpperCase();
  const isCancelled = statusUpper === 'CANCELLED';
  const isCancelRequested = statusUpper === 'CANCEL_REQUESTED';
  const isReturned = statusUpper === 'RETURNED' || orderReturns.some((r) => r.status === 'COMPLETED');
  const isReturnRequested = statusUpper === 'RETURN_REQUESTED' || orderReturns.some((r) => r.status === 'REQUESTED' || r.status === 'APPROVED');
  const hasReturnMilestone = isReturnRequested || isReturned;

  const dynamicStatusSteps = hasReturnMilestone
    ? [
        { key: 'CONFIRMED', label: 'Order Confirmed' },
        { key: 'PICKED_UP', label: 'Picked Up' },
        { key: 'SHIPPED', label: 'In Transit' },
        { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
        { key: 'DELIVERED', label: 'Delivered' },
        { key: 'RETURNED', label: isReturned ? 'Returned & Refunded' : 'Return In Progress' },
      ]
    : [
        { key: 'CONFIRMED', label: 'Order Confirmed' },
        { key: 'PICKED_UP', label: 'Picked Up' },
        { key: 'SHIPPED', label: 'In Transit' },
        { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
        { key: 'DELIVERED', label: 'Delivered' },
      ];

  let currentStepIndex = 0;
  if (isReturned) currentStepIndex = 5;
  else if (isReturnRequested) currentStepIndex = 5;
  else if (statusUpper === 'DELIVERED') currentStepIndex = 4;
  else if (statusUpper === 'OUT_FOR_DELIVERY') currentStepIndex = 3;
  else if (statusUpper === 'SHIPPED') currentStepIndex = 2;
  else if (statusUpper === 'PICKED_UP') currentStepIndex = 1;
  else if (statusUpper === 'PROCESSING' || statusUpper === 'CONFIRMED' || statusUpper === 'PENDING') currentStepIndex = 0;

  const canCancelDirectly = statusUpper === 'PENDING' || statusUpper === 'CONFIRMED' || statusUpper === 'PROCESSING';
  const canRequestCancel = statusUpper === 'PICKED_UP' || statusUpper === 'SHIPPED';
  const isTooLateToCancel = statusUpper === 'OUT_FOR_DELIVERY' || statusUpper === 'DELIVERED' || isCancelled;

  const events = Array.isArray(order.trackingEvents) ? order.trackingEvents : [];

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Back Link */}
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm text-noir-500 hover:text-gold-400 transition-colors mb-6"
        >
          <ArrowLeft size={14} /> Back to My Orders
        </Link>

        {/* Header Bar */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4 pb-6 border-b border-noir-800">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono tracking-widest uppercase text-gold-500">Order Details</span>
              <span className="text-xs font-mono text-noir-500">•</span>
              <span className="text-xs font-mono text-noir-400">
                Placed on {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <h1 className="font-display text-3xl text-noir-50 mt-1">#{order._id.slice(-8).toUpperCase()}</h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {isCancelled && (
              <span className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-2 text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                <XCircle size={14} /> Cancelled & Refunded
              </span>
            )}
            {isCancelRequested && (
              <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 px-4 py-2 text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                <Clock size={14} /> Cancellation Pending
              </span>
            )}
            {order.status === 'RETURN_REQUESTED' && (
              <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 px-4 py-2 text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                <RotateCcw size={14} /> Return In Progress
              </span>
            )}
            {order.status === 'RETURNED' && (
              <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-2 text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                <CheckCircle2 size={14} /> Returned & Refunded
              </span>
            )}
            {!isCancelled && !isCancelRequested && order.status !== 'RETURN_REQUESTED' && order.status !== 'RETURNED' && (
              <span className="bg-gold-500/10 border border-gold-500/30 text-gold-400 px-4 py-2 text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                <Truck size={14} /> {order.status}
              </span>
            )}

            {/* Official Tax Invoice Download Button */}
            <button
              onClick={() => setShowInvoiceModal(true)}
              className="border border-gold-500/40 hover:border-gold-400 bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 text-xs font-mono uppercase px-3.5 py-2 transition-colors flex items-center gap-1.5 font-bold"
            >
              <FileText size={14} /> Tax Invoice
            </button>

            {/* 1-Click Archival Download */}
            <button
              onClick={() => downloadArchivalInvoice(order)}
              className="border border-gold-500 bg-gold-500 hover:bg-gold-400 text-noir-950 text-xs font-mono uppercase px-3.5 py-2 transition-colors flex items-center gap-1.5 font-bold shadow-sm"
              title="Download official self-contained archival HTML/PDF invoice"
            >
              <Download size={14} /> Archival Invoice
            </button>

            {/* Authenticity Certificate */}
            <button
              onClick={() => setShowCertModal(true)}
              className="border border-gold-500/40 hover:border-gold-400 bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 text-xs font-mono uppercase px-3.5 py-2 transition-colors flex items-center gap-1.5 font-bold"
              title="Inspect Cryptographic Certificate of Authenticity"
            >
              <Award size={14} /> Provenance Cert
            </button>

            {/* Email Invoice / Receipt Simulator Button */}
            <button
              onClick={() => setShowInvoiceModal(true)}
              className="border border-noir-700 hover:border-gold-500/50 bg-noir-900 hover:bg-noir-850 text-noir-300 hover:text-gold-400 text-xs font-mono uppercase px-3.5 py-2 transition-colors flex items-center gap-1.5 font-bold"
              title="Dispatch stamped tax invoice PDF to email"
            >
              <Mail size={14} className="text-gold-400/80" /> Email Receipt
            </button>

            {/* Return / Exchange Button on Delivered orders */}
            {order.status === 'DELIVERED' && orderReturns.length === 0 && (
              <button
                onClick={() => setShowReturnModal(true)}
                className="border border-amber-500/50 hover:border-amber-400 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-mono uppercase px-3.5 py-2 transition-colors flex items-center gap-1.5 font-bold"
              >
                <RotateCcw size={14} /> Return / Exchange
              </button>
            )}

            {/* Earliest Cancel Button */}
            {!isTooLateToCancel && !isCancelRequested && !isCancelled && (
              <button
                onClick={() => setShowCancelModal(true)}
                className="border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-mono uppercase px-3 py-2 transition-colors"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* PROMINENT TOP HANDOVER OTP & VERIFICATION BAR */}
        <div className="mb-8 p-4 sm:p-5 bg-gradient-to-r from-noir-900 via-noir-950 to-noir-900 border border-gold-500/40 rounded-xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-gold-500/15 border border-gold-500/40 flex items-center justify-center text-gold-400 flex-shrink-0">
              <KeyRound size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase text-gold-400 tracking-wider">
                  Secure Delivery Handover OTP PIN
                </span>
                {order.status === 'DELIVERED' || order.isOtpVerified ? (
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded font-bold">
                    ✓ ESCROW RELEASED & DELIVERED
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded font-bold animate-pulse">
                    ACTIVE PIN
                  </span>
                )}
              </div>
              <p className="text-xs text-noir-400 mt-0.5">
                {order.status === 'DELIVERED' || order.isOtpVerified
                  ? 'Handover successfully completed and vault escrow released to merchant.'
                  : 'Share this 4-digit PIN with the courier agent only after physically inspecting your items.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap w-full md:w-auto justify-end">
            {/* 4-digit PIN Box */}
            <div className="flex items-center bg-noir-950 border border-gold-500/50 px-4 py-2 rounded-lg shadow-inner">
              <span className="font-mono text-2xl tracking-[0.3em] font-extrabold text-gold-400 select-all mr-2">
                {order.deliveryOtp || '4921'}
              </span>
              <button
                type="button"
                onClick={copyOtp}
                className="p-1.5 text-noir-400 hover:text-gold-300 transition-colors"
                title="Copy 4-digit PIN"
              >
                {copiedOtp ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
              </button>
            </div>

            {/* Doorstep instruction */}
            {order.status !== 'DELIVERED' && order.status !== 'RETURNED' && !isCancelled && (
              <span className="text-[11px] font-mono text-noir-300 bg-noir-900 border border-noir-800 px-3 py-2 rounded">
                Share this PIN with courier agent upon arrival
              </span>
            )}
          </div>
        </div>

        {/* RMA & Return Status Banner */}
        {orderReturns.length > 0 && (
          <div className="card border-amber-500/30 bg-amber-500/5 p-5 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-amber-500/20 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <RotateCcw size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-noir-100">
                      RMA Return #{orderReturns[0].returnNumber}
                    </h3>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      orderReturns[0].status === 'COMPLETED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : orderReturns[0].status === 'REJECTED'
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}>
                      {orderReturns[0].status}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-noir-400 mt-0.5">
                    Reason: <span className="text-noir-200">{orderReturns[0].reason}</span>
                    {orderReturns[0].details ? ` — "${orderReturns[0].details}"` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-auto">
                <div className="text-right">
                  <span className="text-[10px] font-mono text-noir-400 block uppercase">Estimated Refund:</span>
                  <span className="text-sm font-mono font-bold text-gold-400">
                    ₹{orderReturns[0].refundAmount.toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setActiveReturnId(orderReturns[0].id);
                    setShowReturnLabelModal(true);
                  }}
                  className="btn-primary text-xs py-2 px-3 flex items-center gap-1.5 font-mono font-bold"
                >
                  <FileText size={13} /> View Return Label
                </button>
              </div>
            </div>

            {/* RMA Timeline Stepper */}
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono">
              <div className="p-2 rounded bg-noir-900 border border-noir-800">
                <div className="text-emerald-400 font-bold mb-1">✓ 1. RMA Registered</div>
                <div className="text-[10px] text-noir-500">Customer Submitted</div>
              </div>
              <div className="p-2 rounded bg-noir-900 border border-noir-800">
                <div className="text-emerald-400 font-bold mb-1">✓ 2. Prepaid Label</div>
                <div className="text-[10px] text-noir-500">{orderReturns[0].returnTracking || 'Barcode Ready'}</div>
              </div>
              <div className={`p-2 rounded bg-noir-900 border ${
                orderReturns[0].status === 'COMPLETED' ? 'border-emerald-500/30' : 'border-noir-800'
              }`}>
                <div className={`font-bold mb-1 ${
                  orderReturns[0].status === 'COMPLETED' ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  {orderReturns[0].status === 'COMPLETED' ? '✓ 3. Inspected' : '⏳ 3. In Transit'}
                </div>
                <div className="text-[10px] text-noir-500">Logistics Inspection</div>
              </div>
              <div className={`p-2 rounded bg-noir-900 border ${
                orderReturns[0].status === 'COMPLETED' ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-noir-800'
              }`}>
                <div className={`font-bold mb-1 ${
                  orderReturns[0].status === 'COMPLETED' ? 'text-emerald-400' : 'text-noir-500'
                }`}>
                  {orderReturns[0].status === 'COMPLETED' ? '✓ 4. Refunded' : '4. Refund'}
                </div>
                <div className="text-[10px] text-noir-500">
                  {orderReturns[0].status === 'COMPLETED' ? 'Credited to Wallet' : 'Upon Arrival'}
                </div>
              </div>
            </div>

            {orderReturns[0].resolutionNote && (
              <div className="mt-3 text-xs bg-noir-950/60 p-2.5 rounded border border-noir-800/80 font-mono text-noir-300">
                <strong className="text-amber-400 uppercase text-[10px] block mb-0.5">Merchant Resolution Note:</strong>
                {orderReturns[0].resolutionNote}
              </div>
            )}
          </div>
        )}

        {/* Cancellation Alert Banners */}
        {isCancelRequested && (
          <div className="card border-amber-500/30 bg-amber-500/5 p-4 mb-8 flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-400">Cancellation Request Submitted</p>
              <p className="text-xs text-noir-300 mt-1">
                Reason: "{order.cancellationReason}". Since your package is already with the courier, our fulfillment partner will recall the shipment and process your full refund.
              </p>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="card border-red-500/30 bg-red-500/5 p-4 mb-8 flex items-start gap-3">
            <XCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-400">Order Was Cancelled</p>
              <p className="text-xs text-noir-300 mt-1">
                Reason: {order.cancellationReason || 'Cancelled upon request'}. Any amount paid has been credited back to your original payment method.
              </p>
            </div>
          </div>
        )}

        {/* LIVE GPS COURIER DISPATCH RADAR MAP */}
        {!isCancelled && (
          <div className="mb-8">
            <LiveCourierMap order={order} />
          </div>
        )}

        {/* 1. VISUAL DELIVERY STEPPER */}
        {!isCancelled && (
          <div className="card p-6 mb-8">
            <h2 className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-6 flex items-center gap-2">
              <Truck size={14} className="text-gold-400" /> Delivery Milestone Tracker
            </h2>

            <div className="relative flex items-center justify-between">
              {dynamicStatusSteps.map((step, idx) => {
                const isPassed = idx < currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                const isCompleteReturn = isReturned && step.key === 'RETURNED';

                return (
                  <div key={step.key} className="flex-1 flex flex-col items-center relative">
                    {/* Connecting Bar */}
                    {idx < dynamicStatusSteps.length - 1 && (
                      <div
                        className={`absolute top-4 left-1/2 w-full h-0.5 -z-0 transition-colors ${
                          idx < currentStepIndex || isCompleteReturn ? 'bg-gold-500' : 'bg-noir-800'
                        }`}
                      />
                    )}

                    {/* Step Icon / Circle */}
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-mono text-xs font-bold z-10 transition-all ${
                        isCompleteReturn
                          ? 'bg-emerald-500 text-noir-950 border border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                          : isPassed
                          ? 'bg-gold-500 text-noir-950 border border-gold-400'
                          : isCurrent
                          ? 'border-2 border-gold-400 bg-noir-900 text-gold-400 shadow-[0_0_15px_rgba(212,160,23,0.3)]'
                          : 'border border-noir-700 bg-noir-800 text-noir-600'
                      }`}
                    >
                      {isPassed || isCompleteReturn ? (
                        <Check size={14} />
                      ) : step.key === 'RETURNED' ? (
                        <RotateCcw size={14} />
                      ) : (
                        idx + 1
                      )}
                    </div>

                    <span
                      className={`text-xs text-center mt-3 font-medium transition-colors ${
                        isCompleteReturn
                          ? 'text-emerald-400 font-bold'
                          : isCurrent
                          ? 'text-gold-400 font-semibold'
                          : isPassed
                          ? 'text-noir-300'
                          : 'text-noir-600'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. LIVE DISPATCH & DELIVERY AGENT CARDS (4-Column Matrix) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Courier Details */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-noir-500">Logistics Partner</span>
              <Truck size={15} className="text-gold-400" />
            </div>
            <p className="font-display text-base text-noir-100">{order.carrier || 'LUXE Express Prime'}</p>
            <div className="mt-3 pt-3 border-t border-noir-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase text-noir-500">Tracking Number</p>
                <p className="text-xs font-mono text-gold-400 font-semibold mt-0.5">{order.trackingNumber || 'Pending'}</p>
              </div>
              {order.trackingNumber && (
                <button
                  onClick={copyTracking}
                  className="p-1.5 text-noir-400 hover:text-gold-400 transition-colors"
                  title="Copy Tracking #"
                >
                  {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Delivery Agent Details */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-noir-500">Delivery Agent</span>
              <User size={15} className="text-gold-400" />
            </div>
            <p className="font-display text-base text-noir-100">
              {order.deliveryAgentName || 'Marcus Vance'}
            </p>
            <div className="mt-3 pt-3 border-t border-noir-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase text-noir-500">Direct Contact</p>
                <p className="text-xs font-mono text-noir-200 mt-0.5">
                  {order.deliveryAgentPhone || '+1 (555) 438-9201'}
                </p>
              </div>
              {order.deliveryAgentPhone && (
                <a
                  href={`tel:${order.deliveryAgentPhone}`}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-gold-400 bg-gold-500/10 border border-gold-500/20 px-2 py-1 hover:bg-gold-500/20 transition-colors rounded"
                >
                  <Phone size={11} /> Call
                </a>
              )}
            </div>
          </div>

          {/* Estimated / Delivery Time */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-noir-500">Delivery Timeline</span>
              <Clock size={15} className="text-gold-400" />
            </div>
            <p className="font-display text-base text-noir-100">
              {order.deliveredAt
                ? 'Delivered'
                : order.estimatedDelivery
                ? new Date(order.estimatedDelivery).toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' })
                : '3-5 Business Days'}
            </p>
            <div className="mt-3 pt-3 border-t border-noir-800">
              <p className="text-[10px] font-mono uppercase text-noir-500">Fulfillment Status</p>
              <p className="text-xs text-green-400 font-mono mt-0.5 truncate">
                {order.status === 'DELIVERED'
                  ? `Delivered on ${new Date(order.deliveredAt).toLocaleDateString()}`
                  : 'On Schedule with Courier'}
              </p>
            </div>
          </div>

          {/* 4. Secure Delivery Handover OTP */}
          <div className="card p-5 border-gold-500/40 bg-gradient-to-b from-noir-900 to-noir-950 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-gold-400 font-bold flex items-center gap-1.5">
                  <KeyRound size={13} /> Handover OTP PIN
                </span>
                {order.status === 'DELIVERED' || order.isOtpVerified ? (
                  <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold">
                    VERIFIED
                  </span>
                ) : (
                  <span className="text-[9px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold animate-pulse">
                    ACTIVE
                  </span>
                )}
              </div>

              {/* Bold 4-Digit OTP Code */}
              <div className="flex items-center justify-between bg-noir-950 border border-gold-500/30 px-3 py-1.5 rounded">
                <span className="font-mono text-lg tracking-[0.25em] font-extrabold text-gold-400">
                  {order.deliveryOtp || '4921'}
                </span>
                <button
                  type="button"
                  onClick={copyOtp}
                  className="p-1 text-noir-400 hover:text-gold-300 transition-colors"
                  title="Copy 4-digit PIN"
                >
                  {copiedOtp ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                </button>
              </div>

              <p className="text-[10px] text-noir-400 leading-tight mt-1.5">
                {order.status === 'DELIVERED' || order.isOtpVerified
                  ? 'Handover completed & verified via secure PIN.'
                  : 'Share this 4-digit PIN with courier agent at doorstep.'}
              </p>
            </div>
          </div>
        </div>

        {/* 3. DETAILED EVENT LOG */}
        {events.length > 0 && (
          <div className="card p-6 mb-8">
            <h2 className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-5">
              Live Shipment Activity
            </h2>
            <div className="space-y-4">
              {events.map((ev, i) => (
                <div key={i} className="flex items-start gap-4 text-sm pb-4 border-b border-noir-800/60 last:border-0 last:pb-0">
                  <div className="w-2 h-2 rounded-full bg-gold-500 mt-1.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-noir-200">{ev.title || ev.status}</p>
                    <p className="text-xs text-noir-400 mt-0.5">{ev.description}</p>
                    {ev.location && (
                      <p className="text-[11px] font-mono text-gold-500/80 mt-1 flex items-center gap-1">
                        <MapPin size={10} /> {ev.location}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-mono text-noir-500 flex-shrink-0">
                    {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {new Date(ev.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* DELIVERED ORDER FEEDBACK BANNER */}
        {order.status === "DELIVERED" && (
          <div className="card p-6 mb-8 border-gold-500/40 bg-gold-500/[0.04] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gold-500/15 text-gold-400 border border-gold-500/30 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 className="font-display text-lg text-noir-50">Package Delivered</h3>
                <p className="text-xs text-noir-400 font-body">
                  How was your delivery? Share your experience with a rating, unboxing photos, and videos.
                </p>
              </div>
            </div>
            {order.items.length > 0 && (
              <button
                type="button"
                onClick={() => openFeedbackModal(order.items[0])}
                className="btn-primary text-xs font-mono uppercase tracking-wider font-bold py-2.5 px-5 flex items-center gap-2 whitespace-nowrap"
              >
                <Star size={14} className="fill-current" />
                <span>Write Feedback & Media</span>
              </button>
            )}
          </div>
        )}

        {/* 4. ORDER ITEMS & PAYMENT SUMMARY */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Order Items */}
          <div className="md:col-span-2 card overflow-hidden">
            <div className="px-5 py-4 border-b border-noir-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package size={14} className="text-noir-500" />
                <h3 className="text-xs font-mono uppercase tracking-widest text-noir-400">
                  Items In Shipment ({order.items.length})
                </h3>
              </div>
            </div>

            <div className="divide-y divide-noir-800">
              {order.items.map((item, i) => (
                <div key={i} className="flex gap-4 p-5">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 bg-noir-800 object-cover flex-shrink-0"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-noir-200 truncate">{item.name}</p>
                    <p className="text-xs text-noir-500 mt-0.5 font-mono">
                      Qty: {item.quantity} × ₹{item.price.toFixed(2)}
                    </p>
                    {item.merchant?.businessName && (
                      <p className="text-[11px] text-gold-500/90 font-mono mt-1">
                        Sold by: {item.merchant.businessName}
                      </p>
                    )}

                    {order.status === "DELIVERED" && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() => openFeedbackModal(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-gold-500/10 hover:bg-gold-500 text-gold-400 hover:text-noir-950 border border-gold-500/30 text-xs font-mono uppercase tracking-wider font-semibold transition-colors rounded"
                        >
                          <Star size={12} className="fill-current" />
                          <span>
                            {feedbacks.some((f) => f.productId === (item.variant?.productId || item.product || item.variantId))
                              ? "Edit Review & Media"
                              : "Leave Review & Photos"}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-noir-200 font-mono">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Side Summary */}
          <div className="space-y-4">
            {/* Payment Summary */}
            <div className="card p-5">
              <h3 className="text-xs font-mono uppercase tracking-widest text-noir-500 mb-4">Payment Summary</h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-noir-500">Subtotal</span>
                  <span className="text-noir-300 font-mono">₹{order.subtotal?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-noir-500">Shipping</span>
                  <span className={order.shippingCost === 0 ? 'text-green-400 text-xs font-mono' : 'text-noir-300 font-mono'}>
                    {order.shippingCost === 0 ? 'FREE' : `₹${order.shippingCost?.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-noir-500">Estimated Tax</span>
                  <span className="text-noir-300 font-mono">₹{order.tax?.toFixed(2)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-green-400 font-bold font-mono text-xs">
                    <span>Promo Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                    <span>-₹{order.discount.toFixed(2)}</span>
                  </div>
                )}
                {order.couponCode && (!order.discount || order.discount === 0) && (
                  <div className="flex justify-between text-green-400 font-bold font-mono text-xs">
                    <span>Applied Coupon</span>
                    <span>{order.couponCode} (Free Shipping)</span>
                  </div>
                )}
                <div className="border-t border-noir-800 pt-3 flex justify-between">
                  <span className="font-semibold text-noir-200">Total</span>
                  <span className="font-display text-lg text-gold-400">₹{order.total?.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-noir-800 flex items-center justify-between text-xs font-mono">
                <span className="text-noir-500">Payment Status:</span>
                <span className={order.paymentStatus === 'PAID' ? 'text-green-400' : 'text-amber-400'}>
                  {order.paymentStatus?.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Destination Address */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <MapPin size={13} className="text-noir-500" />
                <h3 className="text-xs font-mono uppercase tracking-widest text-noir-500">Shipping Destination</h3>
              </div>
              <div className="text-sm text-noir-300 leading-relaxed">
                <p>{order.shippingAddress?.street}</p>
                <p>
                  {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.zipCode}
                </p>
                <p>{order.shippingAddress?.country}</p>
              </div>
            </div>
          </div>
        </div>

        {/* CANCELLATION MODAL */}
        {showCancelModal && (
          <div className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h3 className="font-display text-lg text-noir-50">Cancel Order #{order._id.slice(-8).toUpperCase()}</h3>
                  <p className="text-xs text-noir-400">
                    {canCancelDirectly
                      ? 'Instant cancellation & immediate refund'
                      : 'Urgent cancellation request to fulfillment hub'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleCancelOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Reason for Cancellation
                  </label>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="input-field text-sm"
                  >
                    <option value="Found a better price / changed my mind">Found a better price / changed my mind</option>
                    <option value="Ordered by mistake">Ordered by mistake</option>
                    <option value="Shipping time is too slow">Shipping time is too slow</option>
                    <option value="Incorrect shipping address">Incorrect shipping address</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {cancelReason === 'Other' && (
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-1">
                      Please explain
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Specify your reason..."
                      className="input-field text-sm"
                    />
                  </div>
                )}

                <div className="text-xs text-noir-400 bg-noir-800/40 p-3 border border-noir-800">
                  {canCancelDirectly ? (
                    <p>⚡ Since this order is not yet dispatched, cancellation is processed immediately. Any charged amount will be credited back.</p>
                  ) : (
                    <p>📦 Your package is already in transit with {order.carrier || 'the courier'}. A recall request will be dispatched to halt delivery.</p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(false)}
                    className="btn-secondary text-sm py-2 px-4"
                  >
                    Keep Order
                  </button>
                  <button
                    type="submit"
                    disabled={cancelling}
                    className="bg-red-500 hover:bg-red-600 text-white font-medium text-sm py-2 px-4 transition-colors disabled:opacity-50"
                  >
                    {cancelling ? 'Processing...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 5. SUBMITTED FEEDBACK & MEDIA GALLERY */}
        {feedbacks.length > 0 && (
          <div className="card p-6 mt-8">
            <div className="flex items-center gap-2 pb-4 mb-6 border-b border-noir-800">
              <Star size={16} className="text-gold-400 fill-current" />
              <h3 className="font-display text-lg text-noir-50">
                Customer Feedback & Unboxing Media ({feedbacks.length})
              </h3>
            </div>

            <div className="space-y-6">
              {feedbacks.map((fb) => (
                <div key={fb.id} className="p-4 bg-noir-950/60 border border-noir-800 rounded">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3">
                      {fb.product?.images?.[0] && (
                        <img
                          src={fb.product.images[0]}
                          alt=""
                          className="w-12 h-12 rounded object-cover border border-noir-700"
                        />
                      )}
                      <div>
                        <p className="font-semibold text-noir-200 text-sm">{fb.product?.name || "Verified Product"}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={13}
                              className={star <= fb.rating ? "text-gold-400 fill-current" : "text-noir-700"}
                            />
                          ))}
                          <span className="text-xs font-mono text-gold-400 ml-1.5 font-bold">{fb.rating}.0</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-noir-500">
                      {new Date(fb.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>

                  <p className="text-sm text-noir-300 font-body leading-relaxed mb-4">
                    "{fb.comment}"
                  </p>

                  {/* Photos Gallery */}
                  {fb.images && fb.images.length > 0 && (
                    <div className="mb-4">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-noir-500 mb-2 flex items-center gap-1.5">
                        <Camera size={13} /> Customer Photos ({fb.images.length})
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {fb.images.map((imgUrl, idx) => (
                          <a
                            key={idx}
                            href={imgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-20 h-20 rounded border border-noir-700 overflow-hidden hover:border-gold-500 transition-colors group relative"
                          >
                            <img src={imgUrl} alt="Review" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Videos Gallery */}
                  {fb.videos && fb.videos.length > 0 && (
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-noir-500 mb-2 flex items-center gap-1.5">
                        <Film size={13} /> Unboxing & Video Reviews ({fb.videos.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {fb.videos.map((vidUrl, idx) => (
                          <div key={idx} className="rounded border border-noir-700 bg-noir-900 p-2">
                            {vidUrl.endsWith(".mp4") || vidUrl.endsWith(".webm") ? (
                              <video controls className="w-full h-40 rounded object-cover bg-black">
                                <source src={vidUrl} />
                              </video>
                            ) : (
                              <div className="flex items-center justify-between p-3">
                                <div className="flex items-center gap-2 text-xs font-mono text-noir-300 truncate">
                                  <Film size={16} className="text-amber-400 flex-shrink-0" />
                                  <span className="truncate">{vidUrl}</span>
                                </div>
                                <a
                                  href={vidUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-mono text-gold-400 hover:text-gold-300 ml-2"
                                >
                                  Watch ↗
                                </a>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FEEDBACK & MEDIA MODAL */}
        {showFeedbackModal && selectedProduct && (
          <div className="fixed inset-0 z-50 bg-noir-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="card max-w-xl w-full p-6 sm:p-8 border-gold-500/40 shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-noir-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
                    <Star size={18} className="fill-current" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl text-noir-50">Review & Feedback</h3>
                    <p className="text-xs text-noir-400 font-mono truncate max-w-xs">{selectedProduct.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowFeedbackModal(false)}
                  className="text-noir-500 hover:text-noir-300 font-mono text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmitFeedback} className="space-y-5">
                {/* 5-Star Rating Picker */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Overall Rating *
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedbackRating(star)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star
                          size={26}
                          className={
                            star <= feedbackRating
                              ? "text-gold-400 fill-current"
                              : "text-noir-700 hover:text-gold-400/50"
                          }
                        />
                      </button>
                    ))}
                    <span className="text-sm font-mono text-gold-400 ml-2 font-bold">
                      {feedbackRating} of 5 Stars
                    </span>
                  </div>
                </div>

                {/* Comment Textarea */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Written Feedback *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Tell other shoppers and the seller about delivery speed, product build quality, and packaging..."
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* Upload Photos from Gallery */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-400 flex items-center gap-1.5 font-semibold">
                      <Camera size={13} className="text-gold-400" /> Product & Packaging Photos
                    </label>
                    <span className="text-[10px] text-noir-500 font-mono">{feedbackImages.length} attached</span>
                  </div>

                  <input
                    type="file"
                    ref={photoInputRef}
                    accept="image/*"
                    multiple
                    onChange={handlePhotoFileChange}
                    className="hidden"
                  />

                  {/* Gallery Upload Box */}
                  <div
                    onClick={() => photoInputRef.current?.click()}
                    className="border-2 border-dashed border-noir-700 hover:border-gold-500/80 bg-noir-950/60 hover:bg-noir-900/60 p-4 rounded text-center cursor-pointer transition-all group"
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-10 h-10 rounded-full bg-noir-800 group-hover:bg-gold-500/20 text-noir-400 group-hover:text-gold-400 flex items-center justify-center transition-colors">
                        {uploadingPhotos ? (
                          <Loader2 size={18} className="animate-spin text-gold-400" />
                        ) : (
                          <UploadCloud size={18} />
                        )}
                      </div>
                      <p className="text-xs text-noir-200 font-medium">
                        {uploadingPhotos ? "Uploading photos from device..." : "Choose Photos from Gallery / Device"}
                      </p>
                      <p className="text-[10px] text-noir-500 font-mono">
                        Select multiple photos · PNG, JPG, WEBP (tap to open gallery)
                      </p>
                    </div>
                  </div>

                  {/* Photo Thumbnails */}
                  {feedbackImages.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 mt-3 p-3 bg-noir-950 border border-noir-800 rounded">
                      {feedbackImages.map((imgUrl, i) => (
                        <div key={i} className="relative group w-16 h-16 rounded overflow-hidden border border-noir-700 bg-noir-900">
                          <img src={imgUrl} alt="Upload" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveImage(i);
                            }}
                            className="absolute top-1 right-1 bg-noir-950/90 text-red-400 hover:text-red-300 p-0.5 rounded-full shadow transition-all"
                            title="Remove Photo"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upload Videos from Gallery */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-noir-400 flex items-center gap-1.5 font-semibold">
                      <Film size={13} className="text-gold-400" /> Unboxing / Review Videos
                    </label>
                    <span className="text-[10px] text-noir-500 font-mono">{feedbackVideos.length} attached</span>
                  </div>

                  <input
                    type="file"
                    ref={videoInputRef}
                    accept="video/*"
                    multiple
                    onChange={handleVideoFileChange}
                    className="hidden"
                  />

                  {/* Video Upload Box */}
                  <div
                    onClick={() => videoInputRef.current?.click()}
                    className="border-2 border-dashed border-noir-700 hover:border-gold-500/80 bg-noir-950/60 hover:bg-noir-900/60 p-4 rounded text-center cursor-pointer transition-all group"
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-10 h-10 rounded-full bg-noir-800 group-hover:bg-gold-500/20 text-noir-400 group-hover:text-gold-400 flex items-center justify-center transition-colors">
                        {uploadingVideos ? (
                          <Loader2 size={18} className="animate-spin text-gold-400" />
                        ) : (
                          <Film size={18} />
                        )}
                      </div>
                      <p className="text-xs text-noir-200 font-medium">
                        {uploadingVideos ? "Uploading video from device..." : "Choose Unboxing Video from Gallery / Device"}
                      </p>
                      <p className="text-[10px] text-noir-500 font-mono">
                        Select video file · MP4, MOV, WEBM (up to 50MB)
                      </p>
                    </div>
                  </div>

                  {/* Video Previews */}
                  {feedbackVideos.length > 0 && (
                    <div className="space-y-1.5 mt-3 p-3 bg-noir-950 border border-noir-800 rounded">
                      {feedbackVideos.map((vidUrl, i) => (
                        <div key={i} className="flex items-center justify-between text-xs font-mono text-noir-300 p-2 bg-noir-900 border border-noir-800 rounded">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <Film size={14} className="text-gold-400 flex-shrink-0" />
                            <span className="truncate max-w-sm">{vidUrl.split('/').pop() || vidUrl}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveVideo(i);
                            }}
                            className="text-red-400 hover:text-red-300 p-1"
                            title="Remove Video"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Optional Fallback for URL input */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowUrlInputs(!showUrlInputs)}
                    className="text-[11px] text-noir-500 hover:text-gold-400 underline font-mono transition-colors"
                  >
                    {showUrlInputs ? "— Hide manual web link inputs" : "+ Or add photos/videos via direct web links"}
                  </button>

                  {showUrlInputs && (
                    <div className="mt-2.5 space-y-3 p-3 bg-noir-950/70 border border-noir-800/80 rounded">
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="Paste image URL (https://...)"
                          value={tempImageUrl}
                          onChange={(e) => setTempImageUrl(e.target.value)}
                          className="input-field flex-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddImage}
                          className="px-3 py-1.5 bg-noir-800 hover:bg-gold-500 text-noir-200 hover:text-noir-950 border border-noir-700 text-xs font-mono uppercase font-bold transition-colors"
                        >
                          Add Photo URL
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="Paste video URL (MP4 / video link)"
                          value={tempVideoUrl}
                          onChange={(e) => setTempVideoUrl(e.target.value)}
                          className="input-field flex-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddVideo}
                          className="px-3 py-1.5 bg-noir-800 hover:bg-gold-500 text-noir-200 hover:text-noir-950 border border-noir-700 text-xs font-mono uppercase font-bold transition-colors"
                        >
                          Add Video URL
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-4 border-t border-noir-800">
                  <button
                    type="button"
                    onClick={() => setShowFeedbackModal(false)}
                    className="btn-secondary flex-1 py-2.5 text-xs font-mono uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingFeedback}
                    className="btn-primary flex-1 py-2.5 text-xs font-mono uppercase font-bold"
                  >
                    {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Official Tax Invoice Document Modal */}
        <TaxInvoiceModal
          order={order}
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
        />

        {/* Cryptographic Authenticity Certificate Modal */}
        {order?.items?.[0] && (
          <AuthenticityCertificateModal
            isOpen={showCertModal}
            onClose={() => setShowCertModal(false)}
            product={{
              name: order.items[0].title || order.items[0].name || order.items[0].product?.name || 'LUXE Verified Piece',
              brand: order.items[0].brand || order.items[0].product?.brand || 'LUXE Heritage',
              _id: typeof order.items[0].product === 'string'
                ? order.items[0].product
                : (order.items[0].product?._id || order.items[0].product?.id || order.items[0].productId || 'VAULT-01'),
            }}
            variant={order.items[0].variant}
            orderNumber={order.orderNumber || (order._id ? order._id.slice(-8).toUpperCase() : '')}
          />
        )}

        {/* Customer Return & Exchange Request Modal */}
        <ReturnRequestModal
          order={order}
          isOpen={showReturnModal}
          onClose={() => setShowReturnModal(false)}
          onSuccess={(res) => {
            fetchOrder();
            fetchReturns();
            if (res?.returnRequest?.id) {
              setActiveReturnId(res.returnRequest.id);
              setShowReturnLabelModal(true);
            }
          }}
        />

        {/* Printable Return Shipping Label Modal */}
        <ReturnLabelModal
          returnId={activeReturnId}
          isOpen={showReturnLabelModal}
          onClose={() => setShowReturnLabelModal(false)}
        />
      </div>
    </div>
  );
}

