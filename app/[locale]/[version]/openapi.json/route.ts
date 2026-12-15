import { loadSpec } from '@/lib/source';
import { editionFor } from '@/lib/routing';
import { settings } from '@/lib/settings';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => settings.params;
export const GET = async (
  _request: Request,
  { params }: RouteContext<'/[locale]/[version]/openapi.json'>
) => Response.json((await loadSpec(editionFor(await params))).document);
