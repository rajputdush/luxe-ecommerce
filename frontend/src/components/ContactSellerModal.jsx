import React, { useState } from 'react';
import { X, Send, Store, ShieldCheck, MessageSquare } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function ContactSellerModal({
  merchantId,
  merchantName = 'LUXE Verified Merchant',
  productId = null,
  productName = null,
  orderId = null,
  isOpen,
  onClose,
}) {
  const { user } = useAuth();
  const [subject, setSubject] = useState(
    productName ? `Inquiry regarding: ${productName}` : 'Product Inquiry'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please log in to message this seller');
      return;
    }
    if (!merchantId) {
      toast.error('Merchant information missing');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      toast.error('Subject and message are required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/inquiries', {
        merchantId,
        subject: subject.trim(),
        message: message.trim(),
        productId,
        orderId,
      });

      if (res.data.success) {
        toast.success(`Message dispatched to ${merchantName}! The seller has been notified.`);
        setMessage('');
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send message to seller.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-noir-900 border border-noir-700 rounded-lg p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-noir-800 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
              <Store size={16} />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-noir-100 flex items-center gap-1.5">
                Contact Seller
              </h3>
              <p className="text-[11px] font-mono text-gold-400 flex items-center gap-1">
                <ShieldCheck size={12} /> {merchantName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-noir-400 hover:text-noir-100 hover:bg-noir-800 rounded transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {productName && (
          <div className="mb-4 p-2.5 bg-noir-950/70 border border-noir-800 rounded flex items-center gap-2 text-xs font-mono text-noir-300">
            <span className="text-noir-500">Regarding item:</span>
            <strong className="text-noir-100 truncate">{productName}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-noir-400 block mb-1">
              Subject
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-noir-950 border border-noir-700 px-3 py-2 text-xs font-sans text-noir-100 focus:border-gold-500 focus:outline-none rounded"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-noir-400 block mb-1">
              Your Message / Question
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about dimensions, expedited dispatch, custom specifications, or order fulfillment..."
              className="w-full bg-noir-950 border border-noir-700 p-3 text-xs font-sans text-noir-100 placeholder-noir-500 focus:border-gold-500 focus:outline-none rounded"
            />
          </div>

          <p className="text-[11px] text-noir-500 font-sans leading-tight">
            The merchant will receive this directly in their Seller Portal. You will receive an instant notification when they reply.
          </p>

          <div className="flex justify-end gap-2 pt-2 border-t border-noir-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-mono text-noir-400 hover:text-noir-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold px-5 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              <Send size={13} />
              {submitting ? 'Dispatching...' : 'Send to Merchant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
