import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-noir-950 border-t border-noir-800 mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-gold-500 flex items-center justify-center">
                <span className="font-display font-bold text-noir-950 text-sm">L</span>
              </div>
              <span className="font-display text-xl text-noir-50 tracking-widest uppercase">LUXE</span>
            </div>
            <p className="text-noir-500 text-sm leading-relaxed max-w-xs">
              Curating premium products for the discerning customer. Quality, elegance, and trust — delivered.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-mono tracking-widest uppercase text-noir-400 mb-4">Shop</h4>
            <ul className="space-y-2">
              {['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports'].map((cat) => (
                <li key={cat}>
                  <Link to={`/products?category=${cat}`} className="text-sm text-noir-500 hover:text-gold-400 transition-colors">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-mono tracking-widest uppercase text-noir-400 mb-4">Account</h4>
            <ul className="space-y-2">
              {[['Profile', '/profile'], ['My Orders', '/orders'], ['Cart', '/cart'], ['Login', '/login']].map(([label, href]) => (
                <li key={label}>
                  <Link to={href} className="text-sm text-noir-500 hover:text-gold-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-noir-900 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-noir-600 font-mono">© 2024 LUXE Commerce. All rights reserved.</p>
          <p className="text-xs text-noir-600 font-mono">Built with MERN Stack + Vite + Tailwind CSS</p>
        </div>
      </div>
    </footer>
  );
}
