import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { UserRole } from '../../../packages/shared/types';

export function SiteHeader() {
  const [announcementOpen, setAnnouncementOpen] = useState(true);
  const [megaMenu, setMegaMenu] = useState<'brands' | 'categories' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const navigate = useNavigate();
  const { user, authenticated } = useAuth();
  const { cartItems, setIsCartOpen } = useStore();

  const { data: meta } = useQuery({
    queryKey: ['catalogue', 'meta'],
    queryFn: api.getCatalogueMeta,
    staleTime: 60_000,
  });

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/catalogue');
  };

  const roleActionLabel = authenticated
    ? user?.role === UserRole.VERIFIED_BUSINESS
      ? 'Partner Portal'
      : user?.role === UserRole.VERIFIED_OPTOMETRIST
        ? 'Optom Portal'
        : user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN
          ? 'Admin Portal'
          : 'Account Status'
    : 'Business Login';

  return (
    <div
      className="sticky top-0 z-40 bg-white border-b border-slate-200"
      onMouseLeave={() => setMegaMenu(null)}
    >
      {announcementOpen && (
        <div className="bg-[#10283F] text-white h-8 sm:h-9 px-3 sm:px-4 flex items-center justify-between text-[11px] sm:text-xs">
          <div className="mx-auto flex items-center gap-3 min-w-0">
            <span className="truncate">
              B2B Optical Distribution across Telangana &amp; Andhra Pradesh · Sample demo catalogue active
            </span>
            <Link
              to="/register/business"
              className="hidden sm:inline-block underline underline-offset-2 text-[#E5F4F6] hover:text-white whitespace-nowrap shrink-0"
            >
              Partner Registration
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setAnnouncementOpen(false)}
            aria-label="Dismiss announcement bar"
            className="ml-2 p-1 rounded hover:bg-white/10 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <header className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-[#10283F]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link
            to="/"
            className="text-base sm:text-xl font-bold tracking-tight text-[#10283F] whitespace-nowrap shrink-0"
          >
            Lens Bazzar
          </Link>
        </div>

        {/* Zone 2: Primary Nav Links + Mega Menu Triggers */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <Link
            to="/catalogue"
            className="hover:text-[#10283F] transition-colors whitespace-nowrap shrink-0"
          >
            Catalogue
          </Link>

          <button
            type="button"
            onMouseEnter={() => setMegaMenu('brands')}
            onClick={() => setMegaMenu((m) => (m === 'brands' ? null : 'brands'))}
            aria-expanded={megaMenu === 'brands'}
            className="inline-flex items-center gap-1 hover:text-[#10283F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Brands
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onMouseEnter={() => setMegaMenu('categories')}
            onClick={() => setMegaMenu((m) => (m === 'categories' ? null : 'categories'))}
            aria-expanded={megaMenu === 'categories'}
            className="inline-flex items-center gap-1 hover:text-[#10283F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Categories
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <Link
            to="/optom-network"
            className="hover:text-[#10283F] transition-colors whitespace-nowrap shrink-0"
          >
            Optom Network
          </Link>

          <Link
            to="/about"
            className="hover:text-[#10283F] transition-colors whitespace-nowrap shrink-0"
          >
            About
          </Link>
        </nav>

        {/* Zone 3: Search, Cart, and Primary Account Action */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex items-center relative w-52 xl:w-64"
          >
            <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search lens, brand or SKU"
              aria-label="Search contact lenses, brands or SKU"
              className="h-9 w-full rounded-lg border border-slate-200 bg-[#F7F9FC] pl-9 pr-3 text-xs text-[#10283F] placeholder:text-slate-400 focus:border-[#087F8C] focus:bg-white focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Open product search"
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-[#10283F]"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open purchase request cart (${cartCount} items)`}
            className="relative inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-[#10283F] hover:bg-[#F7F9FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-[#087F8C]" />
            <span className="hidden sm:inline">Cart</span>
            <span className="tabular-nums font-semibold text-[#087F8C]">({cartCount})</span>
          </button>

          <Link
            to={authenticated ? '/portal' : '/login'}
            className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg bg-[#10283F] px-3 sm:px-4 text-xs font-medium text-white hover:bg-[#1D3D5C] transition-colors whitespace-nowrap shrink-0"
          >
            {authenticated && <UserCheck className="h-3.5 w-3.5 text-[#E5F4F6]" />}
            <span className="sm:hidden">{authenticated ? 'Portal' : 'Login'}</span>
            <span className="hidden sm:inline">{roleActionLabel}</span>
          </Link>
        </div>
      </header>

      {/* Mobile Search Bar */}
      {searchOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search lens, brand, or SKU..."
              aria-label="Search contact lenses"
              className="h-10 flex-1 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 text-sm text-[#10283F]"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#087F8C] text-white text-sm font-medium"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Desktop Mega Menu */}
      {megaMenu && (
        <div className="hidden lg:block border-t border-slate-200 bg-white shadow-lg">
          <div className="mx-auto max-w-7xl px-8 py-6">
            {megaMenu === 'brands' ? (
              <div className="grid grid-cols-4 gap-6">
                <div className="col-span-1 border-r border-slate-100 pr-6">
                  <p className="text-xs font-semibold text-[#087F8C]">Brand Directory</p>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Browse sample distributor portfolios across leading global optical manufacturers.
                  </p>
                  <Link
                    to="/brands"
                    onClick={() => setMegaMenu(null)}
                    className="mt-4 inline-block text-xs font-semibold text-[#10283F] underline underline-offset-4 hover:text-[#087F8C]"
                  >
                    View all brands
                  </Link>
                </div>
                <div className="col-span-3 grid grid-cols-3 gap-4">
                  {(meta?.brands ?? []).map((brand) => (
                    <Link
                      key={brand.id}
                      to={`/brands/${brand.slug}`}
                      onClick={() => setMegaMenu(null)}
                      className="rounded-lg border border-slate-100 p-3.5 hover:border-[#087F8C]/40 hover:bg-[#F7F9FC] transition-colors"
                    >
                      <p className="text-sm font-semibold text-[#10283F]">{brand.name}</p>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                        {brand.portfolioFocus}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-8">
                {(['schedule', 'modality', 'care'] as const).map((group) => (
                  <div key={group}>
                    <p className="text-xs font-semibold text-[#087F8C] mb-3">
                      {group === 'schedule'
                        ? 'Replacement Schedule'
                        : group === 'modality'
                          ? 'Optical Modality'
                          : 'Lens Care & Clinic Supplies'}
                    </p>
                    <ul className="space-y-2">
                      {(meta?.categories ?? [])
                        .filter((c) => c.group === group)
                        .map((cat) => (
                          <li key={cat.id}>
                            <Link
                              to={`/categories/${cat.slug}`}
                              onClick={() => setMegaMenu(null)}
                              className="block text-sm text-[#10283F] hover:text-[#087F8C] transition-colors"
                            >
                              {cat.name}
                            </Link>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <nav className="flex flex-col space-y-2">
            <Link
              to="/catalogue"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F] border-b border-slate-100"
            >
              All Products Catalogue
            </Link>
            <Link
              to="/brands"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F] border-b border-slate-100"
            >
              Brand Directory
            </Link>
            <Link
              to="/register/business"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F] border-b border-slate-100"
            >
              Become a Business Partner
            </Link>
            <Link
              to="/optom-network"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F] border-b border-slate-100"
            >
              Exclusive Optom Network
            </Link>
            <Link
              to="/register/invite"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F] border-b border-slate-100"
            >
              Redeem Invitation Code
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F] border-b border-slate-100"
            >
              About Lens Bazzar
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 text-sm font-medium text-[#10283F]"
            >
              Contact Regional Desk
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
