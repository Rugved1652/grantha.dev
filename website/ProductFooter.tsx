import Link from 'next/link';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { productPages, site } from '@/grantha.config';

export const ProductFooter = () => (
  <footer className="productFooter">
    <div className="productWidth">
      <Link href="/" className="brand">
        <span />
        <strong>{site.brand}</strong>
      </Link>
      <span>MIT License · emerald tech labs</span>
      <nav aria-label="Footer">
        {site.repository && (
          <a href={site.repository}>
            GitHub <ArrowUpRight size={16} />
          </a>
        )}
        <Link href="/guides/introduction">Documentation</Link>
        <Link href={productPages.pricing}>Pricing</Link>
        <Link href={productPages.pricing + '#services'}>Services</Link>
        <Link href={productPages.feedback}>Feedback</Link>
        <Link href={productPages.privacy}>Privacy</Link>
        <a href="#top">
          Back to top <ArrowUp size={15} />
        </a>
      </nav>
    </div>
  </footer>
);
