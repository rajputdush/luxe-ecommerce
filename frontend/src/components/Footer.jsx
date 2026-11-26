import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-900 dark:bg-noir-950 text-slate-300 dark:text-noir-400 border-t border-slate-800 dark:border-noir-800 mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-10">
          <div className="col-span-1 sm:col-span-2 md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 bg-gold-500 flex items-center justify-center shadow-sm">
                <span className="font-display font-bold text-noir-950 text-sm">L</span>
              </div>
              <div className="flex flex-col">
                <span className="font-display text-lg text-noir-50 tracking-[0.2em] uppercase leading-none font-bold">LUXE</span>
                <span className="text-[9px] font-mono tracking-[0.25em] text-noir-400 uppercase mt-1 leading-none font-medium">LUXE PRIME</span>
              </div>
            </div>
            <p className="text-slate-400 dark:text-noir-500 text-sm leading-relaxed max-w-xs">
              Curating premium products for the discerning customer. Quality, elegance, and trust — delivered.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-mono tracking-widest uppercase text-slate-300 dark:text-noir-400 mb-4 font-bold">Shop</h4>
            <ul className="space-y-2">
              {['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports'].map((cat) => (
                <li key={cat}>
                  <Link to={`/products?category=${cat}`} className="text-sm text-slate-400 hover:text-amber-400 dark:text-noir-500 dark:hover:text-gold-400 transition-colors">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-mono tracking-widest uppercase text-slate-300 dark:text-noir-400 mb-4 font-bold">Account</h4>
            <ul className="space-y-2">
              {[['Profile', '/profile'], ['My Orders', '/orders'], ['Cart', '/cart'], ['Login', '/login']].map(([label, href]) => (
                <li key={label}>
                  <Link to={href} className="text-sm text-slate-400 hover:text-amber-400 dark:text-noir-500 dark:hover:text-gold-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-mono tracking-widest uppercase text-slate-300 dark:text-noir-400 mb-4 font-bold">Sell On LUXE</h4>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/seller/register"
                  className="text-sm text-amber-400 hover:text-amber-300 dark:text-gold-400 dark:hover:text-gold-300 font-medium transition-colors flex items-center gap-1.5"
                >
                  Become a Seller →
                </Link>
              </li>
              <li>
                <Link
                  to="/seller"
                  className="text-sm text-slate-400 hover:text-amber-400 dark:text-noir-500 dark:hover:text-gold-400 transition-colors"
                >
                  Seller Central
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 dark:border-noir-900 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-500 dark:text-noir-600 font-mono">© 2026 LUXE Commerce. All rights reserved.</p>
          <p className="text-xs text-slate-500 dark:text-noir-600 font-mono">Enterprise E-Commerce Platform</p>
        </div>
      </div>
    </footer>
  );
}
