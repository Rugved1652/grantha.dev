import { cache } from 'react';
import { site } from '@/grantha.config';
import type { Edition } from '@/Types/documentation.types';
import { createGuideIndex } from './content/collection';
import { selectDocuments } from './content/variants';
import { settings } from './settings';
import { sampleLocales } from './editions';
import documents from './guides.grantha';
import samples from './samples.grantha';
import homes from './homes.grantha';
import overviews from './overviews.grantha';

// Hide optional bundled guides when their language is disabled or the user
// has connected a custom spec. User files override examples at the same path.
const inactive = sampleLocales.filter(
  (code) => !settings.locales.some((locale) => locale.code === code)
);
const examples = settings.demo
  ? samples.filter(([path]) => !inactive.some((code) => path.split('/').includes(code)))
  : [];
const sources = [...new Map([...examples, ...documents])];

export const docsFor = cache((edition: Edition) => {
  return createGuideIndex(
    selectDocuments(sources, edition, settings),
    edition.prefix + site.guides,
    site.guideOrder,
    edition.locale.code,
    site.guideSections
  );
});

// The reference introduction follows the same folder rules as the homepage.
export const overviewFor = (edition: Edition) =>
  selectDocuments(overviews, edition, settings, true).find(([name]) => name === 'index.mdx')?.[1];

export const homeFor = (edition: Edition) => {
  const home = selectDocuments(homes, edition, settings, true).find(
    ([name]) => name === 'index.mdx'
  )?.[1];
  if (!home) throw Error('Add content/home/index.mdx or a localized homepage.');
  return home;
};
