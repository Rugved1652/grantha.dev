'use client';
import { Choice } from '@/ui/components/Choice';

import { GitBranch, Globe2, TriangleAlert } from 'lucide-react';
import type { EditionMenu } from '@/Types/documentation.types';
import { menuPath } from '@/lib/routes';
import { useText } from '@/ui/components/Language';

interface Props {
  menu: EditionMenu;
  path: string;
}

export const EditionPicker = ({ menu, path }: Props) => {
  const t = useText();
  const { locales, versions, version, locale } = menu;
  if (locales.length <= 1 && versions.length <= 1) return null;
  const selected = versions.find((item) => item.id === version);
  const language = locales.find((item) => item.code === locale);
  // Open a new document for the new API context. In-memory secrets, drafts
  // and a previous server's responses cannot move to a different version.
  const visit = (code: string, id: string) => {
    const url = menuPath(menu, path, code, id);
    // Translations preserve keys. A different API version may have different paths.
    const current = window.location.hash;
    const socket = /\/websockets(?:\/[^/]+)?$/.test(url) && /^#message-\d+$/.test(current);
    const explorer = /\/specification(?:\/[^/]+)?$/.test(url);
    const hash = id === version && (explorer || socket) ? current : '';
    window.location.assign(url + hash);
  };
  return (
    <div className="editionPicker" role="group" aria-label={t('Documentation settings')}>
      {versions.length > 1 && (
        <Choice
          label={t('API version')}
          value={version}
          onChange={(id) => visit(locale, id)}
          variant="edition"
          className="editionSelect"
          icon={<GitBranch size={15} aria-hidden="true" />}
          title={selected?.label}
          options={versions.map((item) => ({
            value: item.id,
            label: item.label,
            description: item.deprecated
              ? t('Deprecated')
              : item.preview
                ? t('Preview')
                : item.latest
                  ? t('Latest')
                  : undefined,
          }))}
        />
      )}
      {locales.length > 1 && (
        <Choice
          label={t('Language')}
          value={locale}
          onChange={(code) => visit(code, version)}
          variant="edition"
          className="editionSelect"
          icon={<Globe2 size={15} aria-hidden="true" />}
          title={language?.label}
          options={locales.map(({ code, label, dir }) => ({ value: code, label, lang: code, dir }))}
        />
      )}
    </div>
  );
};

export const VersionNotice = ({ menu, path }: Props) => {
  const t = useText();
  const active = menu.versions.find((item) => item.id === menu.version);
  if (!active?.deprecated && !active?.preview) return null;
  const latest =
    menu.versions.find((item) => item.latest) ??
    menu.versions.find((item) => !item.deprecated && !item.preview);
  return (
    <div
      className="versionNotice"
      data-deprecated={active.deprecated || undefined}
      role="region"
      aria-label={t('Version information')}
    >
      {active.deprecated ? <TriangleAlert size={15} /> : <GitBranch size={15} />}
      <span>
        {t(
          active.deprecated
            ? 'Version {version} is deprecated.'
            : 'Version {version} is a preview.',
          { version: active.label }
        )}
      </span>
      {latest && latest.id !== active.id && (
        <a href={menuPath(menu, path, menu.locale, latest.id)}>
          {t('Switch to {version}', { version: latest.label })}
        </a>
      )}
    </div>
  );
};
