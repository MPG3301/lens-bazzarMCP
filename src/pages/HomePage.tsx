import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronDown, MapPin, ShieldCheck, Layers, FileText } from 'lucide-react';
import { api } from '../lib/api';
import { IMG_HERO, IMG_OPTOM_CLINIC } from '../../packages/shared/demoData';
import { ProductCard } from '../components/catalogue/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';

const FAQS = [
  {
    q: 'Who can register as a Lens Bazzar B2B business partner?',
    a: 'Optical retail stores, eye clinics, optometry practices, eye hospitals, and sub-distributors operating in Telangana and Andhra Pradesh (and waitlist regions across India) can apply with business details and supporting trade documentation.',
  },
  {
    q: 'Why are wholesale prices hidden on the public website?',
    a: 'Trade pricing is confidential commercial information reserved exclusively for verified business partners and verified optometrists. Public visitors see sample MRP only until an account passes verification.',
  },
  {
    q: 'How does wholesale ordering work on Lens Bazzar?',
    a: 'Verified partners select exact manufacturer-supported SKUs or use the bulk SKU matrix to submit a Purchase Request. There is no compulsory online payment at submission—our team confirms stock batch expiry, trade pricing, and dispatch before final GST invoicing.',
  },
  {
    q: 'How do optometrists join the Exclusive Optom Network?',
    a: 'Optometrists may submit an Expression of Interest on the Optom Network page. Submitting interest does not automatically grant access; authorised staff issue an invitation code after reviewing practice credentials.',
  },
];

