import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  CheckCheck,
  Sparkles,
  Gift,
  Package,
  AlertCircle,
  MessageSquare,
  Store,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function NotificationDropdown() {
  const { user, isSeller, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const dropdownRef = useRef(null);

  // Re-fetch notifications whenever the active user changes (logs in, logs out, switches accounts)
  useEffect(() => {
    if (user?.id) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 20000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user?.id]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const loadNotifications = async () => {
    try {
      const res = await api.get('/alerts/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Unauthenticated
    }
  };

  const handleMarkAsRead = async (id, link, notification) => {
    try {
      api.put(`/alerts/notifications/${id}/read`).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      setIsOpen(false);
      let destination = link;

      // Intelligent link resolution based on user role and notification payload
      if (!isSeller) {
        if (notification?.type === 'WALLET' || destination === '/checkout') {
          destination = '/profile?tab=wallet';
        } else if (notification?.type === 'MESSAGE' && (destination === '/orders' || destination === '/profile')) {
          destination = '/profile?tab=messages';
        } else if (destination === '/profile' && notification?.type === 'WALLET') {
          destination = '/profile?tab=wallet';
        } else if ((destination === '/orders' || !destination) && notification?.type === 'ORDER') {
          // If the order notification only had '/orders', check if title/message contains orderNumber e.g. #LX-...
          const text = `${notification?.title || ''} ${notification?.message || ''}`;
          const match = text.match(/#(LX-[A-Za-z0-9-]+)/);
          if (match && match[1]) {
            destination = `/orders/${match[1]}`;
          }
        }
      } else {
        if (!destination || destination === '/orders') {
          destination = '/seller?tab=orders';
        } else if (destination === '/seller' && notification?.type === 'MESSAGE') {
          destination = '/seller?tab=messages';
        }
      }

      if (!destination) {
        destination = isSeller ? '/seller?tab=orders' : '/orders';
      }

      if (destination.includes('#')) {
        const [path, hash] = destination.split('#');
        navigate(path);
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 200);
      } else {
        navigate(destination);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/alerts/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'ORDER':
        return <Package size={14} className="text-emerald-400" />;
      case 'MESSAGE':
        return <MessageSquare size={14} className="text-amber-400" />;
      case 'WALLET':
        return <Gift size={14} className="text-gold-400" />;
      case 'ALERT':
        return <AlertCircle size={14} className="text-sky-400" />;
      default:
        return <Sparkles size={14} className="text-gold-400" />;
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'ORDERS') return n.type === 'ORDER';
    if (activeFilter === 'MESSAGES') return n.type === 'MESSAGE';
    if (activeFilter === 'ALERTS') return n.type === 'ALERT' || n.type === 'WALLET';
    return true;
  });

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) loadNotifications();
        }}
        className="relative p-2 text-noir-400 hover:text-gold-400 transition-colors rounded-full hover:bg-noir-900"
        title="Notifications & Activity"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-gold-500 text-noir-950 font-mono text-[9px] font-bold flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-noir-900 border border-noir-700 rounded-lg shadow-2xl z-50 overflow-hidden">
          {/* Role-Specific Header */}
          <div className="p-3.5 bg-noir-950/90 border-b border-noir-800">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {isSeller ? (
                  <Store size={15} className="text-amber-400 flex-shrink-0" />
                ) : isAdmin ? (
                  <ShieldCheck size={15} className="text-gold-400 flex-shrink-0" />
                ) : (
                  <Bell size={15} className="text-gold-400 flex-shrink-0" />
                )}
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider font-bold text-noir-100 block">
                    {isSeller
                      ? 'Merchant Operations Activity'
                      : isAdmin
                      ? 'Platform Administration'
                      : 'Activity & Updates'}
                  </span>
                  <span className="text-[10px] font-mono text-noir-500">
                    Account: {user.name} ({user.role})
                  </span>
                </div>
              </div>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 bg-gold-500/20 text-gold-400 font-mono text-[10px] font-bold rounded">
                  {unreadCount} new
                </span>
              )}
            </div>

            {/* Quick Filter Chips */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex gap-1 text-[10px] font-mono">
                {['ALL', 'ORDERS', isSeller ? 'MESSAGES' : 'ALERTS'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    className={`px-2 py-0.5 rounded transition-colors ${
                      activeFilter === f
                        ? 'bg-gold-500 text-noir-950 font-bold'
                        : 'bg-noir-800 text-noir-400 hover:text-noir-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[10px] font-mono text-gold-400 hover:text-gold-300 underline flex items-center gap-1"
                >
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
            </div>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-noir-800/60">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-noir-500 space-y-1">
                <p className="font-sans text-noir-400 font-medium">
                  {isSeller
                    ? 'No merchant notifications yet'
                    : 'No updates right now'}
                </p>
                <p className="text-[11px] text-noir-500 leading-relaxed max-w-xs mx-auto">
                  {isSeller
                    ? 'New incoming customer orders, cancellation requests, and buyer inquiries will appear here.'
                    : 'Your package delivery updates, wallet rewards, and price drop alerts will appear here.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleMarkAsRead(n.id, n.link, n)}
                  className={`p-3.5 hover:bg-noir-800/50 transition-colors cursor-pointer flex items-start gap-3 ${
                    !n.isRead ? 'bg-gold-500/5' : ''
                  }`}
                >
                  <div className="mt-0.5 w-6 h-6 rounded bg-noir-800 flex items-center justify-center shrink-0">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-1">
                      <p
                        className={`text-xs font-sans font-semibold truncate ${
                          !n.isRead ? 'text-noir-100 font-bold' : 'text-noir-300'
                        }`}
                      >
                        {n.title}
                      </p>
                      <span className="text-[10px] font-mono text-noir-600 shrink-0">
                        {new Date(n.createdAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] font-sans text-noir-400 line-clamp-2 mt-0.5 leading-snug">
                      {n.message}
                    </p>
                  </div>
                  {!n.isRead && (
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-500 shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Role-Specific Footer */}
          <div className="p-2.5 bg-noir-950 border-t border-noir-800 text-center">
            <span className="text-[10px] font-mono text-noir-500">
              {isSeller
                ? '🏪 Seller Portal live dispatch & order inbox'
                : '🛡️ Private Client tracking & concierge updates'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
