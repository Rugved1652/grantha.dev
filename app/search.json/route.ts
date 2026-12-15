import { settings } from '@/lib/settings';
import { searchIndex } from '@/lib/search-index';

export const dynamic = 'force-static';
export const GET = () => searchIndex(settings.base);
