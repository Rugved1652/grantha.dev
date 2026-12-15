import Link from 'next/link';
import { InterestDialog } from '@/containers/Modals/Interest';
import { productPages } from '@/grantha.config';
import { productMetadata } from '@/website/metadata';

export const metadata = productMetadata(
  productPages.privacy,
  'Privacy',
  'How Grantha.dev handles early access signups, project inquiries, feedback and API playground data.'
);

const Privacy = () => (
  <article className="productWidth privacyPage">
    <span className="sectionLabel">Privacy</span>
    <h1>Your data on Grantha.dev</h1>
    <p>
      Emerald tech labs maintains Grantha.dev. These details apply to this website. If you host a
      Grantha project yourself, you control its data and infrastructure.
    </p>
    <h2>When you submit a form</h2>
    <ul>
      <li>
        <strong>Early access.</strong> We save your email and selected plan so we can contact you
        about early access. Joining won’t create a paid subscription.
      </li>
      <li>
        <strong>Project inquiries.</strong> We use your email, selected service and project
        description to prepare a quote and follow up.
      </li>
      <li>
        <strong>Feedback.</strong> We use your topic and message to improve Grantha. An email is
        optional unless you’re asking us to remove data.
      </li>
    </ul>
    <p>
      Each entry has an ID and a timestamp. We keep submissions in a private database for follow-up.
      The inbox uses short-lived counters, including a hash of your email when provided, to limit
      repeated requests. Our hosting provider may also process network logs.
    </p>
    <h2>When you try an API</h2>
    <p>
      The playground sends requests from your browser to the server you select. The example API runs
      on this site. Use sample values and the demo key. Credentials stay in browser memory until you
      clear them or reload. We don’t send playground requests or responses to the feedback inbox.
    </p>
    <h2>Leave the waitlist or request removal</h2>
    <p>
      Use the form below to tell us which address and submissions to remove. We’ll follow up to
      verify the request. For other questions,{' '}
      <Link href={productPages.feedback}>contact the maintainers</Link>.
    </p>
    <InterestDialog
      purpose={{ kind: 'feedback', topic: 'privacy' }}
      label="Request removal"
      className="textAction"
    />
  </article>
);

export default Privacy;
