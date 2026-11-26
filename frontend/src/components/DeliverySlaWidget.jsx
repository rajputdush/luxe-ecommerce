import React, { useState, useEffect } from 'react';
import { MapPin, Truck, Zap, Clock, ShieldCheck } from 'lucide-react';
import api from '../utils/api';

/**
 * DeliverySlaWidget
 * Real-time Postal/PIN code delivery serviceability checker with live countdown timer
 * and dynamic fulfillment SLA (Luxe Express 1-Day vs Merchant Direct 3-5 Day).
 */
export default function DeliverySlaWidget({
  fulfillmentType = 'WAREHOUSE',
  itemPrice = 100,
  onPincodeChange,
}) {
  const [postalCode, setPostalCode] = useState(() => {
    return localStorage.getItem('luxe_postal_code') || '';
  });
  const [editing, setEditing] = useState(() => {
    return !localStorage.getItem('luxe_postal_code');
  });
  const [inputCode, setInputCode] = useState(postalCode);
  const [loading, setLoading] = useState(false);
  const [slaData, setSlaData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState({ hours: 3, minutes: 45, seconds: 0 });

  // Fetch SLA whenever postalCode or fulfillmentType changes
  useEffect(() => {
    if (!postalCode) {
      setSlaData(null);
      return;
    }
    setLoading(true);
    setErrorMsg('');

    api
      .get(
        `/logistics/estimate?postalCode=${encodeURIComponent(
          postalCode
        )}&fulfillmentType=${fulfillmentType}&itemPrice=${itemPrice}`
      )
      .then((res) => {
        if (res.data.success) {
          setSlaData(res.data);
          setTimeLeft({
            hours: res.data.remainingHours || 3,
            minutes: res.data.remainingMinutes || 45,
            seconds: 59,
          });
          if (onPincodeChange) onPincodeChange(res.data);
        }
      })
      .catch((err) => {
        setErrorMsg('Invalid or unserviceable PIN code. Try another.');
      })
      .finally(() => setLoading(false));
  }, [postalCode, fulfillmentType, itemPrice]);

  // Live countdown timer ticking down every second
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleApplyPincode = (e) => {
    e.preventDefault();
    const clean = inputCode.trim().replace(/[^a-zA-Z0-9-]/g, '');
    if (clean.length >= 3) {
      setPostalCode(clean);
      localStorage.setItem('luxe_postal_code', clean);
      setEditing(false);
    } else {
      setErrorMsg('Please enter a valid PIN or postal code');
    }
  };

  const isExpress = fulfillmentType === 'WAREHOUSE';

  return (
    <div className="p-3.5 bg-slate-50 dark:bg-noir-950/90 border border-slate-200 dark:border-noir-800 rounded-lg space-y-2.5 overflow-hidden">
      {/* Location Bar Header */}
      {postalCode ? (
        <div className="flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-noir-300 min-w-0 font-medium">
            <MapPin size={14} className="text-amber-600 dark:text-gold-400 flex-shrink-0" />
            <span className="flex-shrink-0">Deliver to:</span>
            <span className="text-slate-900 dark:text-noir-100 font-bold truncate">
              {slaData?.locationName ? `${slaData.locationName.split(',')[0]} (${postalCode})` : postalCode}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setInputCode(postalCode);
              setEditing(!editing);
            }}
            className="text-amber-600 dark:text-gold-400 hover:text-amber-700 dark:hover:text-gold-300 font-bold underline transition-colors flex-shrink-0 text-xs"
          >
            {editing ? 'Cancel' : 'Change'}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-noir-100">
          <MapPin size={14} className="text-amber-600 dark:text-gold-400 flex-shrink-0" />
          <span>Enter PIN code for delivery options</span>
        </div>
      )}

      {/* Zero-Overflow Input Form */}
      {editing && (
        <form onSubmit={handleApplyPincode} className="space-y-2 pt-0.5">
          <div className="relative flex items-center w-full">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Enter PIN / Zip code..."
              maxLength={10}
              className="w-full bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 pl-3 pr-20 py-2 text-xs font-semibold text-slate-900 dark:text-noir-100 placeholder-slate-400 focus:border-amber-500 rounded focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase tracking-wider rounded transition-colors"
            >
              Check
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-red-500">{errorMsg}</p>
          )}

          {!postalCode && (
            <p className="text-xs text-slate-600 dark:text-noir-400 leading-normal">
              Enter your postal code to calculate exact delivery date and dispatch speed.
            </p>
          )}

          {/* Quick Pincode Selector */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-noir-400 pt-0.5 font-medium">
            <span className="font-semibold text-slate-700 dark:text-noir-300">Try:</span>
            {[
              { code: '110044', label: '110044 (Delhi)' },
              { code: '10001', label: '10001 (NYC)' },
              { code: '90001', label: '90001 (LA)' },
            ].map(({ code, label }) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setInputCode(code);
                  setPostalCode(code);
                  localStorage.setItem('luxe_postal_code', code);
                  setEditing(false);
                }}
                className="hover:text-amber-600 dark:hover:text-gold-300 underline font-semibold transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* SLA Delivery Details when Pincode is set */}
      {postalCode && (
        <>
          {loading ? (
            <div className="flex items-center gap-2 text-xs font-mono text-noir-400 py-1">
              <div className="w-3.5 h-3.5 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
              <span>Verifying warehouse logistics...</span>
            </div>
          ) : (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                  {isExpress ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Zap size={14} className="text-emerald-400 fill-emerald-400 flex-shrink-0" />
                      {slaData?.badgeText || 'FREE Express Delivery'}
                    </span>
                  ) : (
                    <span className="text-sky-400 flex items-center gap-1">
                      <Truck size={14} className="flex-shrink-0" />
                      {slaData?.badgeText || 'Standard Merchant Delivery'}
                    </span>
                  )}
                </div>
                {slaData?.isFreeShipping && (
                  <span className="text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 rounded-sm font-bold flex-shrink-0">
                    FREE
                  </span>
                )}
              </div>

              {/* Delivery Date & Time Window */}
              <div className="text-xs text-noir-200">
                Delivery by{' '}
                <strong className="text-gold-400 font-serif font-bold">
                  {slaData?.deliveryDateFormatted || 'Tomorrow'}
                </strong>{' '}
                <span className="text-noir-400 font-mono text-[11px]">
                  ({slaData?.deliveryTimeWindow || 'Before 11:00 AM'})
                </span>
              </div>

              {/* Countdown Clock (Urgency Feature) */}
              {isExpress && (
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-noir-300 bg-noir-900/80 px-2 py-1 border border-noir-800 rounded">
                  <Clock size={12} className="text-gold-400 flex-shrink-0" />
                  <span>
                    Order within{' '}
                    <strong className="text-gold-400 font-bold">
                      {timeLeft.hours}h {timeLeft.minutes}m {timeLeft.seconds}s
                    </strong>
                  </span>
                </div>
              )}

              {/* Carrier Transparency */}
              <div className="text-[10px] font-mono text-noir-500 pt-1.5 border-t border-noir-800/60 flex items-center justify-between gap-1">
                <span className="shrink-0 text-noir-400">Dispatched via:</span>
                <span className="text-noir-300 font-medium truncate text-right">
                  {slaData?.carrier || 'LUXE Prime Vault Dispatch'}
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
