/**
 * Pure CMS helpers (no React / native imports) so they are unit-testable.
 *
 * Content is a nested JSON document:
 *   { "version": 3, "locale": "en", "strings": { "home": { "title": "Today" } } }
 * Strings are addressed with dot paths ("home.title") and may contain
 * {placeholders}. Arrays / objects are read with `getNode`.
 */
export type CmsNode = string | number | boolean | null | CmsNode[] | { [k: string]: CmsNode };

export interface CmsDocument {
  version: number;
  locale: string;
  strings: { [k: string]: CmsNode };
}

export function getNode(strings: CmsDocument['strings'], path: string): CmsNode | undefined {
  let cur: CmsNode | undefined = strings;
  for (const part of path.split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = Array.isArray(cur) ? cur[Number(part)] : (cur as { [k: string]: CmsNode })[part];
  }
  return cur;
}

export function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Deep merge: remote values override bundled ones key by key, so partial updates are safe. */
export function mergeStrings(base: CmsDocument['strings'], over: CmsDocument['strings']): CmsDocument['strings'] {
  const out: { [k: string]: CmsNode } = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && b && typeof b === 'object' && !Array.isArray(b)) {
      out[k] = mergeStrings(b as CmsDocument['strings'], v as CmsDocument['strings']);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function isCmsDocument(x: unknown): x is CmsDocument {
  if (!x || typeof x !== 'object') return false;
  const d = x as Partial<CmsDocument>;
  return typeof d.version === 'number' && !!d.strings && typeof d.strings === 'object';
}

/** Collect every leaf string path - used by the key-coverage test. */
export function leafPaths(node: CmsNode, prefix = ''): string[] {
  if (node === null || typeof node !== 'object') return prefix ? [prefix] : [];
  const entries = Array.isArray(node) ? node.map((v, i) => [String(i), v] as const) : Object.entries(node);
  return entries.flatMap(([k, v]) => leafPaths(v, prefix ? `${prefix}.${k}` : k));
}

export function plural(n: number, one: string, other: string): string {
  return n === 1 ? one : other;
}
