import React, { useState, useEffect } from 'react';
import { Truck, MapPin, Navigation, Compass, ShieldCheck, Clock, Radio, CheckCircle2 } from 'lucide-react';

export default function LiveCourierMap({ order }) {
  const isDelivered = order.status === 'DELIVERED' || order.status === 'RETURNED';
  const isCancelled = order.status === 'CANCELLED';

  // Calculate route progress percentage based on milestone
  const getProgress = () => {
    switch (order.status) {
      case 'CONFIRMED':
        return 15;
      case 'PICKED_UP':
        return 40;
      case 'SHIPPED':
        return 65;
      case 'OUT_FOR_DELIVERY':
        return 88;
      case 'DELIVERED':
      case 'RETURNED':
        return 100;
      default:
        return 10;
    }
  };

  const progress = getProgress();
  const [pulse, setPulse] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => setPulse((p) => !p), 1500);
    return () => clearInterval(interval);
  }, []);

  if (isCancelled) return null;

  const destCity = order.shippingAddress?.city || 'Beverly Hills';
  const destState = order.shippingAddress?.state || 'CA';
  const destStreet = order.shippingAddress?.street || '742 Evergreen Terrace';

  return (
    <div className="card p-6 border-gold-500/30 bg-noir-950/90 rounded-lg overflow-hidden space-y-5">
      {/* Header telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-noir-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gold-500/15 border border-gold-500/40 flex items-center justify-center text-gold-400">
            <Navigation size={18} className="animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-widest text-noir-400 font-bold">
                Live GPS Courier Dispatch Radar
              </span>
              <span className="flex items-center gap-1 text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-bold animate-pulse">
                <Radio size={10} /> Active Satellite Link
              </span>
            </div>
            <p className="text-xs font-mono text-noir-300 mt-0.5">
              FedEx Express Prime Unit #LX-{order.trackingNumber?.slice(-4) || '8491'} • High-Security Courier
            </p>
          </div>
        </div>

        {/* Live Distance / ETA */}
        <div className="text-right">
          <p className="text-[10px] font-mono uppercase tracking-wider text-noir-500">
            {isDelivered ? 'Handover Status' : 'Estimated Delivery ETA'}
          </p>
          <p className="text-sm font-mono font-bold text-gold-400">
            {isDelivered
              ? 'Completed & Handed Over'
              : order.status === 'OUT_FOR_DELIVERY'
              ? '1.8 miles away • ~15 mins'
              : order.status === 'SHIPPED'
              ? 'Regional Hub • Arriving Today'
              : 'Dispatched from Central Logistics'}
          </p>
        </div>
      </div>

      {/* SVG Interactive Route Map Canvas */}
      <div className="relative w-full h-56 sm:h-64 bg-gradient-to-b from-noir-950 to-noir-900 border border-noir-800 rounded-lg overflow-hidden">
        {/* Radar Background Grid Pattern */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:24px_24px]" />

        {/* Radar concentric sweep circles */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-gold-500/10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-52 h-52 rounded-full border border-gold-500/15 pointer-events-none" />

        <svg className="w-full h-full" viewBox="0 0 800 240" fill="none">
          {/* Base Route Path (dashed road) */}
          <path
            d="M 80 170 C 220 70, 360 210, 500 110 C 600 50, 680 140, 720 100"
            stroke="#27272a"
            strokeWidth="4"
            strokeDasharray="6 6"
          />

          {/* Active Travelled Path (Glowing Gold) */}
          <path
            d="M 80 170 C 220 70, 360 210, 500 110 C 600 50, 680 140, 720 100"
            stroke="#d4af37"
            strokeWidth="4"
            strokeDasharray="1000"
            strokeDashoffset={1000 - (progress / 100) * 1000}
            className="transition-all duration-1000 ease-out"
          />

          {/* Origin Point: Logistics Hub */}
          <g transform="translate(80, 170)">
            <circle r="12" fill="#18181b" stroke="#71717a" strokeWidth="2" />
            <circle r="4" fill="#a1a1aa" />
            <text x="-40" y="30" fill="#a1a1aa" fontSize="11" fontFamily="monospace" fontWeight="bold">
              LUXE CENTRAL DEPOT
            </text>
          </g>

          {/* Destination Point: Customer Address */}
          <g transform="translate(720, 100)">
            <circle r="14" fill="#18181b" stroke="#10b981" strokeWidth="2" />
            <circle r="5" fill="#10b981" />
            <text x="-60" y="-22" fill="#10b981" fontSize="11" fontFamily="monospace" fontWeight="bold">
              {destCity.toUpperCase()} (DESTINATION)
            </text>
          </g>
        </svg>

        {/* Courier Van Live Pin placed based on progress */}
        <div
          className="absolute transition-all duration-1000 ease-out -translate-x-1/2 -translate-y-1/2 z-20"
          style={{
            left: `${Math.min(92, Math.max(12, progress))}%`,
            top: progress > 80 ? '42%' : progress > 50 ? '48%' : progress > 30 ? '58%' : '68%',
          }}
        >
          <div className="relative group flex flex-col items-center">
            {/* Pulsing Beacon Ring */}
            <div
              className={`absolute -inset-3 rounded-full bg-gold-500/20 transition-transform duration-700 ${
                pulse ? 'scale-125 opacity-100' : 'scale-90 opacity-40'
              }`}
            />

            {/* Courier Van Icon */}
            <div className="w-10 h-10 rounded-full bg-gold-500 text-noir-950 flex items-center justify-center shadow-lg shadow-gold-500/30 border-2 border-noir-950 font-bold z-10">
              {isDelivered ? <CheckCircle2 size={18} /> : <Truck size={18} />}
            </div>

            {/* Float Tooltip */}
            <div className="mt-1.5 px-2.5 py-1 bg-noir-900/95 border border-gold-500/50 rounded shadow-xl text-[10px] font-mono text-gold-300 font-bold whitespace-nowrap">
              {isDelivered
                ? 'Package Delivered'
                : `Marcus Vance • ${progress}% of Route`}
            </div>
          </div>
        </div>

        {/* Map Corner Watermarks */}
        <div className="absolute bottom-3 left-3 bg-noir-900/80 border border-noir-800 px-2.5 py-1 rounded text-[10px] font-mono text-noir-400 flex items-center gap-2">
          <Compass size={12} className="text-gold-400" />
          <span>Coordinates: 34.0736° N, 118.4004° W (Beverly Hills Corridor)</span>
        </div>
      </div>

      {/* Telemetry Footer Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono pt-1">
        <div className="p-2.5 rounded bg-noir-900 border border-noir-800">
          <span className="text-[10px] text-noir-500 uppercase block">Vehicle Unit</span>
          <span className="text-noir-200 font-bold">Ford E-Transit Van #LX-09</span>
        </div>

        <div className="p-2.5 rounded bg-noir-900 border border-noir-800">
          <span className="text-[10px] text-noir-500 uppercase block">Driver Agent</span>
          <span className="text-gold-400 font-bold">{order.deliveryAgentName || 'Marcus Vance'}</span>
        </div>

        <div className="p-2.5 rounded bg-noir-900 border border-noir-800">
          <span className="text-[10px] text-noir-500 uppercase block">Security Seal</span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <ShieldCheck size={12} /> Tamper-Proof Intact
          </span>
        </div>

        <div className="p-2.5 rounded bg-noir-900 border border-noir-800">
          <span className="text-[10px] text-noir-500 uppercase block">Delivery Protocol</span>
          <span className="text-gold-400 font-bold">4-Digit Handover OTP</span>
        </div>
      </div>
    </div>
  );
}
