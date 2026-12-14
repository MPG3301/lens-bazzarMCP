import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ArrowLeftRight, Eye } from 'lucide-react';
import { ParentProductDTO, UserRole } from '../../../packages/shared/types';
import { formatInr } from '../../../packages/shared/catalogueLogic';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';

interface ProductCardProps {
  product: ParentProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const { savedProductIds, toggleSavedProduct, compareProducts, toggleCompareProduct } = useStore();
  const { role } = useAuth();

  const isSaved = savedProductIds.includes(product.id);
  const isCompared = compareProducts.some((p) => p.id === product.id);
  const imageSrc = product.images[0];

  const showOptomRate =
    role === UserRole.VERIFIED_OPTOMETRIST && typeof product.optometristPriceMin === 'number';
  const showWholesaleRate =
    !showOptomRate &&
    product.canViewTradePrices &&
    typeof product.wholesalePriceMin === 'number';

  return (
    <article className="group flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-[4/3] w-full bg-[#F7F9FC] overflow-hidden border-b border-slate-100"
      >
        {!imgError && imageSrc ? (
          <img
            src={imageSrc}
            alt={`${product.brandName} ${product.name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F7F9FC] to-[#E5F4F6] p-6 text-center">
            <Eye className="h-8 w-8 text-[#087F8C] mb-2" />
            <span className="text-xs font-medium text-[#10283F]">{product.brandName}</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate font-medium text-[#087F8C]">
            {product.brandName}
            <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
            {product.replacementSchedule.replace(' Disposable', '')}
          </span>
          <span className="shrink-0 tabular-nums">
            {product.variants.length} {product.variants.length === 1 ? 'SKU' : 'SKUs'}
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-2 block text-base font-semibold leading-snug text-[#10283F] hover:text-[#087F8C] transition-colors"
        >
          {product.name}
        </Link>

        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
          {product.material}
          <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
          Water {product.waterContent}
          {product.oxygenTransmissibility !== 'N/A' && (
            <>
              <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
              {product.oxygenTransmissibility}
            </>
          )}
        </p>

        <div className="mt-auto pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
          <div>
            {showWholesaleRate ? (
              <>
                <p className="text-[11px] font-medium text-[#087F8C]">
                  Sample B2B Rate (from)
                </p>
                <p className="text-base font-semibold text-[#10283F] tabular-nums">
                  {formatInr(product.wholesalePriceMin!)}
                  <span className="ml-2 text-xs font-normal text-slate-400 line-through">
                    MRP {formatInr(product.sampleMrpMin)}
                  </span>
                </p>
              </>
            ) : showOptomRate ? (
              <>
                <p className="text-[11px] font-medium text-[#087F8C]">
                  Sample Optom Rate (from)
                </p>
                <p className="text-base font-semibold text-[#10283F] tabular-nums">
                  {formatInr(product.optometristPriceMin!)}
                  <span className="ml-2 text-xs font-normal text-slate-400 line-through">
                    MRP {formatInr(product.sampleMrpMin)}
                  </span>
                </p>
              </>
            ) : (
              <>
                <p className="text-[11px] text-slate-500">Sample MRP (Demo)</p>
                <p className="text-base font-semibold text-[#10283F] tabular-nums">
                  {formatInr(product.sampleMrpMin)}
                </p>
                <p className="text-[11px] text-[#087F8C]">
                  Partner login required for B2B pricing
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleSavedProduct(product.id, product.name)}
              aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
              aria-pressed={isSaved}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                isSaved
                  ? 'border-[#087F8C] bg-[#E5F4F6] text-[#087F8C]'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-[#10283F]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompareProduct(product)}
              aria-label={isCompared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`}
              aria-pressed={isCompared}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                isCompared
                  ? 'border-[#10283F] bg-[#10283F] text-white'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-[#10283F]'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
