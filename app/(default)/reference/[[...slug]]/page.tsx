import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { settings } from '@/lib/settings';
import { loadSpec } from '@/lib/source';

const edition = settings.base;
// Always export the index, even for webhook-only or component-only documents.
export const generateStaticParams = async () => {
  const { catalog, resources } = await loadSpec(edition);
  return [
    { slug: [] },
    ...catalog.operations.map(({ slug }) => ({ slug: [slug] })),
    ...resources.details.map(({ segments }) => ({ slug: segments })),
  ];
};
export const dynamicParams = false;

type Props = PageProps<'/reference/[[...slug]]'>;
const detail = async ({ params }: Props) => ({
  edition,
  path: ['reference', ...((await params).slug ?? [])],
});
export const generateMetadata = async (props: Props) => documentMetadata(await detail(props));
const ReferencePage = async (props: Props) => <Documentation {...await detail(props)} />;
export default ReferencePage;
