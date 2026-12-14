import { useSearchParams } from 'react-router-dom';
import { CataloguePage } from './CataloguePage';

export function SearchResultsPage() {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';

  return (
    <CataloguePage
      key={q}
      initialQuery={q}
      title={q ? `Search results for "${q}"` : 'Search Contact Lens Catalogue'}
      subtitle="Matching parent products, materials, replacement schedules, manufacturer SKUs, and barcodes."
    />
  );
}
