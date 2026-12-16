import { readFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { cache } from 'react';
import type { Edition, Texts } from '@/Types/documentation.types';
import { settings } from './settings';
import { translate } from './languages';

const optional = async (path: string) => {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
};

export const languageOrder = (code: string, fallback: string) => [...new Set([fallback, code])];

const tokens = (text: string) =>
  text
    .match(/\{\w+\}/g)
    ?.sort()
    .join(' ');

export const parseLabels = (raw: string, path = 'language file'): Texts => {
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw Error('Expected a dictionary in ' + path);
  const messages: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (
      !key ||
      typeof value !== 'string' ||
      !value.trim() ||
      ['__proto__', 'prototype', 'constructor'].includes(key)
    )
      throw Error('Expected a non-empty translation for ' + key + ' in ' + path);
    if (tokens(key) !== tokens(value))
      throw Error('Match the placeholders for ' + key + ' in ' + path);
    messages[key] = value;
  }
  return messages;
};

export const labels = cache(async (locale: string) => {
  const messages: Record<string, string> = {};
  for (const code of languageOrder(locale, settings.fallback.code)) {
    const path = join('content', 'i18n', code + '.json');
    const raw = await optional(path);
    if (raw !== undefined) Object.assign(messages, parseLabels(raw, path));
  }
  return messages as Texts;
});

export const translator = async (edition: Edition) => translate(await labels(edition.locale.code));

export const exampleTranslations = async (file: string, locale: string) => {
  const { dir, name } = parse(file);
  const layers: string[] = [];
  for (const code of languageOrder(locale, settings.fallback.code)) {
    const raw = await optional(join(dir, name + '.' + code + '.overlay.yaml'));
    if (raw !== undefined) layers.push(raw);
  }
  return layers;
};

export const apiTranslations = async ({ locale, version }: Edition) => {
  const layers: string[] = [];
  for (const code of languageOrder(locale.code, settings.fallback.code)) {
    const demo = settings.demo
      ? ['examples/translations', join('examples/translations', version.id)]
      : [];
    for (const base of [
      ...demo,
      'content/translations',
      join('content/translations', version.id),
    ]) {
      for (const ext of ['.yaml', '.overlay.yaml']) {
        const raw = await optional(join(base, code + ext));
        if (raw !== undefined) layers.push(raw);
      }
    }
  }
  return layers;
};
