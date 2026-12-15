import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { editionFor, editionPaths } from '@/lib/routing';
import type { EditionParams } from '@/Types/documentation.types';

export const generateStaticParams = async ({ params }: { params: EditionParams }) =>
  (await editionPaths(editionFor(params))).map((path) => ({ path }));
export const dynamicParams = false;

type Props = PageProps<'/[locale]/[version]/[[...path]]'>;
const detail = async ({ params }: Props) => {
  const route = await params;
  return { edition: editionFor(route), path: route.path ?? [] };
};
export const generateMetadata = async (props: Props) => documentMetadata(await detail(props));
const EditionPage = async (props: Props) => <Documentation {...await detail(props)} />;
export default EditionPage;
