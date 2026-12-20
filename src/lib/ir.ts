/**
 * Infrared protocol encoders + a small built-in code library.
 * Patterns are alternating mark/space durations in microseconds, starting with a mark,
 * exactly what Android's ConsumerIrManager.transmit() expects.
 */
export type IrKey =
  | 'power' | 'source' | 'volUp' | 'volDown' | 'mute'
  | 'chUp' | 'chDown' | 'up' | 'down' | 'left' | 'right' | 'ok'
  | 'back' | 'home' | 'menu';

export interface IrSignal {
  frequency: number;
  pattern: number[];
}

/** NEC family. `code` is the 32-bit word as printed in code tables (sent MSB first). */
export function encodeNec(code: number, header: [number, number] = [9000, 4500]): IrSignal {
  const p: number[] = [...header];
  for (let i = 31; i >= 0; i--) {
    const bit = (code >>> i) & 1;
    p.push(560, bit ? 1690 : 560);
  }
  p.push(560);
  return { frequency: 38000, pattern: p };
}

/** Samsung32 = NEC with a 4.5ms/4.5ms header. */
export function encodeSamsung(code: number): IrSignal {
  return encodeNec(code, [4500, 4500]);
}

/** Sony SIRC 12-bit: 7 command bits then 5 address bits, LSB first, sent three times. */
export function encodeSony(command: number, address = 1, repeats = 3): IrSignal {
  const frame: number[] = [2400, 600];
  const bits: number[] = [];
  for (let i = 0; i < 7; i++) bits.push((command >> i) & 1);
  for (let i = 0; i < 5; i++) bits.push((address >> i) & 1);
  for (const b of bits) frame.push(b ? 1200 : 600, 600);
  const frameLen = frame.reduce((a, b) => a + b, 0);
  const pattern: number[] = [];
  for (let r = 0; r < repeats; r++) {
    pattern.push(...frame.slice(0, -1)); // end on a mark
    const gap = 45000 - (frameLen - 600);
    if (r < repeats - 1) pattern.push(Math.max(gap, 10000));
  }
  return { frequency: 40000, pattern };
}

type Brand = { id: string; protocol: 'samsung' | 'nec' | 'sony'; codes: Partial<Record<IrKey, number>> };

export const BRANDS: Brand[] = [
  {
    id: 'samsung',
    protocol: 'samsung',
    codes: {
      power: 0xe0e040bf, source: 0xe0e0807f, volUp: 0xe0e0e01f, volDown: 0xe0e0d02f, mute: 0xe0e0f00f,
      chUp: 0xe0e048b7, chDown: 0xe0e008f7, up: 0xe0e006f9, down: 0xe0e08679, left: 0xe0e0a659,
      right: 0xe0e046b9, ok: 0xe0e016e9, back: 0xe0e01ae5, home: 0xe0e09e61, menu: 0xe0e058a7,
    },
  },
  {
    id: 'lg',
    protocol: 'nec',
    codes: {
      power: 0x20df10ef, source: 0x20dfd02f, volUp: 0x20df40bf, volDown: 0x20dfc03f, mute: 0x20df906f,
      chUp: 0x20df00ff, chDown: 0x20df807f, up: 0x20df02fd, down: 0x20df827d, left: 0x20dfe01f,
      right: 0x20df609f, ok: 0x20df22dd, back: 0x20df14eb, home: 0x20df3ec1, menu: 0x20dfc23d,
    },
  },
  {
    id: 'sony',
    protocol: 'sony',
    codes: {
      power: 21, source: 37, volUp: 18, volDown: 19, mute: 20, chUp: 16, chDown: 17,
      up: 116, down: 117, left: 52, right: 51, ok: 101, home: 96,
    },
  },
];

export function signalFor(brandId: string, key: IrKey): IrSignal | null {
  const brand = BRANDS.find((b) => b.id === brandId);
  const code = brand?.codes[key];
  if (!brand || code === undefined) return null;
  if (brand.protocol === 'samsung') return encodeSamsung(code);
  if (brand.protocol === 'nec') return encodeNec(code);
  return encodeSony(code);
}

export function supportsKey(brandId: string, key: IrKey): boolean {
  return BRANDS.find((b) => b.id === brandId)?.codes[key] !== undefined;
}
