import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { settings } from '@/lib/settings';
import { explorerExamples } from '@/lib/source';

// The public website showcases extra documents here. A named route wins
// over /[locale]/[version] when the visitor opens an unprefixed sample URL.
export const generateStaticParams = () => explorerExamples.map(({ id }) => ({ example: id }));
export const dynamicParams = false;
type Props = PageProps<'/specification/[example]'>;
const detail = async ({ params }: Props) => ({
  edition: settings.base,
  path: ['specification', (await params).example],
});
export const generateMetadata = async (props: Props) => documentMetadata(await detail(props));

const ExamplePage = async (props: Props) => <Documentation {...await detail(props)} />;
export default ExamplePage;
