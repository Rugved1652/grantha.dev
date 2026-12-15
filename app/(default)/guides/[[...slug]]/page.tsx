import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { docsFor } from '@/lib/docs';
import { settings } from '@/lib/settings';

const edition = settings.base;
export const generateStaticParams = () => [
  { slug: [] },
  ...docsFor(edition)
    .guides.filter((g) => g.slugs.length)
    .map(({ slugs }) => ({ slug: slugs })),
];
export const dynamicParams = false;

type Props = PageProps<'/guides/[[...slug]]'>;
const detail = async ({ params }: Props) => ({
  edition,
  path: ['guides', ...((await params).slug ?? [])],
});
export const generateMetadata = async (props: Props) => documentMetadata(await detail(props));

const GuideRoute = async (props: Props) => <Documentation {...await detail(props)} />;
export default GuideRoute;
