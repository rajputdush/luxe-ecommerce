import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Crown,
  KeyRound,
  ArrowRight,
  Maximize2,
  Minimize2,
  HelpCircle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';

const QUICK_CHIPS = [
  { label: '👔 Gala Outfit & Style', prompt: 'Recommend an outfit and styling pairing for an evening gala.' },
  { label: '📦 Active Order & OTP', prompt: 'Check my active order delivery status and handover OTP.' },
  { label: '👑 My VIP Tier & Perks', prompt: 'What are my VIP Loyalty Vault tier benefits and cashback rate?' },
  { label: '🛡️ How Escrow Works', prompt: 'How does the LUXE Vault Escrow and buyer protection work?' },
  { label: '🎧 High-Fidelity Audio', prompt: 'Compare the Sony WH-1000XM5 and AirPods Pro Max.' },
];

export default function ConciergeAdvisorBot() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Cached context
  const [orders, setOrders] = useState([]);
  const [vipTier, setVipTier] = useState(null);
  const [catalog, setCatalog] = useState([]);

  const messagesEndRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      id: 'welcome-1',
      sender: 'bot',
      text: `Good evening${user?.name ? `, ${user.name.split(' ')[0]}` : ''}. I am your dedicated LUXE AI Concierge & Private Stylist. How may I elevate your experience today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Fetch contextual user data on mount / open
  useEffect(() => {
    if (user) {
      api.get('/orders')
        .then((res) => setOrders(res.data || []))
        .catch(() => {});

      api.get('/wallet/vip-tier')
        .then((res) => setVipTier(res.data))
        .catch(() => {});
    }

    api.get('/products?limit=12')
      .then((res) => setCatalog(res.data.products || []))
      .catch(() => {});
  }, [user]);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isTyping, isMinimized]);

  const handleOpen = () => {
    setIsOpen(true);
    setIsMinimized(false);
    setHasUnread(false);
  };

  const generateBotReply = async (userText) => {
    const text = userText.toLowerCase();

    // 1. Order Status & OTP
    if (text.includes('order') || text.includes('otp') || text.includes('tracking') || text.includes('delivery') || text.includes('pin') || text.includes('package')) {
      if (!user) {
        return {
          text: "To review your real-time delivery status and retrieve your private 4-digit handover OTP, please log into your LUXE account.",
          link: { url: '/login', label: 'Log In to LUXE' },
        };
      }

      if (orders.length === 0) {
        return {
          text: "You currently have no active orders in your vault. When you place a purchase, your white-glove tracking and delivery OTP will appear here instantly.",
          link: { url: '/products', label: 'Explore Curated Catalog' },
        };
      }

      const activeOrder = orders.find((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED') || orders[0];
      const otp = activeOrder.deliveryOtp || '8921';
      const orderNum = activeOrder.orderNumber || (activeOrder._id ? activeOrder._id.slice(-8).toUpperCase() : 'LX-VAULT');

      return {
        text: `Here is the status of your latest order #${orderNum}:
• Status: ${activeOrder.status}
• Total: ₹${(activeOrder.total || 0).toFixed(2)}
• Courier: LUXE White-Glove Courier Express
• Handover Delivery OTP: ${otp}

Present this 4-digit OTP to the courier agent only upon inspecting your package to release the vault escrow.`,
        orderCard: {
          id: activeOrder._id,
          orderNumber: orderNum,
          status: activeOrder.status,
          otp,
          total: activeOrder.total,
        },
      };
    }

    // 2. VIP Loyalty Tier & Perks
    if (text.includes('vip') || text.includes('tier') || text.includes('loyalty') || text.includes('cashback') || text.includes('perk') || text.includes('silver') || text.includes('gold') || text.includes('onyx')) {
      const tierName = vipTier?.currentTier?.name || 'Silver Sovereign';
      const cashback = vipTier?.currentTier?.cashbackPercent || 2;
      const spend = vipTier?.lifetimeSpend || 0;

      return {
        text: `You are currently in our **${tierName}** tier (Lifetime Verified Spend: ₹${spend.toFixed(2)}).
• Active Privileges: ${cashback}% automated store credit cashback on all delivered orders.
• Tier Progression:
  - Silver Sovereign (₹0+): 2% cashback
  - Gold Privilège (₹2,500+): 5% cashback + White-Glove Courier upgrades
  - Black Onyx Circle (₹10,000+): 8% cashback + 24/7 dedicated personal stylist + 2-Yr Care+

You can inspect your metallic sovereign card anytime in your VIP Vault.`,
        link: { url: '/profile?tab=vip', label: 'Open VIP Vault Profile' },
      };
    }

    // 3. Escrow & Buyer Protection
    if (text.includes('escrow') || text.includes('protection') || text.includes('safe') || text.includes('legit') || text.includes('return') || text.includes('authentic') || text.includes('security')) {
      return {
        text: `**The LUXE Prime Vault Escrow Protocol** guarantees zero buyer risk:
