'use client';

import { useParams } from 'next/navigation';
import { RecordPage } from '../../../../components/app/FeaturePage';
import { products } from '../../../../features/products';

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  return <RecordPage feature={products} id={decodeURIComponent(id)} />;
}
