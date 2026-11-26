import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  Package,
  MapPin,
  Phone,
  Navigation,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  RotateCcw,
  Search,
  Filter,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  Clock,
  BatteryCharging,
  Radio,
  FileText,
  UserCheck,
  QrCode,
  Lock,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function Courier() {
  const [manifest, setManifest] = useState([]);
  const [stats, setStats] = useState({ totalStops: 0, outForDelivery: 0, delivered: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [attemptModalOpen, setAttemptModalOpen] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resendingPin, setResendingPin] = useState(false);
  const [attemptReason, setAttemptReason] = useState('Customer unavailable / Not at delivery address');
  const [submittingAttempt, setSubmittingAttempt] = useState(false);

  // Fetch Courier Run Manifest
  const fetchManifest = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/logistics/courier/manifest');
      if (data.success) {
        setManifest(data.manifest || []);
        setStats(data.stats || { totalStops: 0, outForDelivery: 0, delivered: 0, pending: 0 });
      }
    } catch (err) {
      console.error('Failed to load courier manifest:', err);
      toast.error('Unable to connect to Courier Logistics Server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManifest();
  }, []);

  // Filtered stops
  const filteredStops = useMemo(() => {
    return manifest.filter((stop) => {
      // Filter by status tab
      if (activeFilter === 'OUT_FOR_DELIVERY' && stop.status !== 'OUT_FOR_DELIVERY') return false;
      if (activeFilter === 'DELIVERED' && stop.status !== 'DELIVERED') return false;
      if (activeFilter === 'PENDING' && ['DELIVERED', 'CANCELLED', 'RETURNED'].includes(stop.status)) return false;

      // Filter by search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = stop.orderNumber?.toLowerCase().includes(q);
        const matchTracking = stop.trackingNumber?.toLowerCase().includes(q);
        const matchName = stop.recipient?.name?.toLowerCase().includes(q);
        const matchAddress = stop.shippingAddress?.street?.toLowerCase().includes(q) ||
                             stop.shippingAddress?.city?.toLowerCase().includes(q) ||
                             stop.shippingAddress?.postalCode?.toLowerCase().includes(q);
        return matchNumber || matchTracking || matchName || matchAddress;
      }

      return true;
    });
  }, [manifest, activeFilter, searchQuery]);

  // Toggle Shift Status (Blinkit On-Duty / Offline switch)
  const handleToggleShift = async () => {
    try {
      const { data } = await api.put('/logistics/courier/shift', {});
      if (data.success) {
        setStats((prev) => ({ ...prev, isOnline: data.isOnline }));
        toast.success(data.message, { icon: data.isOnline ? '🟢' : '⚪' });
      }
    } catch (err) {
      toast.error('Failed to toggle shift status');
    }
  };

  // Pick up parcel from Seller Hub
  const handlePickupOrder = async (orderId) => {
    try {
      await api.post(`/logistics/courier/orders/${orderId}/status`, {
        status: 'PICKED_UP',
        note: 'Courier picked up merchandise from seller fulfillment facility.',
        location: 'Seller Dispatch Facility',
      });
      toast.success('Picked up from Seller! Items marked as Sent by Courier.', { icon: '📦' });
      fetchManifest();
    } catch (err) {
      toast.error('Failed to update pickup status');
    }
  };

  // Mark package as OUT_FOR_DELIVERY
  const handleStartRoute = async (orderId) => {
    try {
      const { data } = await api.post(`/logistics/courier/orders/${orderId}/status`, {
        status: 'OUT_FOR_DELIVERY',
        note: 'Loaded onto courier delivery vehicle. En route to customer destination.',
        location: 'In Transit — Local Delivery Zone',
      });
      toast.success('Package marked as OUT FOR DELIVERY!', { icon: '🚚' });
      fetchManifest();
    } catch (err) {
      toast.error('Failed to update order status');
    }
  };

  // Open Handover PIN Dialog
  const handleOpenPinModal = (order) => {
    setSelectedOrder(order);
    setEnteredPin('');
    setPinModalOpen(true);
  };

  // Verify Handover PIN
  const handleVerifyPin = async (e) => {
    if (e) e.preventDefault();
    if (!enteredPin || enteredPin.trim().length < 4) {
      toast.error('Please enter the full 4-digit PIN provided by the customer');
      return;
    }

    setVerifying(true);
    try {
      const { data } = await api.post(
        `/orders/${selectedOrder.id}/verify-delivery-otp`,
        { otp: enteredPin.trim() },
        { headers: { 'x-courier-portal': 'true' } }
      );

      toast.success('Handover Verified! Order successfully delivered.', { icon: '✅', duration: 4000 });
      setPinModalOpen(false);
      setSelectedOrder(null);
      fetchManifest();
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed. Incorrect PIN entered.';
      toast.error(msg, { duration: 5000 });
    } finally {
      setVerifying(false);
    }
  };

  // Resend / Regenerate fresh Handover PIN for the customer
  const handleResendPin = async () => {
    if (!selectedOrder) return;
    setResendingPin(true);
    try {
      const { data } = await api.post(
        `/orders/${selectedOrder.id}/resend-delivery-otp`,
        {},
        { headers: { 'x-courier-portal': 'true' } }
      );
      toast.success(
        'Fresh 4-digit PIN generated and transmitted to customer account!',
        { icon: '📲', duration: 5000 }
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to regenerate delivery PIN');
    } finally {
      setResendingPin(false);
    }
  };

  // Submit delivery attempt failed
  const handleSubmitAttempt = async () => {
    if (!selectedOrder) return;
    setSubmittingAttempt(true);
    try {
      await api.post(`/logistics/courier/orders/${selectedOrder.id}/status`, {
        status: 'OUT_FOR_DELIVERY', // remains out for delivery or rescheduled
        note: `Delivery Attempted: ${attemptReason}. Courier will retry on next route run.`,
        location: `${selectedOrder.shippingAddress?.street}, ${selectedOrder.shippingAddress?.city}`,
      });
      toast('Delivery attempt logged in tracking timeline', { icon: '📝' });
      setAttemptModalOpen(false);
      setSelectedOrder(null);
      fetchManifest();
    } catch (err) {
      toast.error('Failed to log delivery attempt');
    } finally {
      setSubmittingAttempt(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-28 sm:pt-32 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Terminal Header & Agent Telemetry */}
        <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-noir-800 pb-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-gold-400 flex-shrink-0">
                <Truck size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-gold-500/20 text-amber-800 dark:text-gold-300 px-2 py-0.5 rounded border border-amber-300 dark:border-gold-500/30">
                    Blinkit-Style Fleet Terminal
                  </span>
                  {stats.isOnline ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      ON DUTY (Online)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-noir-400 bg-slate-100 dark:bg-noir-800 px-2.5 py-0.5 rounded border border-slate-300 dark:border-noir-700">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      OFF DUTY (Offline)
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-noir-50 tracking-tight mt-0.5">
                  Courier Delivery Terminal
                </h1>
                <p className="text-xs text-slate-500 dark:text-noir-400 font-medium">
                  Partner: <strong className="text-slate-800 dark:text-noir-200">{stats.partnerName || 'Carlos Mendez'}</strong> • Vehicle: <strong className="text-amber-700 dark:text-gold-400">{stats.vehicleType || 'EV Scooter'}</strong> • Hub: <strong className="text-slate-800 dark:text-noir-200">{stats.hub || 'LUXE Asia Hub'}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              {/* Shift Toggle Button */}
              <button
                type="button"
                onClick={handleToggleShift}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
                  stats.isOnline
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20'
                    : 'bg-slate-200 dark:bg-noir-800 hover:bg-slate-300 text-slate-700 dark:text-noir-200'
                }`}
                title="Toggle Shift: On Duty / Offline"
              >
                <Radio size={14} className={stats.isOnline ? 'animate-pulse' : ''} />
                <span>{stats.isOnline ? 'Go Offline' : 'Go On Duty'}</span>
              </button>

              <Link
                to="/courier/register"
                className="px-3.5 py-2 bg-amber-50 dark:bg-gold-500/10 hover:bg-amber-100 dark:hover:bg-gold-500/20 text-amber-800 dark:text-gold-400 border border-amber-300 dark:border-gold-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                title="Register New Delivery Partner"
              >
                <UserCheck size={14} />
                <span>Add Partner</span>
              </Link>

              <button
                type="button"
                onClick={fetchManifest}
                className="px-3.5 py-2 bg-slate-100 dark:bg-noir-800 hover:bg-slate-200 dark:hover:bg-noir-700 text-slate-700 dark:text-noir-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                title="Refresh delivery manifest"
              >
                <RotateCcw size={14} className={loading ? 'animate-spin' : ''} />
                <span>Sync</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-3.5 bg-slate-50 dark:bg-noir-950/60 rounded-xl border border-slate-200/80 dark:border-noir-800">
              <span className="text-[10px] font-bold text-slate-500 dark:text-noir-400 uppercase tracking-wider block">Total Route Stops</span>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-noir-50 mt-0.5">{stats.totalStops}</p>
            </div>
            <div className="p-3.5 bg-amber-50/70 dark:bg-gold-500/10 rounded-xl border border-amber-200 dark:border-gold-500/20">
              <span className="text-[10px] font-bold text-amber-800 dark:text-gold-400 uppercase tracking-wider block">Out for Delivery</span>
              <p className="text-2xl font-extrabold text-amber-700 dark:text-gold-300 mt-0.5">{stats.outForDelivery}</p>
            </div>
            <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-emerald-500/20">
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">Delivered (OTP Verified)</span>
              <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">{stats.delivered}</p>
            </div>
            <div className="p-3.5 bg-slate-50 dark:bg-noir-950/60 rounded-xl border border-slate-200/80 dark:border-noir-800">
              <span className="text-[10px] font-bold text-slate-500 dark:text-noir-400 uppercase tracking-wider block">Pending Actions</span>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-noir-50 mt-0.5">{stats.pending}</p>
            </div>
          </div>
        </div>

        {/* Filter Tabs and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'ALL', label: 'All Stops' },
              { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
              { id: 'PENDING', label: 'Pending Action' },
              { id: 'DELIVERED', label: 'Delivered' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
                  activeFilter === tab.id
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 text-slate-600 dark:text-noir-300 hover:border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[260px]">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by order #, recipient, or street..."
              className="w-full bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-amber-500 shadow-xs"
            />
          </div>
        </div>

        {/* Manifest List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white dark:bg-noir-900 rounded-2xl p-5 border border-slate-200 dark:border-noir-800 animate-pulse space-y-3">
                <div className="h-4 bg-slate-100 dark:bg-noir-800 rounded w-1/4" />
                <div className="h-5 bg-slate-100 dark:bg-noir-800 rounded w-1/2" />
                <div className="h-10 bg-slate-100 dark:bg-noir-800 rounded w-full" />
              </div>
            ))}
          </div>
        ) : filteredStops.length === 0 ? (
          <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl p-12 text-center shadow-sm">
            <Package size={36} className="text-slate-400 dark:text-noir-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900 dark:text-noir-100">No stops match your filter</h3>
            <p className="text-xs text-slate-500 dark:text-noir-400 mt-1">Try switching tabs or clearing your search query.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredStops.map((stop, idx) => {
              const isDelivered = stop.status === 'DELIVERED';
              const isOutForDelivery = stop.status === 'OUT_FOR_DELIVERY';
              const isCancelled = stop.status === 'CANCELLED';

              const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${stop.shippingAddress?.street}, ${stop.shippingAddress?.city}, ${stop.shippingAddress?.state} ${stop.shippingAddress?.postalCode}`
              )}`;

              return (
                <div
                  key={stop.id}
                  className={`bg-white dark:bg-noir-900 border rounded-2xl p-4 sm:p-5 shadow-xs transition-all ${
                    isDelivered
                      ? 'border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/10'
                      : isOutForDelivery
                      ? 'border-amber-300 dark:border-gold-500/30 ring-1 ring-amber-400/20'
                      : 'border-slate-200 dark:border-noir-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3.5 border-b border-slate-100 dark:border-noir-800/80">
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        isDelivered
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : isOutForDelivery
                          ? 'bg-amber-100 text-amber-800 dark:bg-gold-500/20 dark:text-gold-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-noir-800 dark:text-noir-300'
                      }`}>
                        #{idx + 1}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-noir-50">
                            Order {stop.orderNumber}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            • AWB: {stop.trackingNumber}
                          </span>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            isDelivered
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-300'
                              : isOutForDelivery
                              ? 'bg-amber-100 text-amber-800 dark:bg-gold-500/20 dark:text-gold-300 border border-amber-300'
                              : isCancelled
                              ? 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300 border border-red-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-noir-800 dark:text-noir-300 border border-slate-300'
                          }`}>
                            {stop.status}
                          </span>
                        </div>

                        {/* Customer & Address Details */}
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-noir-300 font-medium">
                          <span className="font-bold text-slate-900 dark:text-noir-100">
                            👤 {stop.recipient?.name}
                          </span>
                          <a
                            href={`tel:${stop.recipient?.phone}`}
                            className="text-amber-600 dark:text-gold-400 hover:underline flex items-center gap-1"
                          >
                            <Phone size={12} /> {stop.recipient?.phone}
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Navigation Link & Actions */}
                    <div className="flex items-center gap-2 self-start lg:self-auto">
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-slate-100 dark:bg-noir-800 hover:bg-slate-200 dark:hover:bg-noir-700 text-slate-700 dark:text-noir-200 text-xs font-bold rounded-lg flex items-center gap-1 transition-colors shadow-xs"
                        title="Open address in Google Maps"
                      >
                        <Navigation size={13} className="text-amber-500" />
                        <span>Navigate</span>
                        <ExternalLink size={11} className="text-slate-400" />
                      </a>
                    </div>
                  </div>

                  {/* Body Content: Address, Item Previews & Actions */}
                  <div className="mt-3.5 grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
                    {/* Destination Address */}
                    <div className="space-y-1 text-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-noir-500 flex items-center gap-1">
                        <MapPin size={12} className="text-amber-500" /> Delivery Address
                      </span>
                      <p className="font-bold text-slate-900 dark:text-noir-100 text-xs sm:text-sm">
                        {stop.shippingAddress?.street}
                      </p>
                      <p className="text-slate-600 dark:text-noir-400">
                        {stop.shippingAddress?.city}, {stop.shippingAddress?.state} {stop.shippingAddress?.postalCode}
                      </p>
                    </div>

                    {/* Items inside package */}
                    <div className="space-y-1.5 text-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-noir-500 flex items-center gap-1">
                        <Package size={12} className="text-amber-500" /> Package Contents ({stop.items?.length || 1})
                      </span>
                      <div className="flex items-center gap-2">
                        {stop.items?.slice(0, 3).map((it) => (
                          <div key={it.id} className="relative group">
                            <img
                              src={it.image}
                              alt={it.name}
                              className="w-10 h-10 object-cover rounded-lg border border-slate-200 dark:border-noir-700 bg-white"
                              title={`${it.name} (Qty: ${it.quantity})`}
                            />
                            {it.quantity > 1 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-slate-900 text-white text-[9px] font-bold px-1 rounded-full">
                                {it.quantity}
                              </span>
                            )}
                          </div>
                        ))}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-noir-200 truncate max-w-[200px]">
                            {stop.items?.[0]?.name}
                          </p>
                          <p className="text-[10px] text-amber-700 dark:text-gold-400 font-semibold font-mono truncate">
                            From: {stop.items?.[0]?.merchantName || 'Apex Luxury Store'}
                            {stop.items?.length > 1 ? ` (+${stop.items.length - 1} items)` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-noir-400">
                            Value: <strong className="text-slate-900 dark:text-noir-100">₹{Number(stop.total).toFixed(2)}</strong> (Vault Pre-Paid)
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Action Execution Buttons */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                      {isDelivered ? (
                        <div className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                          <CheckCircle2 size={16} className="text-emerald-600" />
                          <span>Delivery Handover Verified</span>
                        </div>
                      ) : isOutForDelivery ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrder(stop);
                              setAttemptModalOpen(true);
                            }}
                            className="px-3 py-2 bg-white dark:bg-noir-850 border border-slate-300 dark:border-noir-700 hover:border-slate-400 text-slate-700 dark:text-noir-300 text-xs font-bold rounded-xl transition-colors shadow-xs"
                          >
                            Log Attempt
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenPinModal(stop)}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-1.5"
                          >
                            <KeyRound size={14} />
                            <span>Verify Handover PIN</span>
                          </button>
                        </>
                      ) : !isCancelled ? (
                        <div className="flex items-center gap-2">
                          {stop.status !== 'PICKED_UP' && (
                            <button
                              type="button"
                              onClick={() => handlePickupOrder(stop.id)}
                              className="px-3.5 py-2 bg-amber-50 dark:bg-gold-500/10 hover:bg-amber-100 dark:hover:bg-gold-500/20 text-amber-800 dark:text-gold-400 border border-amber-300 dark:border-gold-500/30 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                              title="Confirm merchandise pickup from seller dock"
                            >
                              <Package size={14} />
                              <span>Pick Up From Seller</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartRoute(stop.id)}
                            className="px-4 py-2 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-600 text-white dark:text-slate-950 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
                          >
                            <Truck size={14} />
                            <span>Start Route</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-red-500 font-bold">Order Cancelled</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Handover PIN Entry Modal */}
      {pinModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-noir-950/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 rounded-2xl shadow-2xl p-6 text-slate-900 dark:text-noir-100 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-noir-800 pb-3">
              <div className="flex items-center gap-2 text-amber-600 dark:text-gold-400">
                <KeyRound size={20} />
                <h3 className="font-bold text-base text-slate-900 dark:text-noir-50">
                  Customer Handover Verification
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="w-7 h-7 rounded-full text-slate-400 hover:text-slate-800 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {/* Recipient summary card */}
            <div className="p-3.5 bg-slate-50 dark:bg-noir-950 rounded-xl border border-slate-200 dark:border-noir-800 text-xs space-y-1">
              <p className="font-bold text-slate-900 dark:text-noir-50">
                Recipient: {selectedOrder.recipient?.name}
              </p>
              <p className="text-slate-600 dark:text-noir-400">
                {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city}
              </p>
              <p className="text-[11px] text-amber-700 dark:text-gold-400 font-medium pt-1">
                Security Rule: Ask customer for their 4-digit PIN displayed on their order screen to confirm handover.
              </p>
            </div>

            {/* PIN Input form */}
            <form onSubmit={handleVerifyPin} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-noir-300 block mb-2 text-center">
                  Enter 4-Digit Handover PIN
                </label>
                <input
                  type="text"
                  maxLength={4}
                  autoFocus
                  value={enteredPin}
                  onChange={(e) => setEnteredPin(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="• • • •"
                  className="w-full text-center text-3xl font-extrabold tracking-[0.5em] py-3 bg-white dark:bg-noir-950 border-2 border-amber-500 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={verifying || enteredPin.length < 4}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {verifying ? (
                  <span>Verifying Handover PIN...</span>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Confirm Handover & Deliver</span>
                  </>
                )}
              </button>
            </form>

            {/* Customer didn't get PIN / Regenerate PIN */}
            <div className="pt-2 border-t border-slate-100 dark:border-noir-800/80 text-center">
              <p className="text-xs text-slate-500 dark:text-noir-400 mb-2">
                Customer cannot find or didn't receive their PIN?
              </p>
              <button
                type="button"
                onClick={handleResendPin}
                disabled={resendingPin}
                className="text-xs font-bold text-amber-700 dark:text-gold-400 hover:underline flex items-center justify-center gap-1.5 mx-auto"
              >
                <RotateCcw size={13} className={resendingPin ? 'animate-spin' : ''} />
                <span>Transmit Fresh PIN to Customer Account</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Delivery Attempt Modal */}
      {attemptModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-noir-950/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 rounded-2xl shadow-2xl p-6 text-slate-900 dark:text-noir-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-noir-800 pb-3">
              <h3 className="font-bold text-base text-slate-900 dark:text-noir-50 flex items-center gap-2">
                <AlertCircle size={18} className="text-amber-500" />
                Log Delivery Attempt
              </h3>
              <button
                type="button"
                onClick={() => setAttemptModalOpen(false)}
                className="w-7 h-7 rounded-full text-slate-400 hover:text-slate-800 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-noir-300 block mb-2">
                Reason for Incomplete Delivery
              </label>
              <select
                value={attemptReason}
                onChange={(e) => setAttemptReason(e.target.value)}
                className="w-full bg-white dark:bg-noir-950 border border-slate-300 dark:border-noir-700 rounded-xl p-3 text-xs text-slate-800 dark:text-noir-200 font-medium focus:outline-none focus:border-amber-500"
              >
                <option value="Customer unavailable / Not at delivery address">Customer unavailable / Not at delivery address</option>
                <option value="Security gate locked / Access code required">Security gate locked / Access code required</option>
                <option value="Customer requested rescheduled delivery">Customer requested rescheduled delivery</option>
                <option value="Business closed / After delivery hours">Business closed / After delivery hours</option>
                <option value="Wrong address / Incomplete street details">Wrong address / Incomplete street details</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAttemptModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-noir-800 hover:bg-slate-200 text-slate-700 dark:text-noir-200 text-xs font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitAttempt}
                disabled={submittingAttempt}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm"
              >
                {submittingAttempt ? 'Saving...' : 'Submit Attempt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
