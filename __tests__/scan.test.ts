import { classifyScan, guessMerchant, guessReceiptTotal, parseWifi } from '../src/lib/scanParse';
import { decodeBundle, encodeBundle } from '../src/lib/sharing.pure';

describe('scan classification', () => {
  it('recognises Wi-Fi codes, including escaped characters', () => {
    expect(parseWifi('WIFI:T:WPA;S:Home\\;Net;P:pa\\:ss;;')).toEqual({ ssid: 'Home;Net', password: 'pa:ss', security: 'WPA' });
    expect(classifyScan('WIFI:T:nopass;S:Cafe;;').kind).toBe('wifi');
  });

  it('recognises urls, phone, email, vcards', () => {
    expect(classifyScan('https://example.com/a').kind).toBe('url');
    expect(classifyScan('tel:+911234567890').fields?.phone).toBe('+911234567890');
    expect(classifyScan('mailto:a@b.co?subject=hi').fields?.email).toBe('a@b.co');
    const v = classifyScan('BEGIN:VCARD\nVERSION:3.0\nFN:Asha Rao\nTEL:+91999\nEND:VCARD');
    expect(v.kind).toBe('contact');
    expect(v.fields?.name).toBe('Asha Rao');
  });

  it('falls back to text', () => {
    expect(classifyScan('hello world').kind).toBe('text');
  });
});

describe('receipt parsing', () => {
  const bill = `Toscana Italian Kitchen\nTable 4\nPasta  480.00\nPizza  720.00\nSub Total  2,000.00\nGST 5%  100.00\nGrand Total  2,100.00\nThank you`;
  it('finds the grand total, not the subtotal', () => {
    expect(guessReceiptTotal(bill)).toBe(2100);
  });
  it('guesses the merchant from the first line', () => {
    expect(guessMerchant(bill)).toBe('Toscana Italian Kitchen');
  });
  it('falls back to the largest amount when no total label exists', () => {
    expect(guessReceiptTotal('Tea 20.00\nSnack 45.50')).toBe(45.5);
  });
});

describe('space bundles', () => {
  const bundle: any = { v: 1, space: { id: 's1', name: 'Goa' }, members: [], notes: [], items: [], expenses: [], settlements: [] };
  it('round-trips through the QR payload format', () => {
    const encoded = encodeBundle(bundle);
    expect(encoded.startsWith('TGR1:')).toBe(true);
    expect(decodeBundle(encoded)?.space.id).toBe('s1');
  });
  it('rejects garbage', () => {
    expect(decodeBundle('TGR1:{nope')).toBeNull();
    expect(decodeBundle('{"v":2}')).toBeNull();
  });
});
