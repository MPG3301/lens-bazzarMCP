import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Layers } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-[#F7F9FC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 space-y-4">
          <p className="text-xs font-semibold text-[#087F8C]">About Lens Bazzar</p>
          <h1 className="text-3xl font-bold text-[#10283F]">
            Modern B2B distribution infrastructure for contact lenses
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Lens Bazzar is a B2B contact lens distribution platform and professional optometrist network initially serving Telangana and Andhra Pradesh, India. We combine verified wholesale procurement for optical retail partners with an invitation-only clinical workflow for optometry practices.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
            <MapPin className="h-5 w-5 text-[#087F8C]" />
            <h2 className="text-sm font-bold text-[#10283F]">Regional Roots, India Scale</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Launching across Hyderabad, Warangal, Vijayawada, Visakhapatnam, and Tirupati with multi-warehouse architecture for future expansion across India.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
            <Layers className="h-5 w-5 text-[#087F8C]" />
            <h2 className="text-sm font-bold text-[#10283F]">SKU Precision</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Parent-product and validated child-SKU architecture ensures only manufacturer-supported parameters and active batches enter purchase requests.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
            <ShieldCheck className="h-5 w-5 text-[#087F8C]" />
            <h2 className="text-sm font-bold text-[#10283F]">Commercial Governance</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Trade pricing, credit terms, and clinical customer records are protected behind verification gates and strict organisation-level data isolation.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#10283F] text-white p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Ready to onboard your optical store or clinic?</h2>
            <p className="mt-1 text-xs text-slate-300">
              Apply for a business partner account or submit an expression of interest for the Optom Network.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/register/business"
              className="inline-flex h-10 items-center rounded-lg bg-[#087F8C] px-5 text-xs font-semibold text-white"
            >
              Register Business
            </Link>
            <Link
              to="/contact"
              className="inline-flex h-10 items-center rounded-lg border border-white/25 px-5 text-xs font-medium text-white"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
