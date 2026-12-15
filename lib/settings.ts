import { documentation } from '@/grantha.config';
import { createEditions } from './editions';
import { selectSpec } from './openapi/location.mjs';

export const settings = createEditions(documentation, selectSpec(documentation.versions));
