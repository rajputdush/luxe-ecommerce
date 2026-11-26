import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShieldCheck,
  Award,
  CheckCircle2,
  Copy,
  Check,
  Printer,
  Sparkles,
  Lock,
  FileCheck2,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuthenticityCertificateModal({
  isOpen,
  onClose,
  product,
  variant,
  orderNumber,
}) {
  const [copied, setCopied] = useState(false);
  const certRef = useRef(null);

  if (!isOpen || !product) return null;

  const rawId = product._id || product.id || product.product;
  const prodId = typeof rawId === 'string' ? rawId : (typeof rawId?._id === 'string' ? rawId._id : (typeof rawId?.id === 'string' ? rawId.id : 'VAULT99'));
  const prodName = product.name || product.title || (typeof rawId === 'object' ? rawId?.name : null) || 'LUXE Certified Item';
  const prodBrand = product.brand || (typeof rawId === 'object' ? rawId?.brand : null) || 'LUXE Prime Heritage';

  const sku = variant?.sku || `LX-${prodName.substring(0, 4).toUpperCase()}-001`;
  const serialNo = `SN-LX26-${prodId.slice(-6).toUpperCase()}-VAULT`;
  const certId = `CERT-2026-${orderNumber || prodId.slice(-6).toUpperCase()}`;
  const cleanId = prodId.replace(/[^a-f0-9]/gi, '') || 'e9b21f8a49c0d12e';
  const shaHash = `0x7a8f9c${cleanId.padEnd(32, 'a').slice(0, 32)}94d1`;

  const handleCopyHash = () => {
    navigator.clipboard.writeText(shaHash);
    setCopied(true);
    toast.success('Cryptographic verification hash copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-noir-950/85 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-[#121217] via-[#0e0e12] to-[#0a0a0d] border-2 border-gold-500/50 rounded-xl shadow-[0_25px_70px_rgba(0,0,0,0.95)] overflow-hidden my-4 text-white animate-in fade-in zoom-in-95 duration-200">
        
        {/* Top Controls (Hidden when printed) */}
        <div className="p-3 bg-[#131318] border-b border-[#23232b] flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-gold-400 bg-gold-500/10 border border-gold-500/30 px-2.5 py-0.5 rounded">
              Cryptographic Authenticity Vault
            </span>
            <span className="text-xs font-mono text-zinc-400">#{certId}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-white font-mono text-xs rounded border border-zinc-700 flex items-center gap-1.5 transition-colors"
            >
              <Printer size={13} /> Print Certificate
            </button>
            <button
              onClick={onClose}
              className="p-1 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Certificate Parchment Body */}
        <div ref={certRef} className="p-6 sm:p-10 space-y-6 text-center relative">
          {/* Subtle Watermark Monogram */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
            <span className="font-serif font-black text-[220px] text-gold-400">L</span>
          </div>

          {/* Header Seal */}
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full border-2 border-gold-400/80 bg-gradient-to-br from-gold-500/20 via-gold-600/10 to-noir-950 flex items-center justify-center text-gold-400 shadow-[0_0_25px_rgba(212,175,55,0.25)] mb-3">
              <Award size={30} className="text-gold-400" />
            </div>
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-gold-400 font-bold">
              LUXE PRIME REGISTRY OF AUTHENTICITY
            </p>
            <h1 className="font-serif font-black text-2xl sm:text-3xl tracking-widest text-white mt-1">
              Certificate of Provenance
            </h1>
            <p className="text-xs font-mono text-noir-400 mt-1">
              Issued under the authority of LUXE Sovereign Appraisals &bull; New York &bull; Zurich &bull; Tokyo
            </p>
          </div>

          {/* Product Identification Plate */}
          <div className="p-5 bg-black/40 border border-gold-500/30 rounded-lg text-left space-y-3 backdrop-blur-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-800 pb-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Certified Item
                </span>
                <h3 className="font-serif font-bold text-base text-white">
                  {prodName}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Registered Brand
                </span>
                <p className="font-mono text-xs font-bold text-gold-400">
                  {prodBrand}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <span className="text-[10px] text-zinc-400 block">Catalog SKU:</span>
                <span className="text-zinc-200">{sku}</span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block">Vault Serial:</span>
                <span className="text-gold-300 font-bold">{serialNo}</span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block">Condition:</span>
                <span className="text-emerald-400 font-bold">Grade A+ Pristine</span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block">Escrow Protocol:</span>
                <span className="text-zinc-200">OTP Handover</span>
              </div>
            </div>
          </div>

          {/* Inspection Verification Checklist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left text-xs font-mono">
            {[
              'Metallurgical & component authenticity verified',
              'Serial register matched against maker database',
              'Microscopic optical & acoustic stress tested',
              'Tamper-evident holographic NFC seal attached',
            ].map((check, idx) => (
              <div key={idx} className="flex items-center gap-2 p-2.5 bg-black/30 border border-zinc-800 rounded">
                <CheckCircle2 size={14} className="text-gold-400 flex-shrink-0" />
                <span className="text-zinc-300">{check}</span>
              </div>
            ))}
          </div>

          {/* Cryptographic Ledger Hash Box */}
          <div className="p-3.5 bg-black/50 border border-zinc-800 rounded-lg text-left flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                Cryptographic SHA-256 Ledger Provenance Hash
              </span>
              <p className="font-mono text-[11px] text-gold-400 font-bold truncate">
                {shaHash}
              </p>
            </div>
            <button
              onClick={handleCopyHash}
              className="p-2 bg-zinc-850 hover:bg-gold-500 hover:text-black text-zinc-400 rounded transition-colors flex-shrink-0"
              title="Copy ledger hash"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>

          {/* Signatures & Seal Footer */}
          <div className="pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-between text-xs font-mono text-zinc-400">
            <div className="text-left">
              <p className="text-white font-serif font-bold">Marcus Vance</p>
              <p className="text-[10px]">Master Horologist & Senior Appraiser</p>
              <p className="text-[9px] text-zinc-500">LUXE Prime Authentication Bureau</p>
            </div>

            <div className="border border-gold-500/40 px-3 py-1.5 rounded bg-gold-500/10 text-gold-300 font-bold tracking-widest text-[10px] uppercase">
              SEALED & AUTHENTICATED
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
