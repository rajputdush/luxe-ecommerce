import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Register from './pages/Register';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Seller from './pages/Seller';
import SellerRegister from './pages/SellerRegister';
import Courier from './pages/Courier';
import CourierRegister from './pages/CourierRegister';
import NotFound from './pages/NotFound';
import ConciergeAdvisorBot from './components/ConciergeAdvisorBot';

// Protected route wrapper
function ProtectedRoute({ children, adminOnly = false, sellerOnly = false, courierOnly = false }) {
  const { user, isAdmin, isSeller, isCourier } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  if (sellerOnly && !isSeller && !isAdmin) return <Navigate to="/seller/register" replace />;
  if (sellerOnly && isSeller && !isAdmin && user.merchant?.status !== 'APPROVED') {
    return <Navigate to="/seller/register" replace />;
  }
  if (courierOnly && !isCourier && !isAdmin && !isSeller) {
    return (
      <div className="min-h-screen bg-slate-100/70 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-32 pb-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl p-6 sm:p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-gold-400 mx-auto flex items-center justify-center">
            <span className="text-2xl">🔒</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-gold-400 bg-amber-50 dark:bg-gold-500/10 px-2.5 py-0.5 rounded border border-amber-300 dark:border-gold-500/30">
              Courier Security Zone
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-noir-50 mt-2">
              Access Restricted: Logistics Staff Only
            </h2>
            <p className="text-xs text-slate-600 dark:text-noir-400 mt-1.5 leading-relaxed">
              This terminal is strictly reserved for authorized courier fleet drivers, logistics agents, and dispatch admins. Customers cannot access delivery manifests or PIN verification terminals.
            </p>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-noir-950 rounded-xl border border-slate-200 dark:border-noir-800 text-xs text-left space-y-1">
            <p className="text-slate-500 dark:text-noir-400">Current Session:</p>
            <p className="font-bold text-slate-900 dark:text-noir-100">{user.name} ({user.email})</p>
            <p className="text-[11px] text-amber-700 dark:text-gold-400 font-semibold">Active Role: {user.role || 'CUSTOMER'}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href="/"
              className="px-4 py-2.5 bg-slate-100 dark:bg-noir-800 hover:bg-slate-200 text-slate-700 dark:text-noir-200 text-xs font-bold rounded-xl transition-colors text-center block"
            >
              Return Home
            </a>
            <a
              href="/login?redirect=/courier"
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm text-center block"
            >
              Staff Sign In
            </a>
          </div>
        </div>
      </div>
    );
  }
  return children;
}

// Layout with Navbar + Footer
function Layout({ children }) {
  return (
    <div className="grain-overlay">
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

// Auth pages (no footer/navbar)
function AuthLayout({ children }) {
  return <div className="grain-overlay">{children}</div>;
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <ScrollToTop />
          <ConciergeAdvisorBot />
          <Routes>
            {/* Auth pages */}
            <Route path="/login"    element={<AuthLayout><Login /></AuthLayout>} />
            <Route path="/register" element={<AuthLayout><Register /></AuthLayout>} />

            {/* Main layout pages */}
            <Route path="/" element={<Layout><Home /></Layout>} />
            <Route path="/products" element={<Layout><Products /></Layout>} />
            <Route path="/products/:id" element={<Layout><ProductDetail /></Layout>} />
            <Route path="/cart" element={<Layout><Cart /></Layout>} />
            <Route path="/wishlist" element={<Layout><ProtectedRoute><Wishlist /></ProtectedRoute></Layout>} />

            {/* Protected */}
            <Route path="/checkout" element={<Layout><ProtectedRoute><Checkout /></ProtectedRoute></Layout>} />
            <Route path="/orders"   element={<Layout><ProtectedRoute><Orders /></ProtectedRoute></Layout>} />
            <Route path="/orders/:id" element={<Layout><ProtectedRoute><OrderDetail /></ProtectedRoute></Layout>} />
            <Route path="/profile"  element={<Layout><ProtectedRoute><Profile /></ProtectedRoute></Layout>} />

            {/* Seller routes */}
            <Route path="/seller/register" element={<Layout><SellerRegister /></Layout>} />
            <Route path="/become-a-seller" element={<Layout><SellerRegister /></Layout>} />
            <Route path="/seller"   element={<Layout><ProtectedRoute sellerOnly><Seller /></ProtectedRoute></Layout>} />

            {/* Courier Delivery Fleet Portal - PROTECTED */}
            <Route path="/courier/register" element={<Layout><CourierRegister /></Layout>} />
            <Route path="/become-a-courier" element={<Layout><CourierRegister /></Layout>} />
            <Route
              path="/courier"
              element={
                <Layout>
                  <ProtectedRoute courierOnly>
                    <Courier />
                  </ProtectedRoute>
                </Layout>
              }
            />

            {/* Admin only */}
            <Route path="/admin" element={<Layout><ProtectedRoute adminOnly><Admin /></ProtectedRoute></Layout>} />

            {/* 404 */}
            <Route path="*" element={<Layout><NotFound /></Layout>} />
          </Routes>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
