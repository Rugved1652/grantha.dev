import { SiteLayout, siteMetadata } from '@/containers/Sections/SiteLayout';
import { editionFor } from '@/lib/routing';
import { settings } from '@/lib/settings';

type Props = LayoutProps<'/[locale]/[version]'>;
export const generateStaticParams = () => settings.params;
export const dynamicParams = false;
export const generateMetadata = async ({ params }: Props) => siteMetadata(editionFor(await params));

const EditionLayout = async ({ params, children }: Props) => (
  <SiteLayout edition={editionFor(await params)}>{children}</SiteLayout>
);
export default EditionLayout;
