import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { InterestForm } from '@/containers/Forms/InterestForm';
import { productPages, site } from '@/grantha.config';
import { productMetadata } from '@/website/metadata';

export const metadata = productMetadata(
  productPages.feedback,
  'Feedback',
  'Share an idea, report a problem or send private feedback to the Grantha.dev maintainers.'
);

const Feedback = () => (
  <section className="feedbackPage productWidth">
    <div>
      <span className="sectionLabel">Developer feedback</span>
      <h1>
        Help shape{' '}
        <span>
          Grantha.
          <svg viewBox="0 0 185 13" aria-hidden="true">
            <path d="M1 9Q90 -6 182 6Q188 7 182 11Q95 3 3 13Q0 12 1 9Z" />
          </svg>
        </span>
      </h1>
      <p>
        Tell us about your first API call, a confusing guide or a feature you’d like to see. The
        team at emerald tech labs reads your suggestions privately.
      </p>
      {site.repository && (
        <a className="textAction" href={site.repository + '/issues/new/choose'}>
          Open a public issue on GitHub <ArrowUpRight size={16} />
        </a>
      )}
      <Link className="textAction" href={productPages.pricing + '#services'}>
        Need help migrating your docs? <ArrowUpRight size={16} />
      </Link>
    </div>
    <div className="feedbackPanel">
      <InterestForm purpose={{ kind: 'feedback', topic: 'other' }} />
    </div>
  </section>
);

export default Feedback;
