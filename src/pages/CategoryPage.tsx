import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { CataloguePage } from './CataloguePage';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const { data: meta } = useQuery({
    queryKey: ['catalogue', 'meta'],
    queryFn: api.getCatalogueMeta,
  });

  const category = meta?.categories.find((c) => c.slug === slug);

  return (
    <CataloguePage
      key={slug}
      initialCategory={slug}
      title={category ? category.name : 'Category Catalogue'}
      subtitle={
        category
          ? category.description
          : 'Filter manufacturer-supported SKUs within this contact lens category.'
      }
    />
  );
}
