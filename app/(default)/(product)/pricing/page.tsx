import Pricing, { grantha } from '@/content/pages/pricing.mdx';
import { productPages } from '@/grantha.config';
import { productMetadata } from '@/website/metadata';
import { Plans, Services, PricingFAQ } from '@/website/Pricing';

export const metadata = productMetadata(productPages.pricing, grantha.title, grantha.description);
const PricingPage = () => <Pricing components={{ Plans, Services, PricingFAQ }} />;
export default PricingPage;
