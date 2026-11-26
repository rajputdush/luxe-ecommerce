import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Star,
  Plus,
  Minus,
  ArrowLeft,
  Package,
  Truck,
  Shield,
  Video,
  Image as ImageIcon,
  CheckCircle2,
  Award,
  Zap,
  Cpu,
  Sparkles,
  Share2,
  Heart,
  ShieldCheck,
  Tag,
  Info,
  Layers,
  ChevronRight,
  BatteryCharging,
  Sliders,
  Check,
  CreditCard,
  RotateCcw,
  Camera,
  UploadCloud,
  X,
  Maximize2,
  Bell,
  MessageSquare,
  ThumbsUp,
  Filter,
  Flame,
  AlertTriangle,
} from 'lucide-react';
import api from '../utils/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { PageLoader } from '../components/Loaders';
import toast from 'react-hot-toast';
import APlusContent from '../components/APlusContent';
import ProductOffersCarousel from '../components/ProductOffersCarousel';
import OtherSellersDrawer from '../components/OtherSellersDrawer';
import DeliverySlaWidget from '../components/DeliverySlaWidget';
import FrequentlyBoughtTogether from '../components/FrequentlyBoughtTogether';
import ProductQA from '../components/ProductQA';
import ContactSellerModal from '../components/ContactSellerModal';
import InstantBuyModal from '../components/InstantBuyModal';
import AuthenticityCertificateModal from '../components/AuthenticityCertificateModal';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [comparisonProducts, setComparisonProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [isOffersDrawerOpen, setIsOffersDrawerOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState('Standard');
  const [protectionPlan, setProtectionPlan] = useState(false);
  const [activeChipAnswer, setActiveChipAnswer] = useState(null);
  const [contactSellerOpen, setContactSellerOpen] = useState(false);
  const [instantBuyOpen, setInstantBuyOpen] = useState(false);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [isPriceAlertSet, setIsPriceAlertSet] = useState(false);

  // Review states
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewImages, setReviewImages] = useState([]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [reviewVideos, setReviewVideos] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [activeMediaModal, setActiveMediaModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedRatingFilter, setSelectedRatingFilter] = useState(null);
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [isWaitlisted, setIsWaitlisted] = useState(false);

  const { addToCart } = useCart();
  const { user } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const wishlisted = isWishlisted(id);

  useEffect(() => {
    // Check waitlist and alert status
    api.get(`/alerts/status/${id}`)
      .then((res) => {
        setIsWaitlisted(res.data.isWaitlisted);
        setWaitlistCount(res.data.waitlistCount || 0);
      })
      .catch(() => {});
  }, [id, user]);

  useEffect(() => {
    setLoading(true);
    api.get(`/products/${id}`)
      .then(({ data }) => {
        setProduct(data);
        if (data.variants && data.variants.length > 0) {
          const firstVariant = data.variants[0];
          setSelectedVariant(firstVariant);
          setSelectedOffer(firstVariant.buyBoxOffer || firstVariant.offers?.[0] || null);
        }
        setLoading(false);

        // Fetch comparison / related products in same category
        if (data.category) {
          api.get(`/products?category=${encodeURIComponent(data.category)}&limit=6`)
            .then((res) => {
              const others = (res.data.products || []).filter(
                (p) => (p._id || p.id) !== (data._id || data.id)
              ).slice(0, 3);
              setComparisonProducts(others);
            })
            .catch(() => {});
        }
      })
      .catch(() => setLoading(false));
  }, [id]);

  // Handle direct navigation hash scrolling (e.g. #product-qa, #reviews)
  useEffect(() => {
    if (!loading && window.location.hash) {
      const targetId = window.location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  // Clamp quantity if available stock is lower than current selection
  useEffect(() => {
    const availableStock = typeof selectedOffer?.stock === 'number'
      ? selectedOffer.stock
      : typeof selectedVariant?.buyBoxOffer?.stock === 'number'
      ? selectedVariant.buyBoxOffer.stock
      : typeof selectedVariant?.inventory?.stock === 'number' && selectedVariant.inventory.stock > 0
      ? selectedVariant.inventory.stock
      : (typeof product?.stock === 'number' ? product.stock : 0);

    if (availableStock > 0 && qty > availableStock) {
      setQty(Math.max(1, availableStock));
    }
  }, [selectedOffer, selectedVariant, product, qty]);

  const handleVariantSelect = (variant) => {
    setSelectedVariant(variant);
    setSelectedOffer(variant.buyBoxOffer || variant.offers?.[0] || null);
  };

  const handleSelectOfferFromDrawer = (offer) => {
    setSelectedOffer(offer);
    setIsOffersDrawerOpen(false);
    toast.success(`Active offer switched to ${offer.sellerName} (₹${offer.basePrice.toFixed(2)})`);
  };

  const handleAddToCartWithOffer = (offer) => {
    if (!offer || (offer.stock ?? 0) <= 0) {
      toast.error('This seller offer is currently out of stock');
      return;
    }
    addToCart(product, qty, selectedVariant, offer);
    setIsOffersDrawerOpen(false);
    toast.success(`${product.name} from ${offer.sellerName} added to cart!`);
  };

  const handleAddToCart = () => {
    if (!isAvailable) {
      toast.error('This luxury piece is currently out of stock');
      return;
    }
    addToCart(product, qty, selectedVariant, selectedOffer);
    toast.success(`${product.name} added to cart!`);
  };

  const handleBuyNow = () => {
    if (!isAvailable) {
      toast.error('This luxury piece is currently out of stock');
      return;
    }
    setInstantBuyOpen(true);
  };

  const handleToggleAlert = async (typeOverride = null) => {
    if (!user) {
      toast.error('Please log in to join waitlists & track items', { icon: '🔒' });
      return;
    }
    const targetType = typeOverride || (isAvailable ? 'PRICE_DROP' : 'BACK_IN_STOCK');
    try {
      const res = await api.post('/alerts/subscribe', {
        productId: product.id || product._id,
        alertType: targetType,
        targetPrice: currentPrice,
      });
      if (res.data.success) {
        if (targetType === 'BACK_IN_STOCK') {
          setIsWaitlisted(res.data.isSubscribed);
          setWaitlistCount((prev) => (res.data.isSubscribed ? prev + 1 : Math.max(0, prev - 1)));
          toast.success(
            res.data.isSubscribed
              ? 'Added to priority restock waitlist! We will notify your email and alerts feed.'
              : 'Removed from restock waitlist',
            { icon: res.data.isSubscribed ? '🔔' : '🔕' }
          );
        } else {
          setIsPriceAlertSet(res.data.isSubscribed);
          toast.success(res.data.message);
        }
      }
    } catch {
      toast.error('Failed to update alert preference');
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Product link copied to clipboard!');
    }
  };

  const handleReviewPhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploadingMedia(true);
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.urls && data.urls.length > 0) {
        setReviewImages((prev) => [...prev, ...data.urls]);
        toast.success(`Attached ${data.urls.length} photo(s) from gallery!`);
      }
    } catch (err) {
      toast.error('Failed to upload image. Please try again.');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleRemoveReviewPhoto = (indexToRemove) => {
    setReviewImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAddVideo = (e) => {
    e.preventDefault();
    if (!videoUrlInput.trim()) return;
    setReviewVideos((prev) => [...prev, videoUrlInput.trim()]);
    setVideoUrlInput('');
    toast.success('Unboxing video attached!');
  };

  const handleRemoveVideo = (indexToRemove) => {
    setReviewVideos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleReviewVideoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.urls && data.urls.length > 0) {
        setReviewVideos((prev) => [...prev, ...data.urls]);
        toast.success(`Attached ${data.urls.length} video(s)!`);
      }
    } catch {
      toast.error('Failed to upload video');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleHelpfulVote = async (reviewId) => {
    try {
      setProduct((prev) => ({
        ...prev,
        reviews: (prev.reviews || []).map((r) =>
          (r._id === reviewId || r.id === reviewId)
            ? { ...r, helpfulCount: (r.helpfulCount || 0) + 1, hasVotedHelpful: true }
            : r
        ),
      }));
      await api.post(`/products/${id}/reviews/${reviewId}/helpful`);
      toast.success('Marked as helpful. Thank you!');
    } catch {
      // optimistic update is sufficient
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/products/${id}/reviews`, {
        rating: reviewRating,
        comment: reviewText,
        images: reviewImages,
        videos: reviewVideos,
      });
      setProduct(data);
      setReviewText('');
      setReviewRating(1);
      setReviewImages([]);
      setReviewVideos([]);
      toast.success('Review submitted successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!product) {
    return (
      <div className="min-h-screen pt-32 flex items-center justify-center">
        <div className="text-center">
          <p className="text-6xl mb-4">🔍</p>
          <p className="text-noir-300 text-xl">Product not found</p>
          <Link to="/products" className="btn-secondary mt-4 inline-block">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const currentPrice = selectedOffer
    ? selectedOffer.basePrice
    : (selectedVariant?.price || product.price);
  const originalPrice = selectedVariant?.originalPrice || product.originalPrice;

  // Dynamic stock resolution: resolves from currently selected seller offer, or primary variant Buy Box offer, or catalog stock
  const currentStock = typeof selectedOffer?.stock === 'number'
    ? selectedOffer.stock
    : typeof selectedVariant?.buyBoxOffer?.stock === 'number'
    ? selectedVariant.buyBoxOffer.stock
    : (typeof product.stock === 'number' ? product.stock : 0);

  const isAvailable = currentStock > 0;
  const isLowStock = isAvailable && currentStock <= 5;

  // Contextual A+ imagery & features based on category/brand
  const isTech = product.category === 'Electronics' || product.category === 'Sports';
  const heroImage = product.images?.[0] || 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1200';
  const macroImage = product.images?.[1] || product.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800';
  const lifestyleImage = product.images?.[2] || product.images?.[0] || 'https://images.unsplash.com/photo-1572536147248-ac59a8abfa4b?w=800';

  const promptChips = [
    {
      q: '✨ What materials are used in build?',
      a: 'Engineered with aerospace-grade structural alloy, anti-scratch sapphire elements, and hand-finished matte obsidian texture.',
    },
    {
      q: '✨ Is international warranty included?',
      a: 'Yes, every unit includes a 2-Year Complimentary Global Concierge Warranty and direct verified manufacturer service.',
    },
    {
      q: '✨ How fast is courier dispatch?',
      a: 'Orders confirmed before 4:00 PM are dispatched same-day in protective temperature-controlled courier packaging (2-3 business days delivery).',
    },
    {
      q: '✨ What is the unboxing experience?',
      a: 'Shipped in a signature LUXE rigid magnetic unboxing case with serialized certificate of authenticity and protective velvet sleeve.',
    },
  ];

  return (
    <div className="min-h-screen pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        
        {/* Breadcrumb & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-noir-400 font-mono mb-6 pb-4 border-b border-noir-800">
          <div className="flex items-center gap-2 truncate">
            <Link to="/" className="hover:text-gold-400 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/products" className="hover:text-gold-400 transition-colors">All Products</Link>
            <span>/</span>
            <Link to={`/products?category=${encodeURIComponent(product.category)}`} className="hover:text-gold-400 transition-colors">
              {product.category}
            </Link>
            <span>/</span>
            <span className="text-noir-200 truncate">{product.name}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => toggleWishlist(id, selectedVariant?.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 border text-xs font-mono transition-colors ${
                wishlisted
                  ? 'border-red-500/50 text-red-400 bg-red-500/10'
                  : 'border-noir-800 text-noir-400 hover:text-gold-400 hover:border-noir-700'
              }`}
            >
              <Heart size={13} className={wishlisted ? 'fill-red-400 text-red-400' : ''} />
              {wishlisted ? 'Wishlisted' : 'Add to Wishlist'}
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-noir-800 text-noir-400 hover:text-gold-400 hover:border-noir-700 text-xs font-mono transition-colors"
            >
              <Share2 size={13} />
              Share
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* TOP SECTION: 3-Column Luxury Amazon-Style Product Layout  */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-20">
          
          {/* Column 1: Image Gallery & AI Assistant Chips (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative aspect-square bg-noir-900 border border-noir-800 rounded-sm overflow-hidden group">
              <img
                src={product.images?.[activeImage] || heroImage}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=800';
                }}
              />
              <div className="absolute top-3 left-3 bg-noir-950/85 backdrop-blur-sm border border-noir-700 px-2.5 py-1 text-[11px] font-mono text-gold-400 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles size={11} /> High-Resolution Showcase
              </div>
              {discount > 0 && (
                <div className="absolute top-3 right-3 bg-gold-500 text-noir-950 font-mono text-xs font-bold px-2 py-1">
                  -{discount}% OFF
                </div>
              )}
            </div>

            {/* Thumbnail selector */}
            {product.images?.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-18 h-18 sm:w-20 sm:h-20 flex-shrink-0 border-2 overflow-hidden transition-all ${
                      i === activeImage
                        ? 'border-gold-500 shadow-md shadow-gold-500/10'
                        : 'border-noir-800 opacity-60 hover:opacity-100 hover:border-noir-600'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Interactive Prompt Chips ("Ask LUXE Concierge") */}
            <div className="p-4 bg-slate-50 dark:bg-noir-950/80 border border-slate-200 dark:border-noir-800 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-gold-400">
                <Sparkles size={14} className="text-amber-500" />
                <span>Concierge Quick Inquiries</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {promptChips.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveChipAnswer(activeChipAnswer === chip.a ? null : chip.a)}
                    className={`text-xs px-3 py-2 border rounded-lg text-left transition-all font-medium ${
                      activeChipAnswer === chip.a
                        ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-gold-300 font-bold shadow-sm'
                        : 'bg-white dark:bg-noir-900 border-slate-200 dark:border-noir-800 text-slate-700 dark:text-noir-300 hover:border-amber-400 hover:text-slate-900 shadow-sm'
                    }`}
                  >
                    {chip.q}
                  </button>
                ))}
              </div>

              {activeChipAnswer && (
                <div className="p-3 bg-white dark:bg-noir-900 border-l-4 border-amber-500 text-xs font-medium text-slate-700 dark:text-noir-300 leading-relaxed rounded-r-lg shadow-sm animate-fade-in">
                  <span className="text-amber-700 dark:text-gold-400 font-bold block mb-0.5">Concierge Answer:</span>
                  {activeChipAnswer}
                </div>
              )}
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-2.5 pt-2 text-center text-xs font-semibold text-slate-700 dark:text-noir-300">
              <button
                type="button"
                onClick={() => setCertModalOpen(true)}
                className="p-3 bg-white dark:bg-noir-900/60 hover:bg-amber-500/10 border border-slate-200 dark:border-noir-800 rounded-lg flex flex-col items-center gap-1.5 transition-all group cursor-pointer shadow-sm hover:border-amber-400"
                title="Inspect Serialized Authenticity Certificate"
              >
                <ShieldCheck size={18} className="text-amber-600 dark:text-gold-400 group-hover:scale-110 transition-transform" />
                <span className="group-hover:text-amber-700 dark:group-hover:text-gold-300">100% Authentic</span>
                <span className="text-xs text-amber-600 dark:text-gold-400 underline font-bold">Inspect Proof &rarr;</span>
              </button>
              <div className="p-3 bg-white dark:bg-noir-900/40 border border-slate-200 dark:border-noir-800 rounded-lg flex flex-col items-center gap-1.5 shadow-sm">
                <Truck size={18} className="text-amber-600 dark:text-gold-500" />
                <span>White-Glove Courier</span>
              </div>
              <div className="p-3 bg-white dark:bg-noir-900/40 border border-slate-200 dark:border-noir-800 rounded-lg flex flex-col items-center gap-1.5 shadow-sm">
                <RotateCcw size={18} className="text-amber-600 dark:text-gold-500" />
                <span>30-Day Privilege</span>
              </div>
            </div>
          </div>

          {/* Column 2: Product Specifications, Description & Highlights (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div>
              {/* Brand & Storefront Link */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold uppercase tracking-wider text-amber-700 dark:text-gold-400">
                  {product.brand}
                </span>
                {product.merchant && (
                  <span className="text-xs text-slate-600 dark:text-noir-400 font-semibold hover:text-amber-600 transition-colors">
                    Visit {product.merchant.businessName} Store →
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-noir-50 leading-snug mb-3">
                {product.name}
              </h1>

              {/* Rating & Bestseller tag */}
              <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-slate-200 dark:border-noir-800/70">
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-noir-900 px-2.5 py-1 rounded border border-slate-200 dark:border-noir-800 shadow-sm">
                  <span className="text-sm font-bold text-slate-900 dark:text-gold-400">
                    {Number(product.rating || 5).toFixed(1)}
                  </span>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={13}
                        className={
                          s <= Math.round(product.rating || 5)
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-slate-300 dark:text-noir-700'
                        }
                      />
                    ))}
                  </div>
                </div>
                <span className="text-xs sm:text-sm text-slate-600 dark:text-noir-300 font-medium">
                  {product.numReviews || 1} verified ratings
                </span>
                <span className="text-xs font-bold uppercase tracking-wide bg-amber-500/15 text-amber-800 dark:text-gold-400 border border-amber-500/30 px-2.5 py-1 rounded">
                  #1 in {product.category}
                </span>
              </div>
            </div>

            {/* Price Block */}
            <div className="space-y-1.5">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-noir-50 tracking-tight">
                  ₹{currentPrice.toFixed(2)}
                </span>
                {originalPrice && (
                  <>
                    <span className="text-lg text-slate-400 dark:text-noir-500 line-through font-semibold">
                      ₹{originalPrice.toFixed(2)}
                    </span>
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-1 rounded">
                      Save ₹{(originalPrice - currentPrice).toFixed(2)} ({discount}%)
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-noir-400 font-medium">
                Inclusive of all luxury taxes, duty clearance, and certificate packaging.
              </p>
            </div>

            {/* Unified Scrollable Bank Offers, Partner Promotions & "View All Offers" Modal */}
            <ProductOffersCarousel
              promotions={product.applicablePromotions}
              currentPrice={currentPrice}
            />

            {/* Variant / Finish Selector if variants exist */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-noir-300 flex items-center justify-between">
                  <span>Edition / Finish:</span>
                  <span className="text-amber-700 dark:text-gold-400 font-bold">{selectedVariant?.title || 'Selected'}</span>
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v) => (
                    <button
                      key={v.id || v._id}
                      type="button"
                      onClick={() => handleVariantSelect(v)}
                      className={`px-3.5 py-2 text-xs font-bold border rounded-lg transition-all ${
                        selectedVariant?.id === v.id || selectedVariant?._id === v._id
                          ? 'border-2 border-amber-500 bg-amber-50 dark:bg-gold-500/15 text-amber-800 dark:text-gold-300 shadow-sm'
                          : 'border border-slate-300 dark:border-noir-800 bg-white dark:bg-noir-900/60 text-slate-800 dark:text-noir-200 hover:border-slate-400'
                      }`}
                    >
                      {v.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Technical Specifications Table (Amazon-style) */}
            <div className="border border-slate-200 dark:border-noir-800 rounded-xl bg-white dark:bg-noir-950/60 overflow-hidden text-xs shadow-sm">
              <div className="px-4 py-2.5 bg-slate-100 dark:bg-noir-900 border-b border-slate-200 dark:border-noir-800 uppercase tracking-wider text-slate-800 dark:text-noir-200 font-bold flex items-center gap-1.5">
                <Sliders size={14} className="text-amber-600 dark:text-gold-500" /> Key Technical Specifications
              </div>
              <div className="divide-y divide-slate-100 dark:divide-noir-800/60">
                <div className="grid grid-cols-3 px-4 py-2.5">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Brand</span>
                  <span className="col-span-2 text-slate-900 dark:text-noir-100 font-semibold">{product.brand}</span>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Category</span>
                  <span className="col-span-2 text-slate-900 dark:text-noir-100 font-semibold">{product.category}</span>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5 items-center">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Store / Seller</span>
                  <div className="col-span-2 flex items-center justify-between">
                    <span className="text-slate-900 dark:text-noir-100 font-semibold">
                      {product.merchant?.businessName || 'LUXE Atelier Direct'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setContactSellerOpen(true)}
                      className="text-xs text-amber-600 dark:text-gold-400 hover:text-amber-700 underline font-bold flex items-center gap-1 transition-colors"
                    >
                      <MessageSquare size={12} /> Contact Seller
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Warranty</span>
                  <span className="col-span-2 text-amber-700 dark:text-gold-400 font-semibold">2-Year International LUXE Care</span>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Authenticity</span>
                  <span className="col-span-2 text-emerald-700 dark:text-green-400 font-semibold">Serialized & Guaranteed</span>
                </div>
              </div>
            </div>

            {/* "About This Item" Structured Bullets (Amazon signature) */}
            <div className="space-y-2.5 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-noir-100 flex items-center gap-1.5">
                <Info size={14} className="text-amber-600 dark:text-gold-500" /> About this item
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-noir-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-amber-600 dark:text-gold-500 mt-1 font-bold">•</span>
                  <span>
                    <strong className="text-slate-900 dark:text-noir-100 font-semibold">UNCOMPROMISING ARCHITECTURAL CRAFTSMANSHIP:</strong> Precision
                    milled components using high-grade materials for enduring durability and sensory luxury.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-600 dark:text-gold-500 mt-1 font-bold">•</span>
                  <span>
                    <strong className="text-slate-900 dark:text-noir-100 font-semibold">OPTIMIZED PERFORMANCE ARCHITECTURE:</strong> {product.description}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-600 dark:text-gold-500 mt-1 font-bold">•</span>
                  <span>
                    <strong className="text-slate-900 dark:text-noir-100 font-semibold">COMPREHENSIVE ALL-DAY ENDURANCE:</strong> Built to withstand
                    demanding professional daily use with intuitive tactile controls.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-600 dark:text-gold-500 mt-1 font-bold">•</span>
                  <span>
                    <strong className="text-slate-900 dark:text-noir-100 font-semibold">LUXE WHITE-GLOVE PRESENTATION:</strong> Delivered with individual
                    inspection seal, authenticity documentation, and magnetic storage enclosure.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 3: Sticky Buy Box & Cart Actions (3 Cols) */}
          <div className="lg:col-span-3">
            <div className="sticky top-28 p-5 border border-slate-200 dark:border-noir-700 bg-white dark:bg-noir-900/90 rounded-xl space-y-5 shadow-xl">
              
              {/* Buy Box Price */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-noir-400 block mb-1">Total Item Price</span>
                <span className="text-3xl font-extrabold text-slate-900 dark:text-gold-400">
                  ₹{(currentPrice * qty).toFixed(2)}
                </span>
              </div>

              {/* Dynamic Delivery SLA & Pincode Engine */}
              <DeliverySlaWidget
                fulfillmentType={
                  selectedOffer?.fulfillmentType ||
                  selectedVariant?.buyBoxOffer?.fulfillmentType ||
                  'WAREHOUSE'
                }
                itemPrice={currentPrice * qty}
              />

              {/* In Stock status */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    !isAvailable
                      ? 'bg-red-500'
                      : isLowStock
                      ? 'bg-amber-400 animate-ping'
                      : 'bg-emerald-500 animate-pulse'
                  }`} />
                  <span className={`text-sm font-bold tracking-wide ${
                    !isAvailable
                      ? 'text-red-500'
                      : isLowStock
                      ? 'text-amber-600'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}>
                    {!isAvailable
                      ? 'Currently Out of Stock'
                      : isLowStock
                      ? `Only ${currentStock} Left in Stock — Order Soon`
                      : 'In Stock — Ready to Dispatch'}
                  </span>
                </div>

                {/* Amazon-style High Urgency Banner */}
                {isLowStock && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center gap-2.5 shadow-sm">
                    <Flame size={18} className="text-amber-500 shrink-0 animate-bounce" />
                    <div className="text-xs">
                      <span className="font-bold text-amber-800 dark:text-amber-300 block">
                        {currentStock === 1
                          ? 'Only 1 left in stock — order soon.'
                          : `Only ${currentStock} left in stock — order soon.`}
                      </span>
                      <span className="text-xs text-amber-700 dark:text-amber-400 mt-0.5 block">
                        High demand piece • Secure allocation before it sells out
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Quantity selector */}
              {isAvailable && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-noir-300">Select Quantity:</label>
                    {currentStock <= 10 && (
                      <span className="text-xs font-medium text-slate-500 dark:text-noir-400">Max available: {currentStock}</span>
                    )}
                  </div>
                  <div className="flex items-center border border-slate-300 dark:border-noir-700 bg-slate-50 dark:bg-noir-950 rounded-lg">
                    <button
                      type="button"
                      disabled={qty <= 1}
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      className="px-3.5 py-2.5 text-slate-600 dark:text-noir-400 hover:text-amber-600 dark:hover:text-gold-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="flex-1 py-2.5 text-center text-sm font-bold text-slate-900 dark:text-noir-100">
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={qty >= currentStock}
                      onClick={() => setQty(Math.min(currentStock, qty + 1))}
                      className="px-3.5 py-2.5 text-slate-600 dark:text-noir-400 hover:text-amber-600 dark:hover:text-gold-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* Protection Plan Addon Checkbox */}
              <label className="flex items-start gap-3 p-3.5 bg-slate-50 dark:bg-noir-950/60 border border-slate-200 dark:border-noir-800 rounded-lg cursor-pointer hover:border-amber-400 transition-colors">
                <input
                  type="checkbox"
                  checked={protectionPlan}
                  onChange={(e) => setProtectionPlan(e.target.checked)}
                  className="mt-1 accent-amber-500"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 dark:text-noir-100 block">Add 2-Year LUXE Care+ Coverage</span>
                  <span className="text-slate-600 dark:text-noir-400 font-medium">Accidental damage & direct replacements for +₹29.00</span>
                </div>
              </label>

              {/* Action Buttons & Luxury Waitlist Engine */}
              <div className="space-y-3 pt-2">
                {isAvailable ? (
                  <>
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="w-full bg-[#ea580c] hover:bg-[#c2410c] text-white py-3.5 text-sm font-bold uppercase tracking-wider rounded-lg shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                    >
                      <ShoppingBag size={16} />
                      Add to Cart
                    </button>

                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="w-full py-3.5 bg-[#fb641b] hover:bg-[#d95410] text-white text-sm font-bold uppercase tracking-wider rounded-lg shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2"
                    >
                      Instant Buy Now
                    </button>

                    {/* Price Drop Tracker */}
                    <button
                      type="button"
                      onClick={() => handleToggleAlert('PRICE_DROP')}
                      className={`w-full py-2.5 border text-xs font-bold tracking-wider uppercase rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                        isPriceAlertSet
                          ? 'bg-amber-50 dark:bg-gold-500/10 border-amber-500 text-amber-700 dark:text-gold-400'
                          : 'border-slate-300 dark:border-noir-800 bg-white dark:bg-noir-900 text-slate-700 dark:text-noir-300 hover:border-slate-400'
                      }`}
                    >
                      <Bell size={14} className={isPriceAlertSet ? 'fill-amber-500 text-amber-500' : ''} />
                      {isPriceAlertSet ? 'Price Drop Watch Active ✓' : 'Track Price Drops'}
                    </button>
                  </>
                ) : (
                  /* Luxury Sold Out & Vault Waitlist Banner */
                  <div className="p-4 bg-noir-900 border border-amber-500/30 rounded space-y-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                        <Bell size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-mono uppercase font-bold tracking-wider text-amber-400">
                          Vault Waitlist • Piece Sold Out
                        </p>
                        <p className="text-[11px] text-noir-400 mt-0.5 leading-relaxed">
                          Awaiting authentic replenishment from verified luxury ateliers.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-noir-500 py-1 border-y border-noir-800">
                      <span>Restock Queue:</span>
                      <span className="text-gold-400 font-bold">
                        {waitlistCount > 0 ? `${waitlistCount} Clients Waitlisted` : 'First in Queue'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleAlert('BACK_IN_STOCK')}
                      className={`w-full py-3 text-xs font-mono uppercase font-bold tracking-wider flex items-center justify-center gap-2 rounded transition-all shadow-md ${
                        isWaitlisted
                          ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25'
                          : 'bg-gold-500 hover:bg-gold-400 text-noir-950 shadow-gold-500/10'
                      }`}
                    >
                      {isWaitlisted ? (
                        <>
                          <Check size={14} className="text-emerald-400" /> Waitlist Active (We&apos;ll Notify You)
                        </>
                      ) : (
                        <>
                          <Bell size={14} /> Join Priority Waitlist
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Other Sellers on LUXE (Compare Offers) */}
              {selectedVariant?.offers && selectedVariant.offers.length > 1 && (
                <div className="p-3.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-noir-300">
                      Other Sellers on LUXE ({selectedVariant.offers.length} offers)
                    </span>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 border border-emerald-200 dark:border-emerald-500/30 rounded">
                      Verified
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-noir-300 font-medium">
                    Compare offers from{' '}
                    <strong className="text-amber-700 dark:text-gold-400 font-bold">
                      ₹{Math.min(...selectedVariant.offers.map((o) => o.basePrice)).toFixed(2)}
                    </strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsOffersDrawerOpen(true)}
                    className="w-full py-2 text-xs uppercase tracking-wider text-amber-700 dark:text-gold-400 hover:text-white hover:bg-amber-600 border border-amber-400/80 rounded-md transition-all font-bold flex items-center justify-center gap-1.5"
                  >
                    Compare Sellers & Offers →
                  </button>
                </div>
              )}

              {/* Fulfillment Origin */}
              <div className="text-xs space-y-1.5 pt-3 border-t border-slate-200 dark:border-noir-800/80">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Ships from:</span>
                  <span className="text-slate-800 dark:text-noir-200 font-semibold">
                    {selectedOffer?.fulfillmentType === 'WAREHOUSE' ? 'LUXE Vault Express' : 'Merchant Direct Facility'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Sold by:</span>
                  <span className="text-amber-700 dark:text-gold-400 font-bold truncate max-w-[160px]">
                    {selectedOffer?.sellerName || product.merchant?.businessName || 'LUXE Official'}
                  </span>
                </div>
                {selectedOffer && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-noir-400 font-medium">Fulfillment:</span>
                    <span className="text-amber-700 dark:text-gold-400 font-bold uppercase">
                      {selectedOffer.fulfillmentType === 'WAREHOUSE' ? 'Luxe Express' : 'Merchant Direct'}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-noir-400 font-medium">Payments:</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Encrypted 256-bit</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Amazon-Style "Frequently Bought Together" & Bundle Builder */}
        <FrequentlyBoughtTogether
          mainProduct={product}
          mainOffer={selectedOffer}
          mainVariant={selectedVariant}
          complementaryProducts={comparisonProducts}
          onAddToCart={addToCart}
        />

        {/* Dynamic Modular A+ Content (JSON Page Builder) */}
        {product.richContent && product.richContent.length > 0 && (
          <APlusContent richContent={product.richContent} />
        )}

        {/* ======================================================== */}
        {/* PRODUCT COMPARISON MATRIX: "Compare with Similar Items"   */}
        {/* ======================================================== */}
        {comparisonProducts.length > 0 && (
          <section className="mb-24 pt-12 border-t border-noir-800">
            <div className="max-w-2xl mb-8">
              <span className="text-xs font-bold tracking-wider uppercase text-amber-700 dark:text-gold-400 bg-amber-50 dark:bg-gold-500/10 border border-amber-300 dark:border-gold-500/30 px-2.5 py-1 rounded inline-block mb-2">
                Comparative Matrix
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-noir-50 tracking-tight">
                Compare which model is right for you
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-noir-400 mt-1">
                Side-by-side comparison with other verified collection models in {product.category}.
              </p>
            </div>

            <div className="overflow-x-auto pb-4">
              <table className="w-full text-left border-collapse border border-slate-200 dark:border-noir-800 bg-white dark:bg-noir-950/70 text-xs sm:text-sm font-sans rounded-xl shadow-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-noir-800 bg-slate-100 dark:bg-noir-900">
                    <th className="p-4 w-48 text-slate-700 dark:text-noir-400 uppercase tracking-wider font-bold text-xs">
                      Feature
                    </th>
                    {/* Current Product Column (Highlighted) */}
                    <th className="p-4 w-64 border-x-2 border-amber-500/60 bg-amber-50 dark:bg-gold-500/10 text-center">
                      <span className="text-xs uppercase tracking-wider text-amber-800 dark:text-gold-400 block mb-2 font-bold">
                        ★ You are viewing
                      </span>
                      <div className="w-24 h-24 mx-auto mb-3 border-2 border-amber-500/60 rounded-lg overflow-hidden shadow-sm">
                        <img src={heroImage} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-sm text-slate-900 dark:text-noir-100 font-bold truncate mb-1">{product.name}</p>
                      <p className="text-base font-extrabold text-slate-900 dark:text-gold-400 mb-2">₹{currentPrice.toFixed(2)}</p>
                    </th>

                    {/* Comparison Products */}
                    {comparisonProducts.map((p) => (
                      <th key={p._id || p.id} className="p-4 w-60 border-l border-slate-200 dark:border-noir-800 text-center bg-white dark:bg-transparent">
                        <div className="w-24 h-24 mx-auto mb-3 border border-slate-200 dark:border-noir-800 rounded-lg overflow-hidden shadow-sm">
                          <img
                            src={p.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=300'}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-sm text-slate-800 dark:text-noir-200 font-bold truncate mb-1">{p.name}</p>
                        <p className="text-sm font-bold text-slate-900 dark:text-noir-100 mb-2">₹{p.price.toFixed(2)}</p>
                        <Link
                          to={`/products/${p._id || p.id}`}
                          className="inline-block px-4 py-1.5 bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold uppercase tracking-wider rounded transition-colors shadow-sm"
                        >
                          View Details
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-noir-800/80">
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-noir-900/40">
                    <td className="p-4 text-slate-800 dark:text-noir-300 font-bold text-xs sm:text-sm">Customer Rating</td>
                    <td className="p-4 border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-center text-slate-900 dark:text-gold-200 font-bold text-xs sm:text-sm">
                      ★ {Number(product.rating || 5).toFixed(1)} ({product.numReviews || 1} reviews)
                    </td>
                    {comparisonProducts.map((p) => (
                      <td key={p._id || p.id} className="p-4 border-l border-slate-200 dark:border-noir-800 text-center text-slate-700 dark:text-noir-300 font-medium text-xs sm:text-sm">
                        ★ {Number(p.rating || 4.8).toFixed(1)} ({p.numReviews || 12} reviews)
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-noir-900/40">
                    <td className="p-4 text-slate-800 dark:text-noir-300 font-bold text-xs sm:text-sm">Brand & Series</td>
                    <td className="p-4 border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-center text-slate-900 dark:text-noir-200 font-bold text-xs sm:text-sm">
                      {product.brand} (Flagship)
                    </td>
                    {comparisonProducts.map((p) => (
                      <td key={p._id || p.id} className="p-4 border-l border-slate-200 dark:border-noir-800 text-center text-slate-700 dark:text-noir-300 font-medium text-xs sm:text-sm">
                        {p.brand}
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-noir-900/40">
                    <td className="p-4 text-slate-800 dark:text-noir-300 font-bold text-xs sm:text-sm">Chassis Metallurgy</td>
                    <td className="p-4 border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-center text-slate-900 dark:text-gold-200 font-bold text-xs sm:text-sm">
                      Cold-Forged Titanium Alloy
                    </td>
                    {comparisonProducts.map((p) => (
                      <td key={p._id || p.id} className="p-4 border-l border-slate-200 dark:border-noir-800 text-center text-slate-700 dark:text-noir-300 font-medium text-xs sm:text-sm">
                        Matte Obsidian Composite
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-noir-900/40">
                    <td className="p-4 text-slate-800 dark:text-noir-300 font-bold text-xs sm:text-sm">Acoustic / Sensor Engine</td>
                    <td className="p-4 border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-center text-slate-900 dark:text-noir-200 font-bold text-xs sm:text-sm">
                      Next-Gen Dual Processor
                    </td>
                    {comparisonProducts.map((p) => (
                      <td key={p._id || p.id} className="p-4 border-l border-slate-200 dark:border-noir-800 text-center text-slate-700 dark:text-noir-300 font-medium text-xs sm:text-sm">
                        Precision Dynamic Drivers
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-noir-900/40">
                    <td className="p-4 text-slate-800 dark:text-noir-300 font-bold text-xs sm:text-sm">Warranty Support</td>
                    <td className="p-4 border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-center text-emerald-700 dark:text-green-400 font-bold text-xs sm:text-sm">
                      2 Years Global Concierge
                    </td>
                    {comparisonProducts.map((p) => (
                      <td key={p._id || p.id} className="p-4 border-l border-slate-200 dark:border-noir-800 text-center text-slate-700 dark:text-noir-300 font-medium text-xs sm:text-sm">
                        1 Year Manufacturer
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-noir-900/40">
                    <td className="p-4 text-slate-800 dark:text-noir-300 font-bold text-xs sm:text-sm">White-Glove Dispatch</td>
                    <td className="p-4 border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-center text-slate-900 dark:text-gold-200 font-bold text-xs sm:text-sm">
                      Available Tomorrow
                    </td>
                    {comparisonProducts.map((p) => (
                      <td key={p._id || p.id} className="p-4 border-l border-slate-200 dark:border-noir-800 text-center text-slate-700 dark:text-noir-300 font-medium text-xs sm:text-sm">
                        2-3 Business Days
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ======================================================== */}
        {/* PRODUCT QUESTIONS & ANSWERS (Community Knowledge Base)    */}
        {/* ======================================================== */}
        <ProductQA
          productId={product.id || product._id}
          productName={product.name}
        />

        {/* ======================================================== */}
        {/* CUSTOMER REVIEWS & UNBOXING GALLERY                       */}
        {/* ======================================================== */}
        <section id="reviews" className="border-t border-noir-800 pt-16">
          <div className="mb-10">
            <span className="text-xs font-mono tracking-[0.25em] uppercase text-gold-500 block mb-1">
              Verified Feedback
            </span>
            <h2 className="section-title mb-6">Customer Reviews & Unboxing Media</h2>

            {/* Rating Breakdown & Star Distribution Histogram */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-noir-900/80 border border-noir-800 p-6 rounded-lg items-center">
              {/* Overall Score */}
              <div className="flex flex-col items-center justify-center text-center p-4 border-b md:border-b-0 md:border-r border-noir-800">
                <span className="text-4xl font-display text-gold-400 font-bold mb-1">
                  {Number(product.rating || 5).toFixed(1)}
                </span>
                <div className="flex gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={18}
                      className={
                        s <= Math.round(product.rating || 5)
                          ? 'fill-gold-500 text-gold-500'
                          : 'text-noir-700'
                      }
                    />
                  ))}
                </div>
                <span className="text-xs font-mono text-noir-400">
                  Based on {product.reviews?.length || product.numReviews || 1} client reviews
                </span>
                <span className="text-[10px] font-mono text-emerald-400 mt-1 flex items-center gap-1 font-bold">
                  <CheckCircle2 size={12} /> 100% Verified Luxury Buyers
                </span>
              </div>

              {/* Star Rating Distribution Histogram */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-noir-400 mb-1">
                  <span>Rating Breakdown</span>
                  {selectedRatingFilter && (
                    <button
                      type="button"
                      onClick={() => setSelectedRatingFilter(null)}
                      className="text-gold-400 hover:text-gold-300 underline font-bold"
                    >
                      Clear Filter ({selectedRatingFilter}★)
                    </button>
                  )}
                </div>

                {[5, 4, 3, 2, 1].map((stars) => {
                  const totalR = product.reviews?.length || 0;
                  const count = (product.reviews || []).filter((r) => r.rating === stars).length;
                  const percent = totalR > 0 ? Math.round((count / totalR) * 100) : 0;
                  const isFiltered = selectedRatingFilter === stars;

                  return (
                    <button
                      key={stars}
                      type="button"
                      onClick={() => setSelectedRatingFilter(isFiltered ? null : stars)}
                      className={`w-full flex items-center gap-3 text-xs font-mono p-1 rounded transition-colors group cursor-pointer ${
                        isFiltered
                          ? 'bg-gold-500/15 text-gold-300 font-bold'
                          : 'hover:bg-noir-950 text-noir-300'
                      }`}
                      title={`Click to filter by ${stars} stars`}
                    >
                      <span className="w-12 text-left font-bold flex items-center gap-1">
                        {stars} <Star size={11} className="fill-current text-gold-500 inline" />
                      </span>
                      <div className="flex-1 h-2.5 bg-noir-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-gold-500 to-gold-400 transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="w-14 text-right text-[11px] text-noir-400 group-hover:text-gold-400">
                        {count} ({percent}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Customer Photos & Unboxing Reel (Amazon/Flipkart Signature) */}
          {(() => {
            const customerMedia =
              product.reviews?.flatMap((r) =>
                (r.images || []).map((img) => ({
                  url: img,
                  reviewer: r.name,
                  rating: r.rating,
                }))
              ) || [];

            if (customerMedia.length === 0) return null;

            return (
              <div className="mb-10 p-5 bg-noir-950/70 border border-noir-800 rounded">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-noir-200 font-bold flex items-center gap-2">
                    <Camera size={14} className="text-gold-400" /> Customer Unboxing Media & Gallery ({customerMedia.length})
                  </h3>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/20">
                    ✓ Verified Client Photos
                  </span>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
                  {customerMedia.map((m, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveMediaModal(m.url)}
                      className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 rounded border border-noir-700 overflow-hidden group hover:border-gold-500 transition-all relative"
                    >
                      <img
                        src={m.url}
                        alt={`Customer upload ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-noir-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-gold-400">
                        <Maximize2 size={16} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Write Review Form */}
          {user ? (
            <form onSubmit={handleReview} className="card p-6 mb-12 max-w-xl space-y-4">
              <div className="flex items-center justify-between border-b border-noir-800 pb-3">
                <h3 className="text-xs font-mono uppercase tracking-widest text-noir-200 font-bold flex items-center gap-2">
                  <Star size={14} className="text-gold-500" /> Review & Client Feedback
                </h3>
                <span className="text-[10px] font-mono text-noir-500">
                  {product.name}
                </span>
              </div>
              
              {/* Star Rating (Initial default: 1 Star) */}
              <div>
                <label className="text-xs font-mono text-noir-400 block mb-1.5 uppercase tracking-wider">
                  Overall Rating *
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewRating(s)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star
                          size={24}
                          className={`transition-colors cursor-pointer ${
                            s <= reviewRating
                              ? 'fill-gold-500 text-gold-500'
                              : 'text-noir-700 hover:text-gold-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono text-gold-400 font-bold">
                    {reviewRating} of 5 Stars
                  </span>
                </div>
              </div>

              {/* Feedback Textarea */}
              <div>
                <label className="text-xs font-mono text-noir-400 block mb-1.5 uppercase tracking-wider">
                  Written Feedback *
                </label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Tell other shoppers and the seller about delivery speed, product build quality, and packaging..."
                  rows={4}
                  required
                  className="input-field resize-none text-xs w-full"
                />
              </div>

              {/* Photo Upload from Gallery / Device / Camera */}
              <div className="space-y-2 pt-1 border-t border-noir-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono text-noir-300 flex items-center gap-1.5 uppercase tracking-wider">
                    <Camera size={13} className="text-gold-400" /> Product & Packaging Photos
                  </label>
                  <span className="text-[10px] font-mono text-noir-500">
                    {reviewImages.length} Attached
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Gallery File Upload */}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-noir-800 hover:bg-noir-700 text-gold-400 border border-noir-700 hover:border-gold-500 text-xs font-mono uppercase tracking-wider transition-colors rounded-sm">
                    <UploadCloud size={13} />
                    <span>{uploadingMedia ? 'Uploading...' : 'Choose Photos'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingMedia}
                      onChange={handleReviewPhotoUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Direct Camera Snap for Phone/Tablet */}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-noir-800 hover:bg-noir-700 text-gold-400 border border-noir-700 hover:border-gold-500 text-xs font-mono uppercase tracking-wider transition-colors rounded-sm">
                    <Camera size={13} />
                    <span>Snap Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={uploadingMedia}
                      onChange={handleReviewPhotoUpload}
                      className="hidden"
                    />
                  </label>

                  <span className="text-[10px] font-mono text-noir-500 ml-1">
                    PNG, JPG, WebP up to 10MB
                  </span>
                </div>

                {/* Attached Photo Thumbnails */}
                {reviewImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {reviewImages.map((img, idx) => (
                      <div key={idx} className="relative w-16 h-16 rounded border border-noir-700 overflow-hidden group">
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveReviewPhoto(idx)}
                          className="absolute top-1 right-1 bg-noir-950/80 hover:bg-red-500 text-noir-200 hover:text-white p-0.5 rounded-full transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Unboxing Video Links & Direct Video Upload */}
              <div className="space-y-2 pt-2 border-t border-noir-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono text-noir-300 flex items-center gap-1.5 uppercase tracking-wider">
                    <Video size={13} className="text-gold-400" /> Unboxing / Review Videos (Optional)
                  </label>
                  <span className="text-[10px] font-mono text-noir-500">
                    {reviewVideos.length} Attached
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {/* Direct Video File / Camera Record */}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-noir-800 hover:bg-noir-700 text-gold-400 border border-noir-700 hover:border-gold-500 text-xs font-mono uppercase tracking-wider transition-colors rounded-sm">
                    <Video size={13} />
                    <span>Upload Video File</span>
                    <input
                      type="file"
                      accept="video/*"
                      capture="environment"
                      disabled={uploadingMedia}
                      onChange={handleReviewVideoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Video URL Fallback */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="url"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="Or paste video URL (YouTube, MP4 link)..."
                    className="flex-1 bg-noir-900 border border-noir-700 px-3 py-1.5 text-xs font-mono text-noir-100 placeholder-noir-600 focus:border-gold-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddVideo}
                    className="px-3 py-1.5 bg-noir-800 hover:bg-noir-700 text-gold-400 border border-noir-700 hover:border-gold-500 text-xs font-mono uppercase tracking-wider transition-colors font-bold"
                  >
                    Add URL
                  </button>
                </div>

                {/* Attached Video Chips */}
                {reviewVideos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {reviewVideos.map((vid, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 bg-noir-900 border border-noir-700 px-2.5 py-1 text-xs font-mono text-noir-300 rounded">
                        <Video size={12} className="text-gold-400" />
                        <span className="truncate max-w-[200px]">{vid}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveVideo(idx)}
                          className="text-noir-500 hover:text-red-400 ml-1"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-noir-800 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || !reviewText.trim()}
                  className="btn-primary text-xs font-mono uppercase font-bold py-2.5 px-8 disabled:opacity-50"
                >
                  {submitting ? 'Submitting Review...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          ) : (
            <div className="card p-6 mb-12 max-w-xl text-center">
              <p className="text-xs font-mono text-noir-400 mb-3">Sign in to publish verified client review</p>
              <Link to="/login" className="btn-secondary text-xs font-mono uppercase py-2 px-6 inline-block">
                Sign In to Account
              </Link>
            </div>
          )}

          {/* Filter Status Badge */}
          {selectedRatingFilter && (
            <div className="mb-4 flex items-center justify-between bg-gold-500/10 border border-gold-500/30 px-4 py-2 rounded text-xs font-mono">
              <span className="text-gold-300 font-bold flex items-center gap-1.5">
                <Filter size={13} /> Showing reviews rated {selectedRatingFilter} Stars
              </span>
              <button
                onClick={() => setSelectedRatingFilter(null)}
                className="text-gold-400 hover:text-white underline text-[11px]"
              >
                Clear Filter
              </button>
            </div>
          )}

          {/* Reviews List with Photos & Video attachments */}
          {(() => {
            const list = selectedRatingFilter
              ? (product.reviews || []).filter((r) => r.rating === selectedRatingFilter)
              : (product.reviews || []);

            if (list.length === 0) {
              return (
                <div className="card p-8 text-center text-xs font-mono text-noir-400">
                  {selectedRatingFilter
                    ? `No ${selectedRatingFilter}-star reviews found. Clear filter to view all.`
                    : 'No client reviews yet. Be the first to review!'}
                </div>
              );
            }

            return (
              <div className="space-y-6 max-w-3xl">
                {list.map((review) => (
                  <div key={review._id || review.id} className="card p-6 border-noir-800/80 bg-noir-900/40 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-xs font-bold font-mono text-gold-400">
                          {review.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-noir-100 font-mono block">
                            {review.name}
                          </span>
                          {review.isVerifiedPurchase ? (
                            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 font-bold">
                              <CheckCircle2 size={11} className="text-emerald-400" /> Verified Luxury Purchase
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-noir-500">
                              Community Reviewer
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={12}
                            className={s <= review.rating ? 'fill-gold-500 text-gold-500' : 'text-noir-700'}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-noir-300 text-xs sm:text-sm leading-relaxed font-sans">{review.comment}</p>

                    {/* Customer Uploaded Photos */}
                    {review.images && review.images.length > 0 && (
                      <div className="flex gap-2.5 pt-1 overflow-x-auto pb-1">
                        {review.images.map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveMediaModal(img)}
                            className="group relative rounded overflow-hidden border border-noir-700 hover:border-gold-500 transition-all flex-shrink-0 cursor-pointer"
                          >
                            <img
                              src={img}
                              alt={`Review ${idx + 1}`}
                              className="w-18 h-18 sm:w-20 sm:h-20 object-cover"
                            />
                            <span className="absolute bottom-0 right-0 bg-noir-950/80 p-0.5 text-gold-400">
                              <ImageIcon size={10} />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Customer Uploaded Videos */}
                    {review.videos && review.videos.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {review.videos.map((vid, idx) => (
                          <a
                            key={idx}
                            href={vid}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-noir-950 hover:bg-noir-800 text-xs text-gold-400 hover:text-gold-300 border border-noir-800 rounded font-mono transition-colors"
                          >
                            <Video size={13} className="text-gold-500" />
                            <span>Watch Unboxing Video #{idx + 1}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Bottom Metadata & Helpful Upvote Button */}
                    <div className="flex items-center justify-between pt-3 border-t border-noir-800/60 text-xs font-mono">
                      <p className="text-[10px] text-noir-500">
                        Reviewed on {new Date(review.createdAt).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleHelpfulVote(review._id || review.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-noir-950 hover:bg-noir-800 border border-noir-800 hover:border-gold-500/50 text-[11px] font-mono text-noir-400 hover:text-gold-300 transition-colors cursor-pointer"
                        title="Mark review as helpful"
                      >
                        <ThumbsUp size={11} className={review.hasVotedHelpful ? 'text-gold-400 fill-current' : 'text-noir-500'} />
                        <span>Helpful ({review.helpfulCount || 0})</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </section>

        {/* Other Sellers Slide-Over Drawer */}
        <OtherSellersDrawer
          isOpen={isOffersDrawerOpen}
          onClose={() => setIsOffersDrawerOpen(false)}
          productName={product.name}
          variantTitle={selectedVariant?.title}
          offers={selectedVariant?.offers || []}
          activeOfferId={selectedOffer?.id}
          onSelectOffer={handleSelectOfferFromDrawer}
          onAddToCartWithOffer={handleAddToCartWithOffer}
        />

        {/* Customer Photo Lightbox Modal */}
        {activeMediaModal && (
          <div
            className="fixed inset-0 z-50 bg-noir-950/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setActiveMediaModal(null)}
          >
            <div
              className="relative max-w-4xl max-h-[90vh] bg-noir-900 border border-noir-700 rounded overflow-hidden p-2 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActiveMediaModal(null)}
                className="absolute top-3 right-3 bg-noir-950/80 hover:bg-noir-800 text-noir-300 hover:text-white p-2 rounded-full z-10 transition-colors"
              >
                <X size={20} />
              </button>
              <img
                src={activeMediaModal}
                alt="Customer unboxing photo"
                className="w-auto h-auto max-h-[80vh] max-w-full object-contain mx-auto rounded"
              />
              <div className="p-3 text-center text-xs font-mono text-noir-400">
                Verified Client Unboxing Photo • LUXE Authenticity Guarantee
              </div>
            </div>
          </div>
        )}

        {/* 1-Click Vault Instant Buy Modal */}
        <InstantBuyModal
          isOpen={instantBuyOpen}
          onClose={() => setInstantBuyOpen(false)}
          product={product}
          variant={selectedVariant}
          offer={selectedOffer}
          qty={qty}
        />

        {/* Cryptographic Authenticity Certificate Modal */}
        <AuthenticityCertificateModal
          isOpen={certModalOpen}
          onClose={() => setCertModalOpen(false)}
          product={product}
          variant={selectedVariant}
        />

        {/* Contact Seller Modal */}
        <ContactSellerModal
          merchantId={selectedOffer?.sellerId || product.merchantId}
          merchantName={selectedOffer?.sellerName || product.merchant?.businessName || 'LUXE Verified Merchant'}
          productId={product.id || product._id}
          productName={product.name}
          isOpen={contactSellerOpen}
          onClose={() => setContactSellerOpen(false)}
        />

      </div>
    </div>
  );
}
