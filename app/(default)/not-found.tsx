import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => (
  <article className="guide">
    <div className="trail">404</div>
    <h1>Page not found</h1>
    <div className="prose">
      <p>Search the documentation or choose another endpoint from the sidebar.</p>
    </div>
    <nav className="pager">
      <Link href="/">
        <ArrowLeft size={15} />
        Documentation home
      </Link>
    </nav>
  </article>
);
export default NotFound;
