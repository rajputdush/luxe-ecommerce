import React, { useState, useEffect } from 'react';
import { X, Wallet, Gift, ArrowUpRight, ArrowDownLeft, Sparkles, Check, Copy } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function WalletModal({ isOpen, onClose, onBalanceUpdate }) {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [sampleCards, setSampleCards] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    loadWalletData();
  }, [isOpen]);

  const loadWalletData = async () => {
    setLoading(true);
    try {
      const [walletRes, samplesRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/sample-codes'),
      ]);
      setBalance(walletRes.data.balance || 0);
      setTransactions(walletRes.data.transactions || []);
      setSampleCards(samplesRes.data || []);
      if (onBalanceUpdate) onBalanceUpdate(walletRes.data.balance || 0);
    } catch (err) {
      console.error('Failed to load wallet data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (e, codeOverride = null) => {
    if (e) e.preventDefault();
    const code = codeOverride || redeemCode;
    if (!code || !code.trim()) {
      toast.error('Please enter a voucher code');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/wallet/redeem', { code: code.trim() });
      if (res.data.success) {
        toast.success(res.data.message);
        setBalance(res.data.newBalance);
        setRedeemCode('');
        if (onBalanceUpdate) onBalanceUpdate(res.data.newBalance);
        loadWalletData();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid or already redeemed code.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/80 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-noir-900 border border-noir-700 rounded-lg shadow-2xl overflow-hidden my-6">
        
        {/* Header */}
        <div className="p-5 border-b border-noir-800 flex items-center justify-between bg-noir-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
              <Wallet size={18} />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-noir-100 flex items-center gap-1.5">
                LUXE Store Credit Wallet <Sparkles size={14} className="text-gold-400" />
              </h2>
              <p className="text-[11px] font-mono text-noir-400">Private Client Digital Balance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-noir-400 hover:text-noir-100 hover:bg-noir-800 rounded transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Balance Card */}
        <div className="p-6 bg-gradient-to-br from-noir-950 via-noir-900 to-noir-950 border-b border-noir-800">
          <span className="text-[11px] font-mono uppercase tracking-widest text-noir-400 block mb-1">
            Available Store Credit
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-display font-bold text-gold-400 tracking-tight">
              ₹{balance.toFixed(2)}
            </span>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
              Active Balance
            </span>
          </div>
          <p className="text-xs text-noir-400 font-sans mt-2">
            Store credits are automatically available at checkout to offset your order total.
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Redeem Form */}
          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-noir-300 font-bold mb-2 flex items-center gap-1.5">
              <Gift size={14} className="text-gold-400" /> Redeem Gift Card or Voucher
            </h3>
            <form onSubmit={handleRedeem} className="flex gap-2">
              <input
                type="text"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                placeholder="e.g. LUXE-VIP-250"
                className="flex-1 bg-noir-950 border border-noir-700 px-3.5 py-2 text-xs font-mono text-noir-100 placeholder-noir-500 uppercase focus:border-gold-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="btn-gold px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider shrink-0"
              >
                {submitting ? 'Applying...' : 'Redeem'}
              </button>
            </form>

            {/* Quick-fill sample codes */}
            {sampleCards.length > 0 && (
              <div className="mt-3 pt-3 border-t border-noir-800/60">
                <p className="text-[10px] font-mono text-noir-500 mb-1.5">Click to try sample test vouchers:</p>
                <div className="flex flex-wrap gap-1.5">
                  {sampleCards.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      disabled={c.isRedeemed}
                      onClick={() => handleRedeem(null, c.code)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors flex items-center gap-1 ${
                        c.isRedeemed
                          ? 'border-noir-800 text-noir-600 line-through cursor-not-allowed'
                          : 'border-gold-500/30 text-gold-400 hover:bg-gold-500/10'
                      }`}
                    >
                      <span>{c.code} (₹{c.amount})</span>
                      {c.isRedeemed && <span className="text-[9px] text-noir-600">(Used)</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Transaction Ledger */}
          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-noir-300 font-bold mb-2.5">
              Transaction History
            </h3>
            {loading ? (
              <p className="text-xs font-mono text-noir-500 py-4 text-center">Loading wallet ledger...</p>
            ) : transactions.length === 0 ? (
              <p className="text-xs font-mono text-noir-500 py-4 text-center bg-noir-950/40 rounded border border-noir-800/40">
                No store credit transactions yet. Redeem a voucher above!
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-2.5 bg-noir-950/60 border border-noir-800 rounded flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          tx.amount > 0
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-red-500/10 text-red-400'
                        }`}
                      >
                        {tx.amount > 0 ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-sans text-noir-200 truncate font-medium text-xs">
                          {tx.description}
                        </p>
                        <p className="text-[10px] font-mono text-noir-500">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono font-bold text-xs shrink-0 ${
                        tx.amount > 0 ? 'text-emerald-400' : 'text-noir-300'
                      }`}
                    >
                      {tx.amount > 0 ? `+₹${tx.amount.toFixed(2)}` : `-₹${Math.abs(tx.amount).toFixed(2)}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-noir-950 border-t border-noir-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-noir-800 hover:bg-noir-700 text-noir-200 font-mono text-xs font-bold uppercase rounded transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
