import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { settings } from '@/lib/settings';
import { loadCatalog } from '@/lib/source';

const edition = settings.base;
// Always export the index, even for webhook-only or component-only documents.
export const generateStaticParams = async () => [
  { slug: [] },
  ...(await loadCatalog(edition)).operations.map(({ slug }) => ({ slug: [slug] })),
];
export const dynamicParams = false;

type Props = PageProps<'/reference/[[...slug]]'>;
const detail = async ({ params }: Props) => ({
  edition,
  path: ['reference', ...((await params).slug ?? [])],
});
export const generateMetadata = async (props: Props) => documentMetadata(await detail(props));
const ReferencePage = async (props: Props) => <Documentation {...await detail(props)} />;
export default ReferencePage;
