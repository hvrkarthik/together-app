import type { SpaceBundle } from '@/store/types';

/** QR payloads are prefixed so the scanner can recognise Together content. */
export const BUNDLE_PREFIX = 'TGR1:';
/** A QR code reliably holds ~2.3 KB with decent scanning distance. */
export const QR_MAX_CHARS = 2300;

export function encodeBundle(bundle: SpaceBundle): string {
  return BUNDLE_PREFIX + JSON.stringify(bundle);
}

export function decodeBundle(raw: string): SpaceBundle | null {
  try {
    const text = raw.startsWith(BUNDLE_PREFIX) ? raw.slice(BUNDLE_PREFIX.length) : raw;
    const parsed = JSON.parse(text);
    if (parsed && parsed.v === 1 && parsed.space?.id && Array.isArray(parsed.members)) return parsed as SpaceBundle;
    return null;
  } catch {
    return null;
  }
}

export function fitsInQr(encoded: string): boolean {
  return encoded.length <= QR_MAX_CHARS;
}