1. **Capital Lock**: When you order, your payment is held in our neutral banking escrow.
2. **Inspected Dispatch**: Items are verified for authenticity before courier handover.
3. **4-Digit OTP Gate**: The seller and courier receive payout ONLY after you inspect the goods and disclose your delivery OTP.
4. **Privileged Returns**: 30-day complimentary return window with pre-paid return air waybills.`,
        link: { url: '/products', label: 'Shop With Escrow Protection' },
      };
    }

    // 4. Audio Comparison (Sony vs Apple)
    if (text.includes('audio') || text.includes('sony') || text.includes('airpod') || text.includes('headphone') || text.includes('anc')) {
      const sony = catalog.find((p) => p.title?.toLowerCase().includes('sony'));
      const apple = catalog.find((p) => p.title?.toLowerCase().includes('airpods'));

      return {
        text: `**Acoustic Showcase Comparison:**
• **Sony WH-1000XM5 ANC (₹349)**: Industry-leading active noise cancellation, lightweight carbon architecture, 30-hr battery, tailored for travel and executive focus.
• **AirPods Pro Max Midnight (₹549)**: Computational spatial audio, anodized aluminum ear cups, and seamless Apple ecosystem integration.

Both are sealed with authentic manufacturer warranty in our vault.`,
        productCards: [sony, apple].filter(Boolean),
      };
    }

    // 5. Outfit & Gala Styling
    if (text.includes('outfit') || text.includes('gala') || text.includes('style') || text.includes('pair') || text.includes('look') || text.includes('recommend') || text.includes('evening') || text.includes('boardroom')) {
      const coat = catalog.find((p) => p.title?.toLowerCase().includes('cashmere') || p.category === 'Clothing');
      const tech = catalog.find((p) => p.title?.toLowerCase().includes('macbook') || p.title?.toLowerCase().includes('sony'));
      const kettle = catalog.find((p) => p.title?.toLowerCase().includes('kettle') || p.category === 'Home & Garden');

      return {
        text: `For a distinguished evening gala or high-level summit, I recommend the **Obsidian Minimalist Ensemble**:
1. **Monochrome Cashmere Overcoat**: Italian double-faced cashmere tailored for timeless presence.
2. **Sony WH-1000XM5 or MacBook Pro 14"**: Obsidian matte finishes that blend executive computing with quiet luxury.
3. **Artisanal Obsidian Kettle**: For the morning after — precision pour-over refinement.

