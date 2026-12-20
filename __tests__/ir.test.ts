import { BRANDS, encodeNec, encodeSamsung, encodeSony, signalFor, supportsKey } from '../src/lib/ir';

describe('IR encoders', () => {
  it('NEC frame is header + 32 bit pairs + stop mark', () => {
    const s = encodeNec(0x20df10ef);
    expect(s.frequency).toBe(38000);
    expect(s.pattern).toHaveLength(2 + 64 + 1);
    expect(s.pattern.slice(0, 2)).toEqual([9000, 4500]);
    expect(s.pattern.at(-1)).toBe(560);
  });

  it('NEC encodes MSB first: 0x80000000 starts with a long space', () => {
    const s = encodeNec(0x80000000);
    expect(s.pattern.slice(2, 4)).toEqual([560, 1690]);
    expect(s.pattern.slice(4, 6)).toEqual([560, 560]);
  });

  it('Samsung uses the 4.5ms header', () => {
    expect(encodeSamsung(0xe0e040bf).pattern.slice(0, 2)).toEqual([4500, 4500]);
  });

  it('Sony SIRC is sent three times at 40kHz and alternates mark/space', () => {
    const s = encodeSony(21, 1);
    expect(s.frequency).toBe(40000);
    expect(s.pattern.filter((x) => x === 2400)).toHaveLength(3);
    expect(s.pattern.every((x) => x > 0)).toBe(true);
  });

  it('ships codes for the main keys of every brand', () => {
    for (const b of BRANDS) {
      for (const k of ['power', 'volUp', 'volDown', 'mute'] as const) expect(supportsKey(b.id, k)).toBe(true);
      expect(signalFor(b.id, 'power')).not.toBeNull();
    }
  });

  it('returns null for unknown keys / brands', () => {
    expect(signalFor('nope', 'power')).toBeNull();
    expect(signalFor('sony', 'menu')).toBeNull();
  });

  it('Samsung power matches the well-known E0E040BF', () => {
    const power = BRANDS.find((b) => b.id === 'samsung')!.codes.power;
    expect(power).toBe(0xe0e040bf);
  });
});
