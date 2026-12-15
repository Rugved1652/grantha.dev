import { loadSpec } from '@/lib/source';

export const dynamic = 'force-static';
export const GET = async () => Response.json((await loadSpec()).document);
