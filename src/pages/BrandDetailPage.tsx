import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { CataloguePage } from './CataloguePage';

export function BrandDetailPage() {
  const { slug = '' } = useParams();
  const { data: meta } = useQuery({
    queryKey: ['catalogue', 'meta'],
    queryFn: api.getCatalogueMeta,
  });

  const brand = meta?.brands.find((b) => b.slug === slug);

  return (
    <CataloguePage
      key={slug}
      initialBrand={slug}
      title={brand ? `${brand.name} Contact Lenses` : 'Brand Portfolio'}
      subtitle={
        brand
          ? `${brand.summary} (${brand.manufacturer})`
          : 'Browse available contact lens portfolios for this brand.'
      }
    />
  );
}
