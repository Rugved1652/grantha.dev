export type Texts = Readonly<Record<string, string>>;

export interface VersionOption {
  id: string;
  label?: string;
  spec?: string;
  latest?: boolean;
  deprecated?: boolean;
  preview?: boolean;
}

export interface LocaleOption {
  code: string;
  label?: string;
  dir?: 'rtl' | 'ltr';
}

export interface DocumentationConfig {
  versions?: {
    default: string;
    items: readonly VersionOption[];
  };
  i18n?: {
    defaultLocale: string;
    locales: readonly (string | LocaleOption)[];
    fallbackLocale?: string;
  };
}

export interface Version extends VersionOption {
  spec: string;
  label: string;
}

export type Locale = Required<LocaleOption>;
export interface Edition {
  version: Version;
  locale: Locale;
  prefix: string;
}

export interface EditionParams {
  locale: string;
  version: string;
}

export interface EditionMenu {
  locale: string;
  version: string;
  prefix: string;
  locales: Locale[];
  versions: Omit<Version, 'spec'>[];
  // Keys are public URL paths. Only include the destinations needed to switch
  // the current page, never an entire second catalog or unpublished metadata.
  destinations: Record<string, Record<string, string>>;
}