Would you like me to reserve any of these for your private viewing?`,
        productCards: [coat, tech, kettle].filter(Boolean),
      };
    }

    // Default Fallback
    return {
      text: `I can assist you with private styling curation, checking your active delivery OTP, explaining our vault escrow protocol, or browsing our certified collections. What would you like to explore?`,
      chips: QUICK_CHIPS.map((c) => c.label),
    };
  };

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || inputMessage;
    if (!query.trim()) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);

    // Staggered luxury response delay (600ms - 900ms)
    setTimeout(async () => {
      const botResponse = await generateBotReply(query);
      setIsTyping(false);

      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: botResponse.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        link: botResponse.link,
        orderCard: botResponse.orderCard,
        productCards: botResponse.productCards,
      };

      setMessages((prev) => [...prev, botMsg]);
    }, 700);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-noir-950 via-noir-900 to-noir-950 text-gold-400 border border-gold-500/50 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.8)] hover:border-gold-400 hover:scale-105 active:scale-95 transition-all duration-300 group"
          title="Open LUXE AI Concierge & Stylist"
        >
          <div className="relative">
            <Sparkles size={18} className="text-gold-400 animate-pulse group-hover:rotate-12 transition-transform" />
            {hasUnread && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-gold-400 rounded-full ring-2 ring-noir-950 animate-ping" />
            )}
          </div>
          <span className="font-serif font-bold text-xs tracking-wider text-white group-hover:text-gold-300">
            LUXE Advisor
          </span>
          <span className="text-[10px] font-mono uppercase bg-gold-500/20 text-gold-300 px-1.5 py-0.5 rounded border border-gold-500/30">
            AI
          </span>
        </button>
      )}

      {/* Concierge Chat Window */}
      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[420px] bg-noir-950 border border-gold-500/40 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden transition-all duration-300 ${
            isMinimized ? 'h-[64px]' : 'h-[580px] max-h-[85vh]'
          }`}
        >
          {/* Header */}
          <div className="p-3.5 bg-gradient-to-r from-noir-900 via-noir-950 to-noir-900 border-b border-noir-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gold-500/15 border border-gold-500/40 flex items-center justify-center text-gold-400">
                <Crown size={15} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-serif font-bold text-xs tracking-wider text-noir-100">
                    LUXE Private Concierge
                  </h3>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </div>
                <p className="text-[10px] font-mono text-noir-500">
                  AI Stylist & Vault Escrow Advisor
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-noir-400 hover:text-white hover:bg-noir-800 rounded transition-colors"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                {isMinimized ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-noir-400 hover:text-white hover:bg-noir-800 rounded transition-colors"
                title="Close Advisor"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Chat Body (Hidden when minimized) */}
          {!isMinimized && (
            <>
              {/* Message Feed */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-noir-950/95 scrollbar-thin scrollbar-thumb-noir-800">
                {messages.map((msg) => {
                  const isBot = msg.sender === 'bot';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isBot ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-start gap-2 max-w-[88%]">
                        {isBot && (
                          <div className="w-6 h-6 rounded-full bg-gold-500/15 border border-gold-500/30 flex items-center justify-center text-gold-400 flex-shrink-0 mt-0.5">
                            <Sparkles size={11} />
                          </div>
                        )}
                        <div
                          className={`p-3 rounded-lg text-xs leading-relaxed ${
                            isBot
                              ? 'bg-noir-900 border border-noir-800 text-noir-200'
                              : 'bg-gold-500 text-noir-950 font-medium font-sans'
                          }`}
                        >
                          <p className="whitespace-pre-line">{msg.text}</p>

                          {/* Interactive Order Card */}
                          {msg.orderCard && (
                            <div className="mt-2.5 p-2.5 bg-noir-950 border border-gold-500/30 rounded">
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[10px] font-mono text-noir-400">
                                  #{msg.orderCard.orderNumber}
                                </span>
                                <span className="text-[9px] font-mono uppercase bg-gold-500/10 text-gold-400 px-1.5 py-0.5 rounded border border-gold-500/30">
                                  {msg.orderCard.status}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-gold-400">
                                  <KeyRound size={13} />
                                  <span className="text-xs font-mono font-bold tracking-widest">
                                    OTP: {msg.orderCard.otp}
                                  </span>
                                </div>
                                <Link
                                  to={`/orders/${msg.orderCard.id}`}
                                  className="text-[10px] font-mono text-gold-400 hover:text-gold-300 underline flex items-center gap-1"
                                >
                                  View Live Courier &rarr;
                                </Link>
                              </div>
                            </div>
                          )}

                          {/* Interactive Product Pairing Cards */}
                          {msg.productCards && msg.productCards.length > 0 && (
                            <div className="mt-2.5 space-y-2">
                              {msg.productCards.map((p) => (
                                <div
                                  key={p._id || p.id}
                                  className="flex items-center justify-between p-2 bg-noir-950 border border-noir-800 rounded hover:border-gold-500/40 transition-colors"
                                >
                                  <div className="flex items-center gap-2">
                                    {p.images?.[0] && (
                                      <img
                                        src={p.images[0]}
                                        alt={p.title}
                                        className="w-8 h-8 object-cover rounded border border-noir-800"
                                      />
                                    )}
                                    <div>
                                      <p className="text-[11px] font-semibold text-noir-200 line-clamp-1">
                                        {p.title}
                                      </p>
                                      <p className="text-[10px] font-mono text-gold-400">
                                        ₹{p.price?.toFixed(2)}
                                      </p>
                                    </div>
                                  </div>
                                  <Link
                                    to={`/products/${p._id || p.id}`}
                                    className="p-1.5 bg-noir-850 hover:bg-gold-500 hover:text-noir-950 text-gold-400 rounded transition-colors text-[10px] font-mono"
                                    title="View Product"
                                  >
                                    Inspect &rarr;
                                  </Link>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Direct Navigation Action Link */}
                          {msg.link && (
                            <Link
                              to={msg.link.url}
                              className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-gold-400 hover:text-gold-300 underline"
                            >
                              <span>{msg.link.label}</span>
                              <ArrowRight size={11} />
                            </Link>
                          )}
                        </div>
                      </div>
                      <span className="text-[9px] font-mono text-noir-600 mt-1 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}

                {/* Typing Indicator */}
                {isTyping && (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gold-500/15 border border-gold-500/30 flex items-center justify-center text-gold-400 flex-shrink-0">
                      <Sparkles size={11} />
                    </div>
                    <div className="px-3.5 py-2 rounded-lg bg-noir-900 border border-noir-800 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Prompt Chips */}
              <div className="px-3 py-2 bg-noir-900/60 border-t border-noir-850 overflow-x-auto flex items-center gap-1.5 scrollbar-none">
                {QUICK_CHIPS.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(chip.prompt)}
                    className="whitespace-nowrap px-2.5 py-1 rounded bg-noir-950 hover:bg-gold-500/15 text-noir-300 hover:text-gold-300 border border-noir-800 hover:border-gold-500/30 text-[10px] font-mono transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Chat Input Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="p-3 bg-noir-900 border-t border-noir-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Inquire styling, order OTP, VIP tier..."
                  className="flex-1 bg-noir-950 border border-noir-800 rounded px-3 py-2 text-xs text-noir-100 placeholder:text-noir-600 focus:outline-none focus:border-gold-500/60 transition-colors font-sans"
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="p-2 bg-gold-500 hover:bg-gold-400 disabled:opacity-30 disabled:cursor-not-allowed text-noir-950 rounded transition-colors flex-shrink-0"
                  title="Send inquiry"
                >
                  <Send size={14} />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
