import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { settings } from '@/lib/settings';
import { loadSpec } from '@/lib/source';

// Export only the resources declared by the default API. The explorer
// is present even for a specification without any operations.
const edition = settings.base;
export const generateStaticParams = async () =>
  (await loadSpec(edition)).resources.pages.map(({ kind }) => ({ resource: [kind] }));
export const dynamicParams = false;

type Props = PageProps<'/[...resource]'>;
const detail = async ({ params }: Props) => ({ edition, path: (await params).resource });
export const generateMetadata = async (props: Props) => documentMetadata(await detail(props));
const ResourcePage = async (props: Props) => <Documentation {...await detail(props)} />;
export default ResourcePage;
