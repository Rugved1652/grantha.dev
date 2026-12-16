import type { ReactNode } from 'react';
import { ThemeProvider } from 'next-themes';
import { brandFor, site } from '@/grantha.config';
import { resourceGroups } from '@/lib/openapi/resource-pages';
import { resourceMenu } from '@/lib/openapi/resources';
import { loadCatalog, loadSpec } from '@/lib/source';
import { docsFor, overviewFor } from '@/lib/docs';
import { labels } from '@/lib/language-files';
import { translate } from '@/lib/languages';
import { LanguageProvider } from '@/ui/components/Language';
import type { Edition } from '@/Types/documentation.types';
import { editionMenu } from '@/lib/routing';
import { settings } from '@/lib/settings';
import { Navigation } from '@/containers/Sections/Navigation';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { AuthorizationProvider } from '@/api/hooks/useAuthorization';
import { canSend } from '@/lib/playground-policy';
import { authTargets } from '@/lib/authorization';
import '@/app/vayu.css';
import '@/app/globals.css';
import '@/app/auth.css';
import '@/app/reference.css';
import '@/app/endpoints.css';
import '@/app/playground.css';
import '@/app/preview.css';
import '@/app/schema.css';
import '@/app/editions.css';
import '@/app/resources.css';
import '@/app/protocols.css';
import '@/app/spec-preview.css';

export const siteMetadata = async (edition: Edition) => {
  const { title, description } = await loadCatalog(edition);
  return {
    metadataBase: site.origin ? new URL(site.origin) : undefined,
    title: { default: title, template: '%s · ' + title },
    applicationName: brandFor(title),
    ...(site.shareImage && site.origin ? { openGraph: { images: [site.shareImage] } } : {}),
    description,
  };
};

export const SiteLayout = async ({
  children,
  edition,
}: {
  children: ReactNode;
  edition: Edition;
}) => {
  const { guides } = docsFor(edition);
  const intro = overviewFor(edition)?.grantha;
  const [messages, menu] = await Promise.all([labels(edition.locale.code), editionMenu(edition)]);
  const t = translate(messages);
  const {
    catalog: { title, version, operations },
    resources,
  } = await loadSpec(edition);
  const brand = brandFor(title);
  const endpoints = operations.map(
    ({ id, url, title, path, group, groupLabel, icon, method, deprecated }) => ({
      id,
      url,
      title,
      path,
      group,
      groupLabel,
      icon,
      method,
      deprecated,
    })
  );
  return (
    <html lang={edition.locale.code} dir={edition.locale.dir} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <LanguageProvider key={edition.prefix} prefix={edition.prefix} messages={messages}>
            <a href="#main" className="skip">
              {t('Skip to content')}
            </a>
            <AuthorizationProvider>
              <Navigation
                menu={menu}
                targets={authTargets(operations.filter((op) => canSend(op.method)))}
                brand={brand}
                sourceTitle={settings.demo ? t('Example API') : title}
                version={version}
                endpoints={endpoints}
                overview={{
                  url: edition.prefix + site.reference,
                  title: t(intro?.title || 'API Reference'),
                  description: intro?.description || title,
                  icon: 'Braces',
                }}
                resources={resourceGroups(resourceMenu(resources.pages, t), resources.details)}
                guides={
                  guides.length
                    ? guides
                    : [
                        {
                          title: t('Overview'),
                          url: edition.prefix + site.guides,
                          description: title,
                        },
                      ]
                }
              />
              <main id="main">{children}</main>
            </AuthorizationProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
};
