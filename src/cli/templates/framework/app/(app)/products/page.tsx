'use client';

import { FeaturePage } from '../../../components/app/FeaturePage';
import { products } from '../../../features/products';

export default function ProductsPage() {
  return <FeaturePage feature={products} />;
}
