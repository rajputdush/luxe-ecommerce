import { useState, useEffect } from 'react';
import { Sparkles, Clock, Copy, Check, X, Tag } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function FlashSaleBanner() {
  const [campaign, setCampaign] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    return sessionStorage.getItem('luxe_flash_sale_dismissed') === 'true';
  });

  useEffect(() => {
    api.get('/coupons/flash-sale')
      .then((res) => {
        if (res.data?.active) {
          setCampaign(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!campaign?.expiresAt) return;

    const target = new Date(campaign.expiresAt).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.max(0, target - now);

      if (diff === 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [campaign]);

  const handleCopyCode = () => {
    if (campaign?.code) {
      navigator.clipboard.writeText(campaign.code);
      setCopied(true);
      toast.success(`Copied promo code "${campaign.code}" to clipboard!`);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('luxe_flash_sale_dismissed', 'true');
  };

  if (!campaign || dismissed) return null;

  return (
    <div className="relative z-50 bg-[#0c1017] dark:bg-noir-950 text-amber-300 dark:text-gold-300 border-b border-[#232f3e] dark:border-gold-500/20 py-2 px-4 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Left: Tag + Headline */}
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider">
            <Sparkles size={11} className="animate-pulse" /> Flash Sale
          </span>
          <span className="font-display tracking-widest text-white dark:text-noir-100 font-bold uppercase text-[11px] sm:text-xs">
            {campaign.title}
          </span>
          <span className="hidden md:inline text-amber-400 font-bold">&bull;</span>
          <span className="hidden md:inline font-mono text-amber-300 font-semibold">
            {campaign.highlight}
          </span>
        </div>

        {/* Center: Live Countdown Clock */}
        <div className="flex items-center gap-2 font-mono text-[11px] bg-[#131921] dark:bg-noir-900/80 border border-amber-500/30 px-2.5 py-0.5 rounded">
          <Clock size={12} className="text-amber-400" />
          <span className="text-slate-400 dark:text-noir-400 uppercase text-[10px]">Ends In:</span>
          <span className="font-bold text-amber-300">
            {String(timeLeft.hours).padStart(2, '0')}h : {String(timeLeft.minutes).padStart(2, '0')}m :{' '}
            {String(timeLeft.seconds).padStart(2, '0')}s
          </span>
        </div>

        {/* Right: Code Chip & Copy Button */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#0c1017] dark:bg-noir-950 border border-dashed border-amber-500/50 px-2 py-0.5 rounded font-mono text-xs">
            <Tag size={12} className="text-amber-400" />
            <strong className="text-amber-300 tracking-wider font-bold">{campaign.code}</strong>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1 bg-gold-500 hover:bg-gold-400 text-noir-950 text-[11px] font-mono font-bold px-2.5 py-1 rounded transition-colors uppercase"
          >
            {copied ? (
              <>
                <Check size={12} /> Copied
              </>
            ) : (
              <>
                <Copy size={12} /> Copy Code
              </>
            )}
          </button>

          <button
            onClick={handleDismiss}
            className="text-noir-500 hover:text-noir-300 p-0.5 transition-colors ml-1"
            title="Dismiss Announcement"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
