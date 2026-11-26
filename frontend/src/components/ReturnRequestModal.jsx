import { useState, useRef } from 'react';
import {
  X,
  RotateCcw,
  Wallet,
  CreditCard,
  RefreshCw,
  Camera,
  Film,
  UploadCloud,
  CheckCircle2,
  Trash2,
  Loader2,
  Truck,
  ArrowRight,
  Plus,
  Play,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const RETURN_REASONS = [
  'Wrong Size / Does Not Fit',
  'Item Damaged / Defective',
  'Item Does Not Match Description / Photos',
  'Changed Mind / Quality Not as Expected',
  'Arrived Later Than Promised',
  'Missing Parts or Accessories',
  'Other',
];

export default function ReturnRequestModal({ order, isOpen, onClose, onSuccess }) {
  if (!isOpen || !order) return null;

  const [selectedItems, setSelectedItems] = useState(() =>
    (order.items || []).map((i) => ({
      orderItemId: i.id || i._id,
      selected: true,
      quantity: i.quantity || 1,
      maxQty: i.quantity || 1,
      price: i.price,
      name: i.name,
      image: i.image,
    }))
  );

  const [returnType, setReturnType] = useState('REFUND_WALLET');
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [details, setDetails] = useState('');
  
  // Media attachments
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingVideos, setUploadingVideos] = useState(false);
  
  // Fallback URL input toggle
  const [showUrlInputs, setShowUrlInputs] = useState(false);
  const [tempPhotoUrl, setTempPhotoUrl] = useState('');
  const [tempVideoUrl, setTempVideoUrl] = useState('');
  
  const [submitting, setSubmitting] = useState(false);

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const toggleItem = (itemId) => {
    setSelectedItems((prev) =>
      prev.map((item) =>
        item.orderItemId === itemId ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const updateQuantity = (itemId, qty) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.orderItemId === itemId) {
          const validQty = Math.max(1, Math.min(item.maxQty, parseInt(qty, 10) || 1));
          return { ...item, quantity: validQty };
        }
        return item;
      })
    );
  };

  // Direct Phone Photo File Upload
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
        setPhotos((prev) => [...prev, ...data.urls]);
        toast.success(`Attached ${data.urls.length} photo(s) from phone/device`);
      }
    } catch (err) {
      console.warn('Upload fallback to local FileReader:', err);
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
      setPhotos((prev) => [...prev, ...dataUrls]);
      toast.success(`Attached ${files.length} photo(s)`);
    } finally {
      setUploadingPhotos(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // Direct Phone Video File Upload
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
        setVideos((prev) => [...prev, ...data.urls]);
        toast.success(`Attached phone video proof!`);
      }
    } catch (err) {
      console.warn('Upload fallback to local FileReader:', err);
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
      setVideos((prev) => [...prev, ...dataUrls]);
      toast.success(`Attached video clip`);
    } finally {
      setUploadingVideos(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleAddPhotoUrl = () => {
    if (tempPhotoUrl.trim()) {
      setPhotos((prev) => [...prev, tempPhotoUrl.trim()]);
      setTempPhotoUrl('');
    }
  };

  const handleAddVideoUrl = () => {
    if (tempVideoUrl.trim()) {
      setVideos((prev) => [...prev, tempVideoUrl.trim()]);
      setTempVideoUrl('');
    }
  };

  const removePhoto = (index) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const removeVideo = (index) => {
    setVideos((prev) => prev.filter((_, i) => i !== index));
  };

  const activeReturnItems = selectedItems.filter((i) => i.selected);
  const refundTotal = activeReturnItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeReturnItems.length === 0) {
      toast.error('Please select at least one item to return');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        reason,
        details,
        returnType,
        items: activeReturnItems.map((i) => ({
          orderItemId: i.orderItemId,
          quantity: i.quantity,
        })),
        photos,
        videos,
        pickupAddress: order.shippingAddress,
      };

      const { data } = await api.post(`/returns/orders/${order.id}`, payload);
      toast.success('Return request initiated successfully!');
      if (onSuccess) onSuccess(data);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit return request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-noir-900 border border-noir-700 shadow-2xl rounded-sm my-8 text-left max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-noir-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
              <RotateCcw size={16} />
            </div>
            <div>
              <h3 className="font-display text-base uppercase tracking-wider text-noir-100 font-bold">
                Initiate Return & Exchange
              </h3>
              <p className="text-xs font-mono text-noir-400">
                Order #{order.orderNumber} &bull; Delivered
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-noir-500 hover:text-noir-200 transition-colors p-1"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Step 1: Select Items */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-2">
              1. Select Items to Return
            </label>
            <div className="space-y-2 border border-noir-800 rounded divide-y divide-noir-800/60 bg-noir-950/40 p-2">
              {selectedItems.map((item) => (
                <div
                  key={item.orderItemId}
                  className={`flex items-center justify-between p-2.5 transition-colors rounded ${
                    item.selected ? 'bg-gold-500/5' : 'opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => toggleItem(item.orderItemId)}
                      className="accent-gold-500 w-4 h-4 cursor-pointer"
                    />
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 object-cover border border-noir-800 rounded bg-noir-900"
                    />
                    <div>
                      <p className="text-xs font-sans font-semibold text-noir-200 line-clamp-1">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-mono text-gold-400">
                        ₹{item.price.toFixed(2)} each
                      </p>
                    </div>
                  </div>

                  {item.selected && item.maxQty > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-noir-500">Qty:</span>
                      <select
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.orderItemId, e.target.value)}
                        className="bg-noir-900 border border-noir-700 text-xs text-noir-200 px-2 py-1 rounded font-mono"
                      >
                        {Array.from({ length: item.maxQty }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Return & Refund Resolution Option */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-2">
              2. Choose Return Resolution
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setReturnType('REFUND_WALLET')}
                className={`p-3 text-left border rounded transition-all flex flex-col justify-between ${
                  returnType === 'REFUND_WALLET'
                    ? 'border-gold-500 bg-gold-500/10 text-gold-300'
                    : 'border-noir-800 bg-noir-900 text-noir-400 hover:border-noir-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Wallet size={16} className={returnType === 'REFUND_WALLET' ? 'text-gold-400' : 'text-noir-500'} />
                  <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-gold-500/20 text-gold-400">
                    Instant
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-noir-100">LUXE Store Credit</p>
                  <p className="text-[10px] text-noir-400 mt-0.5 leading-tight">
                    Instant refund to your wallet. Ready for immediate use.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setReturnType('REFUND_ORIGINAL')}
                className={`p-3 text-left border rounded transition-all flex flex-col justify-between ${
                  returnType === 'REFUND_ORIGINAL'
                    ? 'border-gold-500 bg-gold-500/10 text-gold-300'
                    : 'border-noir-800 bg-noir-900 text-noir-400 hover:border-noir-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <CreditCard size={16} className={returnType === 'REFUND_ORIGINAL' ? 'text-gold-400' : 'text-noir-500'} />
                  <span className="text-[9px] font-mono text-noir-500">3-5 Days</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-noir-100">Original Payment</p>
                  <p className="text-[10px] text-noir-400 mt-0.5 leading-tight">
                    Reversed back to original credit card upon inspection.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setReturnType('EXCHANGE')}
                className={`p-3 text-left border rounded transition-all flex flex-col justify-between ${
                  returnType === 'EXCHANGE'
                    ? 'border-gold-500 bg-gold-500/10 text-gold-300'
                    : 'border-noir-800 bg-noir-900 text-noir-400 hover:border-noir-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <RefreshCw size={16} className={returnType === 'EXCHANGE' ? 'text-gold-400' : 'text-noir-500'} />
                  <span className="text-[9px] font-mono text-noir-500">Free Repl.</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-noir-100">Size / Replacement</p>
                  <p className="text-[10px] text-noir-400 mt-0.5 leading-tight">
                    Merchant will dispatch a brand-new replacement unit.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Step 3: Reason & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1.5">
                3. Reason for Return *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-noir-950 border border-noir-700 rounded px-3 py-2 text-xs text-noir-200 focus:border-gold-500 outline-none"
              >
                {RETURN_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1.5">
                Estimated Refund Total
              </label>
              <div className="bg-noir-950 border border-noir-800 rounded px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-mono text-noir-400">
                  {activeReturnItems.length} item(s) selected:
                </span>
                <span className="text-sm font-mono font-bold text-gold-400">
                  ₹{refundTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Additional details */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-noir-400 mb-1.5">
              Additional Details / Defect Description (Optional)
            </label>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Sleeves are 2 inches too long, or ceramic surface arrived with hairline crack..."
              className="w-full bg-noir-950 border border-noir-700 rounded p-2.5 text-xs text-noir-200 focus:border-gold-500 outline-none placeholder:text-noir-600"
            />
          </div>

          {/* Step 4: Phone Photo & Video Attachments (File Upload + Phone Camera) */}
          <div className="border border-noir-800 rounded p-4 bg-noir-950/40 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-noir-300 font-bold">
                  4. Attach Proof Photos & Video Clip
                </label>
                <p className="text-[11px] text-noir-500 mt-0.5">
                  Attach photos or a short video recorded with your phone to expedite merchant inspection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUrlInputs(!showUrlInputs)}
                className="text-[10px] font-mono text-gold-400 hover:text-gold-300 underline"
              >
                {showUrlInputs ? 'Hide URL inputs' : 'Or paste URL'}
              </button>
            </div>

            {/* Hidden Native File Inputs with Phone Camera/Gallery triggers */}
            <input
              type="file"
              ref={photoInputRef}
              onChange={handlePhotoFileChange}
              accept="image/*"
              multiple
              className="hidden"
            />
            <input
              type="file"
              ref={videoInputRef}
              onChange={handleVideoFileChange}
              accept="video/*"
              className="hidden"
            />

            {/* Action Buttons: Phone Camera & Video Recording */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={uploadingPhotos}
                onClick={() => photoInputRef.current?.click()}
                className="flex items-center justify-center gap-2 p-3 bg-noir-900 border border-noir-700 hover:border-gold-500/70 hover:bg-gold-500/5 text-noir-200 rounded transition-all text-xs font-mono uppercase font-bold"
              >
                {uploadingPhotos ? (
                  <>
                    <Loader2 size={16} className="animate-spin text-gold-400" />
                    <span>Uploading Photo...</span>
                  </>
                ) : (
                  <>
                    <Camera size={16} className="text-gold-400" />
                    <span>Attach Photo / Camera</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={uploadingVideos}
                onClick={() => videoInputRef.current?.click()}
                className="flex items-center justify-center gap-2 p-3 bg-noir-900 border border-noir-700 hover:border-amber-500/70 hover:bg-amber-500/5 text-noir-200 rounded transition-all text-xs font-mono uppercase font-bold"
              >
                {uploadingVideos ? (
                  <>
                    <Loader2 size={16} className="animate-spin text-amber-400" />
                    <span>Uploading Video...</span>
                  </>
                ) : (
                  <>
                    <Film size={16} className="text-amber-400" />
                    <span>Record Video / Attach Clip</span>
                  </>
                )}
              </button>
            </div>

            {/* Optional URL Inputs Accordion */}
            {showUrlInputs && (
              <div className="p-3 bg-noir-900/80 border border-noir-800 rounded space-y-2 mt-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempPhotoUrl}
                    onChange={(e) => setTempPhotoUrl(e.target.value)}
                    placeholder="Paste image URL (https://...)..."
                    className="flex-1 bg-noir-950 border border-noir-700 rounded px-2.5 py-1.5 text-xs text-noir-200 outline-none focus:border-gold-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoUrl}
                    className="px-3 py-1.5 bg-noir-800 text-xs font-mono text-noir-200 rounded border border-noir-700 hover:bg-noir-700"
                  >
                    Add URL
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempVideoUrl}
                    onChange={(e) => setTempVideoUrl(e.target.value)}
                    placeholder="Paste video URL (https://...)..."
                    className="flex-1 bg-noir-950 border border-noir-700 rounded px-2.5 py-1.5 text-xs text-noir-200 outline-none focus:border-gold-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddVideoUrl}
                    className="px-3 py-1.5 bg-noir-800 text-xs font-mono text-noir-200 rounded border border-noir-700 hover:bg-noir-700"
                  >
                    Add URL
                  </button>
                </div>
              </div>
            )}

            {/* Media Previews Gallery */}
            {(photos.length > 0 || videos.length > 0) && (
              <div className="space-y-3 pt-2">
                {/* Photo Previews */}
                {photos.length > 0 && (
                  <div>
                    <span className="text-[10px] font-mono uppercase text-noir-400 block mb-1.5">
                      Attached Photos ({photos.length}):
                    </span>
                    <div className="flex gap-2.5 flex-wrap">
                      {photos.map((p, idx) => (
                        <div
                          key={idx}
                          className="relative group w-16 h-16 border border-noir-700 rounded overflow-hidden bg-noir-900"
                        >
                          <img src={p} alt="proof" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="absolute inset-0 bg-red-950/80 text-red-300 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                            title="Remove photo"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Video Previews */}
                {videos.length > 0 && (
                  <div>
                    <span className="text-[10px] font-mono uppercase text-noir-400 block mb-1.5">
                      Attached Video Clip ({videos.length}):
                    </span>
                    <div className="flex gap-3 flex-wrap">
                      {videos.map((v, idx) => (
                        <div
                          key={idx}
                          className="relative group border border-noir-700 rounded overflow-hidden bg-black w-44"
                        >
                          <video
                            src={v}
                            controls
                            className="w-full h-28 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeVideo(idx)}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600/90 text-white flex items-center justify-center hover:bg-red-700 transition-colors shadow"
                            title="Remove video"
                          >
                            <X size={13} />
                          </button>
                          <div className="p-1.5 bg-noir-900 border-t border-noir-800 text-[10px] font-mono text-amber-400 flex items-center gap-1">
                            <Film size={11} /> Video Proof
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Prepaid Label Guarantee Banner */}
          <div className="p-3 bg-noir-950/80 border border-noir-800 rounded flex items-center gap-3">
            <Truck size={18} className="text-gold-400 shrink-0" />
            <div className="text-[11px] font-sans text-noir-400 leading-snug">
              <strong className="text-noir-200">Prepaid Return Shipping:</strong> You will immediately receive a printable LUXE Express Return Shipping Label with a prepaid barcode. No shipping fees charged to you.
            </div>
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-noir-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-noir-700 text-noir-400 hover:text-noir-200 text-xs font-mono uppercase"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || activeReturnItems.length === 0}
              className="btn-primary text-xs py-2 px-5 flex items-center gap-2 font-bold tracking-wider"
            >
              {submitting ? 'Generating RMA...' : `Confirm Return (₹${refundTotal.toFixed(2)})`}
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
