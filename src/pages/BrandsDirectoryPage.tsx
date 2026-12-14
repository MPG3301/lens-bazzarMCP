import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

export function BrandsDirectoryPage() {
  const { data: meta, isLoading } = useQuery({
    queryKey: ['catalogue', 'meta'],
    queryFn: api.getCatalogueMeta,
  });

  return (
    <div className="bg-[#F7F9FC] min-h-[75vh]">
      <div className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#10283F]">Brand Directory</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Explore sample multi-brand contact lens and care portfolios structured for optical retail and clinical dispensing.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading brand directory...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(meta?.brands ?? []).map((brand) => (
              <Link
                key={brand.id}
                to={`/brands/${brand.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-6 hover:border-[#087F8C]/60 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#087F8C]">
                    {brand.countryOfOrigin} · Sample Demo Brand
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-[#10283F] group-hover:text-[#087F8C]">
                    {brand.name}
                  </h2>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{brand.summary}</p>
                  <p className="mt-3 text-xs font-medium text-slate-500">
                    Focus: {brand.portfolioFocus}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#10283F]">
                  <span>View brand SKUs</span>
                  <ArrowRight className="h-4 w-4 text-[#087F8C]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