export function HomePage() {
  const [activeTab, setActiveTab] = useState<'featured' | 'new'>('featured');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: meta } = useQuery({
    queryKey: ['catalogue', 'meta'],
    queryFn: api.getCatalogueMeta,
  });

  const { data: productsRes, isLoading } = useQuery({
    queryKey: ['products', 'home'],
    queryFn: () => api.getProducts({ sortBy: 'featured' }),
  });

  const allProducts = productsRes?.products ?? [];
  const displayedProducts =
    activeTab === 'featured'
      ? allProducts.filter((p) => p.isFeatured).slice(0, 6)
      : allProducts.filter((p) => p.isNewArrival).slice(0, 6);

  return (
    <div className="bg-[#F7F9FC]">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#087F8C] tracking-wide">
                Telangana &amp; Andhra Pradesh Optical Distribution
              </p>
              <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-[#10283F] leading-[1.12] text-balance">
                Better vision. Better business.
              </h1>
              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                A multi-brand B2B contact lens commerce platform and invitation-only optometrist network designed for optical retailers, eye clinics, and practitioners across Telangana and Andhra Pradesh.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/catalogue"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#10283F] px-6 text-sm font-semibold text-white hover:bg-[#1D3D5C] transition-colors whitespace-nowrap shrink-0"
                >
                  Shop for your business
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register/business"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-[#10283F] hover:bg-[#F7F9FC] transition-colors whitespace-nowrap shrink-0"
                >
                  Become a business partner
                </Link>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs text-slate-600">
                <div>
                  <p className="font-semibold text-[#10283F]">Manufacturer SKUs</p>
                  <p className="mt-1 leading-relaxed">
                    Parent-product and validated child-SKU power selection.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#10283F]">Verified B2B Rates</p>
                  <p className="mt-1 leading-relaxed">
                    Wholesale pricing isolated strictly behind partner approval.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#10283F]">Purchase Requests</p>
                  <p className="mt-1 leading-relaxed">
                    Batch &amp; pricing confirmation prior to GST invoicing.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-[#E5F4F6]">
                <img
                  src={IMG_HERO}
                  alt="Precision contact lens blister packs arranged on an optical tray"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Category Navigation */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-[#10283F]">Browse by category</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Replacement schedules, specialty modalities, and sterile lens care.
            </p>
          </div>
          <Link
            to="/catalogue"
            className="text-sm font-semibold text-[#087F8C] hover:text-[#06636D] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            View full catalogue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {(meta?.categories ?? []).map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-[#087F8C]/50 hover:shadow-sm transition-all"
            >
              <p className="text-sm font-semibold text-[#10283F] group-hover:text-[#087F8C] transition-colors">
                {cat.name}
              </p>
              <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                {cat.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Brands */}
      <section className="bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-[#10283F]">Portfolio brands</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Sample multi-brand optical catalogue entries for B2B evaluation.
              </p>
            </div>
            <Link
              to="/brands"
              className="text-sm font-semibold text-[#087F8C] hover:text-[#06636D] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Brand directory
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(meta?.brands ?? []).filter((b) => b.isFeatured).map((brand) => (
              <Link
                key={brand.id}
                to={`/brands/${brand.slug}`}
                className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-6 hover:bg-white hover:border-[#087F8C]/50 transition-all"
              >
                <p className="text-xs font-medium text-[#087F8C]">Sample Catalogue Brand</p>
                <h3 className="mt-2 text-lg font-bold text-[#10283F]">{brand.name}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{brand.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#10283F]">
                  Explore SKUs
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products & New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-[#10283F]">Contact lens &amp; care showcase</h2>
            <p className="mt-1 text-sm text-slate-600">
              Sample MRP shown publicly. Sign in as a verified partner to inspect B2B rates.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('featured')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'featured'
                  ? 'bg-white text-[#10283F] shadow-sm'
                  : 'text-slate-600 hover:text-[#10283F]'
              }`}
            >
              Featured Products
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'new'
                  ? 'bg-white text-[#10283F] shadow-sm'
                  : 'text-slate-600 hover:text-[#10283F]'
              }`}
            >
              New Arrivals
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Business Benefits & How Wholesale Ordering Works */}
      <section className="bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl font-bold text-[#10283F]">
              Built for optical retail &amp; clinical procurement
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Structured B2B workflows designed to eliminate parameter mismatch errors, protect trade pricing, and keep batch expiry transparent.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
            <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-6">
              <Layers className="h-6 w-6 text-[#087F8C]" />
              <h3 className="mt-4 text-base font-semibold text-[#10283F]">
                Validated SKU Matrix
              </h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Every sphere, cylinder, axis, and addition combination maps strictly to manufacturer-supported SKUs—preventing unfulfillable orders.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-6">
              <ShieldCheck className="h-6 w-6 text-[#087F8C]" />
              <h3 className="mt-4 text-base font-semibold text-[#10283F]">
                Verified Trade Isolation
              </h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Wholesale rate cards, credit terms, and bulk ordering stay hidden until your business registration is reviewed and approved.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-6">
              <FileText className="h-6 w-6 text-[#087F8C]" />
              <h3 className="mt-4 text-base font-semibold text-[#10283F]">
                Purchase Request Confirmation
              </h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Submit purchase requests without compulsory upfront payment while regional operations verify stock batches and GST documentation.
              </p>
            </div>
          </div>

          <div className="pt-10 border-t border-slate-200">
            <h3 className="text-lg font-bold text-[#10283F] mb-6">
              How wholesale ordering works
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: '01. Register & Verify',
                  desc: 'Submit your optical store or clinic details with trade documents for territory approval.',
                },
                {
                  step: '02. Select Supported SKUs',
                  desc: 'Pick exact power, BC, and DIA variants or enter multi-power quantities in bulk.',
                },
                {
                  step: '03. Submit Purchase Request',
                  desc: 'Send your order as a purchase request for stock batch and rate confirmation.',
                },
                {
                  step: '04. Dispatch & GST Invoice',
                  desc: 'Receive packed regional dispatch with batch-tracked GST invoicing.',
                },
              ].map((item) => (
                <div key={item.step} className="space-y-2">
                  <p className="text-sm font-semibold text-[#087F8C]">{item.step}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Exclusive Optom Network Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-2xl bg-[#10283F] text-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#E5F4F6]">Invitation-Only Professional Network</p>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white text-balance">
              The Exclusive Optom Network for clinical practices
            </h2>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-xl">
              Designed for practising optometrists and contact lens clinics. Verified members gain structured customer prescription records, clinic-to-patient invoicing workflows, reorder reminders, and commercial rewards.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/optom-network"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#087F8C] px-6 text-sm font-semibold text-white hover:bg-[#06636D] transition-colors whitespace-nowrap shrink-0"
              >
                Request an invitation
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register/invite"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-white/25 px-5 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                Redeem invite code
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 min-h-[260px]">
            <img
              src={IMG_OPTOM_CLINIC}
              alt="Modern optometry clinic consultation suite"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Regional Distribution & FAQs */}
      <section className="bg-white border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#087F8C]">
              <MapPin className="h-4 w-4" />
              Regional Coverage
            </div>
            <h2 className="text-2xl font-bold text-[#10283F]">
              Serving Telangana &amp; Andhra Pradesh first
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Initial distribution operates out of our Hyderabad regional hub to serve optical counters and eye clinics across Telangana and Andhra Pradesh, engineered with multi-warehouse support to expand across India.
            </p>
            <div className="pt-2 grid grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4">
                <p className="font-semibold text-[#10283F]">Telangana</p>
                <p className="mt-1 text-slate-600 leading-relaxed">
                  Hyderabad, Secunderabad, Warangal, Karimnagar, Nizamabad, Khammam
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4">
                <p className="font-semibold text-[#10283F]">Andhra Pradesh</p>
                <p className="mt-1 text-slate-600 leading-relaxed">
                  Vijayawada, Visakhapatnam, Guntur, Tirupati, Rajahmundry, Nellore
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-[#10283F] mb-6">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-[#10283F] hover:text-[#087F8C] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#087F8C]' : 'text-slate-400'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-xs text-slate-600 leading-relaxed pr-6">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
