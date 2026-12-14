import { Link } from 'react-router-dom';

export function SiteFooter() {
  return (
    <footer className="bg-[#10283F] text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <Link to="/" className="text-lg font-bold tracking-tight text-white">
              Lens Bazzar
            </Link>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              B2B contact lens distribution platform and exclusive optometrist business network initially serving Telangana and Andhra Pradesh, India.
            </p>
            <p className="text-[11px] text-[#E5F4F6]/80 leading-relaxed pt-1">
              Development Preview: Displayed prices, inventory counts, and specifications are clearly labelled sample demo figures.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#E5F4F6] mb-3.5">Catalogue</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/catalogue" className="hover:text-white">All Contact Lenses</Link></li>
              <li><Link to="/brands" className="hover:text-white">Brand Directory</Link></li>
              <li><Link to="/categories/daily-disposable" className="hover:text-white">Daily Disposable</Link></li>
              <li><Link to="/categories/monthly-disposable" className="hover:text-white">Monthly Disposable</Link></li>
              <li><Link to="/categories/toric-lenses" className="hover:text-white">Toric &amp; Astigmatism</Link></li>
              <li><Link to="/categories/lens-care-solutions" className="hover:text-white">Lens Care Solutions</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#E5F4F6] mb-3.5">Business &amp; Network</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/register/business" className="hover:text-white">Become a Business Partner</Link></li>
              <li><Link to="/optom-network" className="hover:text-white">Exclusive Optom Network</Link></li>
              <li><Link to="/register/invite" className="hover:text-white">Redeem Invitation Code</Link></li>
              <li><Link to="/login" className="hover:text-white">Partner &amp; Optom Login</Link></li>
              <li><Link to="/about" className="hover:text-white">About Lens Bazzar</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Regional Desk</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#E5F4F6] mb-3.5">Policies &amp; Compliance</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link to="/shipping-policy" className="hover:text-white">Shipping &amp; Dispatch Policy</Link></li>
              <li><Link to="/returns-policy" className="hover:text-white">Return &amp; Cancellation Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Lens Bazzar. Hyderabad Regional Hub — Telangana &amp; Andhra Pradesh.</p>
          <p>B2B Optical Commerce &amp; Optometry Practice Infrastructure</p>
        </div>
      </div>
    </footer>
  );
}
