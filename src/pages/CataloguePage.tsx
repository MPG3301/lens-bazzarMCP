import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Filter, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { CatalogueFilters } from '../../packages/shared/types';
import { ProductCard } from '../components/catalogue/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { useStore } from '../context/StoreContext';
import { Button } from '../components/ui/Button';

interface CataloguePageProps {
  initialBrand?: string;
  initialCategory?: string;
  initialQuery?: string;
  title?: string;
  subtitle?: string;
}

export function CataloguePage({
  initialBrand,
  initialCategory,
  initialQuery,
  title = 'Contact Lens & Care Catalogue',
  subtitle = 'Filter by brand, replacement schedule, lens modality, base curve, diameter, and power.',
}: CataloguePageProps) {
  const { savedProductIds } = useStore();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const [filters, setFilters] = useState<CatalogueFilters>({
    brand: initialBrand,
    category: initialCategory,
    query: initialQuery,
    sortBy: 'featured',
  });

  const { data: meta } = useQuery({
    queryKey: ['catalogue', 'meta'],
    queryFn: api.getCatalogueMeta,
  });

  const activeFilters: CatalogueFilters = useMemo(
    () => ({
      ...filters,
      brand: initialBrand ?? filters.brand,
      category: initialCategory ?? filters.category,
    }),
    [filters, initialBrand, initialCategory]
  );

  const { data: productsRes, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', activeFilters],
    queryFn: () => api.getProducts(activeFilters),
  });

  const visibleProducts = useMemo(() => {
    const items = productsRes?.products ?? [];
    if (!savedOnly) return items;
    return items.filter((p) => savedProductIds.includes(p.id));
  }, [productsRes?.products, savedOnly, savedProductIds]);

  const resetFilters = () => {
    setSavedOnly(false);
    setFilters({
      brand: initialBrand,
      category: initialCategory,
      query: '',
      sortBy: 'featured',
    });
  };

  const FilterControls = (
    <div className="space-y-5">
      <div>
        <label htmlFor="cat-search" className="block text-xs font-semibold text-[#10283F] mb-1.5">
          Search Name, SKU or Barcode
        </label>
        <input
          id="cat-search"
          type="search"
          value={filters.query ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
          placeholder="e.g. Biofinity, Toric, -2.00"
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
        />
      </div>

      {!initialBrand && (
        <div>
          <label htmlFor="cat-brand" className="block text-xs font-semibold text-[#10283F] mb-1.5">
            Brand
          </label>
          <select
            id="cat-brand"
            value={filters.brand ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value || undefined }))}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
          >
            <option value="">All Brands</option>
            {(meta?.brands ?? []).map((b) => (
              <option key={b.id} value={b.slug}>{b.name}</option>
            ))}
          </select>
        </div>
      )}

      {!initialCategory && (
        <div>
          <label htmlFor="cat-category" className="block text-xs font-semibold text-[#10283F] mb-1.5">
            Category
          </label>
          <select
            id="cat-category"
            value={filters.category ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value || undefined }))}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
          >
            <option value="">All Categories</option>
            {(meta?.categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="cat-schedule" className="block text-xs font-semibold text-[#10283F] mb-1.5">
          Replacement Schedule
        </label>
        <select
          id="cat-schedule"
          value={filters.schedule ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, schedule: e.target.value || undefined }))}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
        >
          <option value="">All Schedules</option>
          {(meta?.facets.schedules ?? []).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="cat-type" className="block text-xs font-semibold text-[#10283F] mb-1.5">
          Lens Type
        </label>
        <select
          id="cat-type"
          value={filters.lensType ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, lensType: e.target.value || undefined }))}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
        >
          <option value="">All Types</option>
          {(meta?.facets.lensTypes ?? []).map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="cat-bc" className="block text-xs font-semibold text-[#10283F] mb-1.5">
            Base Curve
          </label>
          <select
            id="cat-bc"
            value={filters.baseCurve ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, baseCurve: e.target.value || undefined }))}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#10283F]"
          >
            <option value="">Any BC</option>
            {(meta?.facets.baseCurves ?? []).map((bc) => (
              <option key={bc} value={bc}>{bc}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cat-dia" className="block text-xs font-semibold text-[#10283F] mb-1.5">
            Diameter
          </label>
          <select
            id="cat-dia"
            value={filters.diameter ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, diameter: e.target.value || undefined }))}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#10283F]"
          >
            <option value="">Any DIA</option>
            {(meta?.facets.diameters ?? []).map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="cat-pack" className="block text-xs font-semibold text-[#10283F] mb-1.5">
          Pack Size
        </label>
        <select
          id="cat-pack"
          value={filters.packSize ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, packSize: e.target.value || undefined }))}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
        >
          <option value="">All Pack Sizes</option>
          {(meta?.facets.packSizes ?? []).map((pk) => (
            <option key={pk} value={pk}>{pk}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="cat-power" className="block text-xs font-semibold text-[#10283F] mb-1.5">
          Sphere Power
        </label>
        <select
          id="cat-power"
          value={filters.power ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, power: e.target.value || undefined }))}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#10283F]"
        >
          <option value="">Any Sphere</option>
          {(meta?.facets.powers ?? []).map((pw) => (
            <option key={pw} value={pw}>{pw}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5 pt-1 border-t border-slate-200">
        <label className="flex items-center gap-2 text-xs text-[#10283F] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(filters.inStockOnly)}
            onChange={(e) => setFilters((f) => ({ ...f, inStockOnly: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 accent-[#087F8C]"
          />
          In-stock batches only
        </label>

        <label className="flex items-center gap-2 text-xs text-[#10283F] cursor-pointer">
          <input
            type="checkbox"
            checked={savedOnly}
            onChange={(e) => setSavedOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#087F8C]"
          />
          Saved shortlist ({savedProductIds.length})
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#087F8C] hover:text-[#06636D] cursor-pointer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset all filters
      </button>
    </div>
  );

  return (
    <div className="bg-[#F7F9FC] min-h-[75vh]">
      <div className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#10283F]">{title}</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">{subtitle}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100">
                <SlidersHorizontal className="h-4 w-4 text-[#087F8C]" />
                <h2 className="text-sm font-semibold text-[#10283F]">Optical Filters</h2>
              </div>
              {FilterControls}
            </div>
          </aside>

          {/* Main Grid */}
          <div className="lg:col-span-9 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-[#10283F]"
                >
                  <Filter className="h-3.5 w-3.5 text-[#087F8C]" />
                  Filters
                </button>
                <p className="text-xs text-slate-600 tabular-nums">
                  Showing <span className="font-semibold text-[#10283F]">{visibleProducts.length}</span>{' '}
                  {visibleProducts.length === 1 ? 'portfolio' : 'portfolios'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="cat-sort" className="text-xs text-slate-500">
                  Sort:
                </label>
                <select
                  id="cat-sort"
                  value={filters.sortBy ?? 'featured'}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, sortBy: e.target.value as CatalogueFilters['sortBy'] }))
                  }
                  className="h-9 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 text-xs font-medium text-[#10283F]"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">New Arrivals</option>
                  <option value="name_asc">Name (A–Z)</option>
                  <option value="mrp_asc">Sample MRP (Low to High)</option>
                  <option value="mrp_desc">Sample MRP (High to Low)</option>
                </select>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : isError ? (
              <div className="rounded-xl border border-red-200 bg-white p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-[#10283F]">
                  Unable to load catalogue products
                </p>
                <Button type="button" variant="secondary" size="sm" onClick={() => refetch()}>
                  Retry
                </Button>
              </div>
            ) : !visibleProducts.length ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-3">
                <p className="text-base font-semibold text-[#10283F]">
                  No contact lens portfolios match these criteria
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Try widening your base curve, diameter, or sphere power filter, or reset filters to view the full sample catalogue.
                </p>
                <div className="pt-2">
                  <Button type="button" variant="primary" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Catalogue Filters"
          className="fixed inset-0 z-50 flex justify-start bg-[#10283F]/40 lg:hidden"
        >
          <div className="h-full w-full max-w-xs bg-white p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-[#10283F]">Optical Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {FilterControls}
            <div className="mt-6 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Apply Filters ({visibleProducts.length})
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
