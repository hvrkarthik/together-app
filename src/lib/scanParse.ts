/** Classify the text found in a QR / barcode / OCR result so the UI can offer the right actions. */
export type ScanKind = 'together' | 'url' | 'wifi' | 'contact' | 'phone' | 'email' | 'text';

export interface ScanResult {
  kind: ScanKind;
  raw: string;
  fields?: Record<string, string>;
}

export function parseWifi(raw: string): Record<string, string> | null {
  if (!/^WIFI:/i.test(raw)) return null;
  const body = raw.slice(5);
  const out: Record<string, string> = {};
  const re = /([TSPH]):((?:\\.|[^;\\])*);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) out[m[1]] = m[2].replace(/\\(.)/g, '$1');
  return out.S ? { ssid: out.S, password: out.P ?? '', security: out.T ?? 'nopass' } : null;
}

export function parseContact(raw: string): Record<string, string> | null {
  if (/^BEGIN:VCARD/i.test(raw)) {
    const get = (k: string) => new RegExp(`^${k}[^:]*:(.+)$`, 'im').exec(raw)?.[1]?.trim();
    const out: Record<string, string> = {};
    const fn = get('FN');
    const tel = get('TEL');
    const email = get('EMAIL');
    const org = get('ORG');
    if (fn) out.name = fn;
    if (tel) out.phone = tel;
    if (email) out.email = email;
    if (org) out.org = org;
    return Object.keys(out).length ? out : null;
  }
  if (/^MECARD:/i.test(raw)) {
    const out: Record<string, string> = {};
    for (const part of raw.slice(7).split(';')) {
      const [k, ...v] = part.split(':');
      const val = v.join(':');
      if (k === 'N') out.name = val.split(',').reverse().join(' ').trim();
      if (k === 'TEL') out.phone = val;
      if (k === 'EMAIL') out.email = val;
      if (k === 'ORG') out.org = val;
    }
    return Object.keys(out).length ? out : null;
  }
  return null;
}

export function classifyScan(raw: string): ScanResult {
  const text = raw.trim();
  if (text.startsWith('TGR1:')) return { kind: 'together', raw: text };
  const wifi = parseWifi(text);
  if (wifi) return { kind: 'wifi', raw: text, fields: wifi };
  const contact = parseContact(text);
  if (contact) return { kind: 'contact', raw: text, fields: contact };
  if (/^https?:\/\//i.test(text)) return { kind: 'url', raw: text };
  if (/^tel:/i.test(text)) return { kind: 'phone', raw: text, fields: { phone: text.slice(4) } };
  if (/^mailto:/i.test(text)) return { kind: 'email', raw: text, fields: { email: text.slice(7).split('?')[0] } };
  return { kind: 'text', raw: text };
}

/** Pull a likely total amount (in major units) out of OCR'd receipt text. */
export function guessReceiptTotal(text: string): number | null {
  const lines = text.split(/\r?\n/);
  const money = /(\d{1,3}(?:[,\s]\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2})/g;
  const parse = (s: string) => parseFloat(s.replace(/[,\s](?=\d{3})/g, '').replace(',', '.'));
  let best: number | null = null;
  for (const line of lines) {
    if (/(grand\s*total|total\s*due|amount\s*due|net\s*(amount|total)|\btotal\b|balance)/i.test(line) && !/sub\s*total|tax|gst|vat/i.test(line)) {
      const nums = [...line.matchAll(money)].map((m) => parse(m[1])).filter((n) => Number.isFinite(n));
      if (nums.length) best = Math.max(...nums);
    }
  }
  if (best !== null) return best;
  const all = [...text.matchAll(money)].map((m) => parse(m[1])).filter((n) => Number.isFinite(n));
  return all.length ? Math.max(...all) : null;
}

/** First non-empty text line is a decent guess for the merchant name. */
export function guessMerchant(text: string): string {
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 2 && /[A-Za-z]/.test(l));
  return (line ?? '').slice(0, 40);
}
