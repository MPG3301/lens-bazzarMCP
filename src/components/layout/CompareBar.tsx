import { X, ArrowLeftRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { formatInr } from '../../../packages/shared/catalogueLogic';
import { Button } from '../ui/Button';

export function CompareBar() {
  const {
    compareProducts,
    removeCompareProduct,
    clearCompare,
    isCompareModalOpen,
    setIsCompareModalOpen,
  } = useStore();

  if (!compareProducts.length) return null;

  return (
    <>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-3xl rounded-xl border border-slate-200 bg-[#10283F] text-white px-4 py-3 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5F4F6]">
            <ArrowLeftRight className="h-4 w-4 text-[#087F8C]" />
            Compare ({compareProducts.length}/3)
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {compareProducts.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-xs"
              >
                <span className="truncate max-w-[140px]">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removeCompareProduct(p.id)}
                  aria-label={`Remove ${p.name} from compare`}
                  className="hover:text-[#E5F4F6]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs text-slate-300 hover:text-white px-2 py-1"
          >
            Clear
          </button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={compareProducts.length < 2}
            onClick={() => setIsCompareModalOpen(true)}
          >
            Compare Specs
          </Button>
        </div>
      </div>

      {isCompareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Contact Lens Optical Comparison"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10283F]/50 p-4"
        >
          <div className="w-full max-w-4xl max-h-[85vh] overflow-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <h2 className="text-lg font-bold text-[#10283F]">
                Optical &amp; Commercial Comparison
              </h2>
              <button
                type="button"
                onClick={() => setIsCompareModalOpen(false)}
                aria-label="Close comparison dialog"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-[#10283F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 text-xs font-semibold text-slate-500 w-44">
                      Specification
                    </th>
                    {compareProducts.map((p) => (
                      <th key={p.id} className="py-3 px-4 font-semibold text-[#10283F] min-w-[180px]">
                        <Link
                          to={`/products/${p.slug}`}
                          onClick={() => setIsCompareModalOpen(false)}
                          className="hover:text-[#087F8C]"
                        >
                          {p.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Brand</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F]">{p.brandName}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Replacement</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F]">{p.replacementSchedule}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Lens Modality</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F]">{p.lensType}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Material</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F]">{p.material}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Water Content</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F] tabular-nums">{p.waterContent}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Oxygen (Dk/t)</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F] tabular-nums">{p.oxygenTransmissibility}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Base Curve / Dia</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#10283F] tabular-nums">
                        {p.variants[0]?.baseCurve} · {p.variants[0]?.diameter}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Sample MRP</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-4 font-semibold text-[#10283F] tabular-nums">
                        {formatInr(p.sampleMrpMin)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
