import HowItWorks, { grantha } from '@/content/pages/how-it-works.mdx';
import { productPages } from '@/grantha.config';
import { loadCatalog } from '@/lib/source';
import { Guide } from '@/containers/Sections/Guide';
import { Workflow } from '@/website/Workflow';
import { OpenSource } from '@/website/Product';
import { productMetadata } from '@/website/metadata';

export const metadata = productMetadata(productPages.how, grantha.title, grantha.description);
const HowPage = async () => (
  <Guide
    className="howPage"
    catalog={await loadCatalog()}
    content={HowItWorks}
    components={{ Workflow, OpenSource }}
  />
);
export default HowPage;
