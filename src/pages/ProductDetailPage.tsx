import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowLeftRight, Bookmark, Check, ShoppingBag, Eye } from 'lucide-react';
import { api } from '../lib/api';
import {
  canRolePlacePurchaseRequest,
  formatInr,
  formatVariantParameters,
} from '../../packages/shared/catalogueLogic';
import { ChildSkuVariantDTO, UserRole } from '../../packages/shared/types';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { Button } from '../components/ui/Button';
import { ProductCard } from '../components/catalogue/ProductCard';
import { Skeleton } from '../components/ui/Skeleton';

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const { role } = useAuth();
  const {
    addToCart,
    setIsCartOpen,
    savedProductIds,
    toggleSavedProduct,
    compareProducts,
    toggleCompareProduct,
    showToast,
  } = useStore();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => api.getProductBySlug(slug),
    enabled: Boolean(slug),
  });

  const product = data?.product;
  const related = data?.related ?? [];

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [matrixMode, setMatrixMode] = useState(false);
  const [bulkQuantities, setBulkQuantities] = useState<Record<string, number>>({});
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (product?.variants.length) {
      const firstInStock =
        product.variants.find((v) => !v.isExpired && v.availableStock > 0) ??
        product.variants[0];
      setSelectedVariantId(firstInStock.id);
      setQty(1);
      setBulkQuantities({});
      setImgError(false);
    }
  }, [product]);

  const selectedVariant: ChildSkuVariantDTO | undefined = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariantId) ?? product?.variants[0],
    [product, selectedVariantId]
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <Skeleton className="lg:col-span-6 aspect-[4/3] rounded-2xl" />
        <div className="lg:col-span-6 space-y-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#10283F]">Product not found</h1>
        <p className="text-sm text-slate-600">
          The requested contact lens portfolio could not be found in the sample catalogue.
        </p>
        <Link
          to="/catalogue"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#10283F] px-5 text-sm font-medium text-white"
        >
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const isSaved = savedProductIds.includes(product.id);
  const isCompared = compareProducts.some((p) => p.id === product.id);
  const canOrder = canRolePlacePurchaseRequest(role);

  const getTradePrice = (v: ChildSkuVariantDTO): number | undefined => {
    if (role === UserRole.VERIFIED_OPTOMETRIST) return v.optometristPrice;
    if (product.canViewTradePrices) return v.wholesalePrice ?? v.optometristPrice;
    return undefined;
  };

  const handleAddSingleSku = () => {
    if (!selectedVariant) return;
    if (selectedVariant.isExpired || selectedVariant.availableStock <= 0) {
      showToast({
        title: 'SKU Unavailable',
        description: 'Selected batch is out of stock or expired.',
        tone: 'error',
      });
      return;
    }

    addToCart({
      variantId: selectedVariant.id,
      parentProductId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brandName: product.brandName,
      manufacturerSku: selectedVariant.manufacturerSku,
      packSize: selectedVariant.packSize,
      parameterSummary: formatVariantParameters(selectedVariant),
      image: product.images[0],
      quantity: qty,
      sampleMrp: selectedVariant.sampleMrp,
      tradeUnitPrice: getTradePrice(selectedVariant),
      taxClassification: selectedVariant.taxClassification,
    });
    setIsCartOpen(true);
  };

  const handleAddBulkMatrix = () => {
    const entries = Object.entries(bulkQuantities).filter(([, q]) => q > 0);
    if (!entries.length) {
      showToast({
        title: 'No quantities entered',
        description: 'Enter box quantities next to one or more supported SKUs.',
        tone: 'info',
      });
      return;
    }

    for (const [variantId, count] of entries) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variant || variant.isExpired || variant.availableStock < count) continue;
      addToCart({
        variantId: variant.id,
        parentProductId: product.id,
        productSlug: product.slug,
        productName: product.name,
        brandName: product.brandName,
        manufacturerSku: variant.manufacturerSku,
        packSize: variant.packSize,
        parameterSummary: formatVariantParameters(variant),
        image: product.images[0],
        quantity: count,
        sampleMrp: variant.sampleMrp,
        tradeUnitPrice: getTradePrice(variant),
        taxClassification: variant.taxClassification,
      });
    }
    setBulkQuantities({});
    setIsCartOpen(true);
  };

  const activeTradePrice = selectedVariant ? getTradePrice(selectedVariant) : undefined;

  return (
    <div className="bg-[#F7F9FC] pb-16">
      <div className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4 text-xs text-slate-500">
          <Link
            to="/catalogue"
            className="inline-flex items-center gap-1.5 font-medium text-[#10283F] hover:text-[#087F8C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Catalogue
          </Link>
          <span>
            {product.brandName} · {product.replacementSchedule} · {product.lensType}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Imagery & Optical Specifications */}
          <div className="lg:col-span-6 space-y-6">
            <div className="aspect-[4/3] rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {!imgError && product.images[0] ? (
                <img
                  src={product.images[0]}
                  alt={`${product.brandName} ${product.name}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#E5F4F6]">
                  <Eye className="h-10 w-10 text-[#087F8C]" />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-[#10283F] mb-4">
                Optical &amp; Regulatory Specifications (Sample)
              </h2>
              <dl className="divide-y divide-slate-100 text-xs">
                {[
                  ['Manufacturer', product.manufacturer],
                  ['Lens Material', product.material],
                  ['Water Content', product.waterContent],
                  ['Oxygen Transmissibility', product.oxygenTransmissibility],
                  ['Replacement Schedule', product.replacementSchedule],
                  ['Modality', product.lensType],
                  ['Tax Classification', selectedVariant?.taxClassification ?? 'HSN 90013000'],
                ].map(([label, val]) => (
                  <div key={label} className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-medium text-[#10283F] text-right tabular-nums">{val}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                {product.clinicalOverview}
              </p>
            </div>
          </div>

          {/* Right Column: Contiguous SKU Selection & Purchase Request Module */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#087F8C]">
                  {product.brandName} · {product.primaryCategory}
                </p>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#10283F]">
                  {product.name}
                </h1>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Price Display — Role-Isolated */}
              <div className="rounded-xl bg-[#F7F9FC] border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
                {selectedVariant && typeof activeTradePrice === 'number' ? (
                  <div>
                    <p className="text-xs font-semibold text-[#087F8C]">
                      {role === UserRole.VERIFIED_OPTOMETRIST
                        ? 'Sample Optometrist Rate'
                        : 'Sample B2B Wholesale Rate'}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold text-[#10283F] tabular-nums">
                      {formatInr(activeTradePrice)}
                      <span className="ml-2.5 text-sm font-normal text-slate-400 line-through">
                        MRP {formatInr(selectedVariant.sampleMrp)}
                      </span>
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs text-slate-500">Sample Retail MRP (Demo)</p>
                    <p className="mt-0.5 text-2xl font-bold text-[#10283F] tabular-nums">
                      {selectedVariant ? formatInr(selectedVariant.sampleMrp) : '—'}
                    </p>
                  </div>
                )}

                {!product.canViewTradePrices && (
                  <Link
                    to="/login"
                    className="inline-flex h-9 items-center rounded-lg bg-[#E5F4F6] px-3.5 text-xs font-semibold text-[#10283F] hover:bg-[#D2ECEF]"
                  >
                    Sign in for B2B pricing
                  </Link>
                )}
              </div>

              {/* Mode Switch: Single SKU Selector vs Bulk SKU Matrix */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <p className="text-xs font-semibold text-[#10283F]">
                  Manufacturer-Supported Child SKUs ({product.variants.length})
                </p>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setMatrixMode(false)}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      !matrixMode ? 'bg-white text-[#10283F] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Single SKU
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatrixMode(true)}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      matrixMode ? 'bg-white text-[#10283F] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Bulk SKU Matrix
                  </button>
                </div>
              </div>

              {!matrixMode ? (
                <div className="space-y-4">
                  <p className="text-[11px] text-slate-500">
                    Select only from valid manufacturer SKUs below. Unsupported parameter combinations cannot be generated.
                  </p>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {product.variants.map((v) => {
                      const active = v.id === selectedVariant?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#087F8C] bg-[#E5F4F6]/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#10283F]">
                              {formatVariantParameters(v)}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {v.manufacturerSku}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                            <span>
                              {v.packSize} · Batch {v.batchNumber} · Exp {v.expiryDate}
                            </span>
                            <span className={v.availableStock > 0 ? 'text-[#087F8C] font-medium' : 'text-red-600'}>
                              {v.isExpired
                                ? 'Expired'
                                : v.availableStock > 0
                                  ? `${v.availableStock} available`
                                  : 'Out of stock'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {selectedVariant && (
                    <div className="rounded-xl border border-slate-100 bg-[#F7F9FC] p-3.5 text-xs text-slate-600 grid grid-cols-2 gap-2 tabular-nums">
                      <span>SKU: <strong className="font-mono text-[#10283F]">{selectedVariant.manufacturerSku}</strong></span>
                      <span>Barcode: <strong className="font-mono text-[#10283F]">{selectedVariant.barcode}</strong></span>
                      <span>Pack: <strong className="text-[#10283F]">{selectedVariant.packSize}</strong></span>
                      <span>Batch Exp: <strong className="text-[#10283F]">{selectedVariant.expiryDate}</strong></span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="flex items-center border border-slate-200 rounded-lg bg-white h-11">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease box quantity"
                        className="px-3 h-full text-slate-600 hover:text-[#10283F]"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={selectedVariant?.availableStock ?? 100}
                        value={qty}
                        onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                        aria-label="Quantity in boxes"
                        className="w-12 text-center text-sm font-semibold tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setQty((q) =>
                            Math.min(selectedVariant?.availableStock ?? 100, q + 1)
                          )
                        }
                        aria-label="Increase box quantity"
                        className="px-3 h-full text-slate-600 hover:text-[#10283F]"
                      >
                        +
                      </button>
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      className="flex-1"
                      onClick={handleAddSingleSku}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {canOrder ? 'Add to Purchase Request' : 'Add to Request List'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[#F7F9FC] border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">SKU &amp; Parameters</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Stock</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {product.variants.map((v) => (
                          <tr key={v.id}>
                            <td className="py-2.5 px-3">
                              <p className="font-medium text-[#10283F]">{formatVariantParameters(v)}</p>
                              <p className="font-mono text-[11px] text-slate-500">{v.manufacturerSku}</p>
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                              {v.isExpired ? 'Expired' : v.availableStock}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                max={v.availableStock}
                                disabled={v.isExpired || v.availableStock <= 0}
                                value={bulkQuantities[v.id] ?? 0}
                                onChange={(e) =>
                                  setBulkQuantities((prev) => ({
                                    ...prev,
                                    [v.id]: Math.max(0, Math.min(v.availableStock, Number(e.target.value) || 0)),
                                  }))
                                }
                                aria-label={`Bulk quantity for ${v.manufacturerSku}`}
                                className="h-8 w-16 rounded border border-slate-200 px-2 text-right tabular-nums text-[#10283F]"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Button
                    type="button"
                    variant="accent"
                    size="lg"
                    className="w-full"
                    onClick={handleAddBulkMatrix}
                  >
                    <Check className="h-4 w-4" />
                    Add Bulk SKUs to Cart
                  </Button>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleSavedProduct(product.id, product.name)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10283F] hover:text-[#087F8C] cursor-pointer"
                >
                  <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved in Shortlist' : 'Save Product'}
                </button>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => toggleCompareProduct(product)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10283F] hover:text-[#087F8C] cursor-pointer"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  {isCompared ? 'Added to Comparison' : 'Compare Specifications'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="text-xl font-bold text-[#10283F] mb-6">Related Contact Lenses</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
