import type { ReactNode } from 'react';
import { ProductHeader } from '@/website/ProductHeader';
import { ProductFooter } from '@/website/ProductFooter';
import '@/website/product.css';
import '@/website/plans.css';
import '@/website/interest.css';

const ProductLayout = ({ children }: { children: ReactNode }) => (
  <div className="product">
    <ProductHeader />
    {children}
    <ProductFooter />
  </div>
);

export default ProductLayout;
