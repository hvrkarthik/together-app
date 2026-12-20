import { useCallback } from 'react';
import { create } from 'zustand';

import bundled from '../../cms/content.en.json';
import { CMS_BASE_URL, CMS_TIMEOUT_MS, DEFAULT_LOCALE } from './config';
import { CmsDocument, CmsNode, getNode, interpolate, isCmsDocument, mergeStrings } from './engine';
import { kvGet, kvSet } from '@/db/kv';

const KV_KEY = 'cms.cache.';

interface CmsState {
  doc: CmsDocument;
  source: 'bundled' | 'cache' | 'remote';
  /** bumps whenever content changes so hooks re-render */
  rev: number;
  hydrate: (locale?: string) => Promise<void>;
  refresh: (locale?: string) => Promise<boolean>;
}

export const useCmsStore = create<CmsState>((set, get) => ({
  doc: bundled as unknown as CmsDocument,
  source: 'bundled',
  rev: 0,

  /** Load last cached remote document (fast, offline-safe). */
  async hydrate(locale = DEFAULT_LOCALE) {
    try {
      const raw = await kvGet(KV_KEY + locale);
      if (!raw) return;
      const cached = JSON.parse(raw);
      if (isCmsDocument(cached) && cached.version >= (bundled as CmsDocument).version) {
        set((s) => ({
          doc: { ...cached, strings: mergeStrings((bundled as CmsDocument).strings, cached.strings) },
          source: 'cache',
          rev: s.rev + 1,
        }));
      }
    } catch {
      /* corrupt cache is ignored - bundled content is always available */
    }
  },

  /** Fetch the live document. Returns true when new content was applied. */
  async refresh(locale = DEFAULT_LOCALE) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CMS_TIMEOUT_MS);
    try {
      const res = await fetch(`${CMS_BASE_URL}/content.${locale}.json`, {
        signal: ctrl.signal,
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return false;
      const remote = await res.json();
      if (!isCmsDocument(remote)) return false;
      if (get().source === 'remote' && remote.version === get().doc.version) return false;
      await kvSet(KV_KEY + locale, JSON.stringify(remote));
      set((s) => ({
        doc: { ...remote, strings: mergeStrings((bundled as CmsDocument).strings, remote.strings) },
        source: 'remote',
        rev: s.rev + 1,
      }));
      return true;
    } catch {
      return false; // offline / blocked: keep what we have
    } finally {
      clearTimeout(timer);
    }
  },
}));

/** Non-hook lookup for code outside React (notifications, share text, ...). */
export function tNow(key: string, vars?: Record<string, string | number>): string {
  const node = getNode(useCmsStore.getState().doc.strings, key);
  if (typeof node !== 'string') {
    if (__DEV__) console.warn(`[cms] missing string: ${key}`);
    return '';
  }
  return interpolate(node, vars);
}

export type TFn = (key: string, vars?: Record<string, string | number>) => string;

/** Hook returning a translate function bound to the live CMS document. */
export function useT(): TFn {
  const doc = useCmsStore((s) => s.doc);
  return useCallback<TFn>(
    (key, vars) => {
      const node = getNode(doc.strings, key);
      if (typeof node !== 'string') {
        if (__DEV__) console.warn(`[cms] missing string: ${key}`);
        return '';
      }
      return interpolate(node, vars);
    },
    [doc],
  );
}

/** Read structured CMS content (lists of slides, tools, categories ...). */
export function useCmsList<T = Record<string, CmsNode>>(key: string): T[] {
  const doc = useCmsStore((s) => s.doc);
  const node = getNode(doc.strings, key);
  return (Array.isArray(node) ? node : []) as unknown as T[];
}

export function useCmsFlag(key: string, fallback = true): boolean {
  const doc = useCmsStore((s) => s.doc);
  const node = getNode(doc.strings, key);
  return typeof node === 'boolean' ? node : fallback;
}
