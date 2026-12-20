import fs from 'node:fs';
import path from 'node:path';

import content from '../cms/content.en.json';
import { getNode, interpolate, isCmsDocument, leafPaths, mergeStrings } from '../src/cms/engine';

const strings = (content as any).strings;

describe('cms engine', () => {
  it('resolves dot paths and array indexes', () => {
    expect(getNode(strings, 'tabs.home')).toBe('Home');
    expect(getNode(strings, 'onboarding.slides.0.icon')).toBe('NotebookPen');
    expect(getNode(strings, 'nope.nothing')).toBeUndefined();
  });

  it('interpolates placeholders and leaves unknown ones visible', () => {
    expect(interpolate('Hi {name}, {n} left', { name: 'Asha', n: 3 })).toBe('Hi Asha, 3 left');
    expect(interpolate('Hi {name}', {})).toBe('Hi {name}');
  });

  it('merges remote content over bundled content key by key', () => {
    const merged = mergeStrings({ a: { b: 'one', c: 'two' }, d: 'x' }, { a: { b: 'ONE' } });
    expect(merged).toEqual({ a: { b: 'ONE', c: 'two' }, d: 'x' });
  });

  it('validates documents', () => {
    expect(isCmsDocument(content)).toBe(true);
    expect(isCmsDocument({ version: 'x' })).toBe(false);
    expect(isCmsDocument(null)).toBe(false);
  });

  it('has no empty strings except intentionally blank badges', () => {
    const empties = leafPaths(strings).filter((p) => getNode(strings, p) === '' && !p.endsWith('.badge'));
    expect(empties).toEqual([]);
  });
});

/** Every statically referenced t('...') key in the source must exist in the CMS. */
describe('cms coverage', () => {
  const root = path.join(__dirname, '..', 'src');
  const files: string[] = [];
  (function walk(dir: string) {
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(f)) files.push(full);
    }
  })(root);

  it('defines every literal key used by the app', () => {
    const missing: string[] = [];
    for (const file of files) {
      const src = fs.readFileSync(file, 'utf8');
      for (const m of src.matchAll(/\bt(?:Now)?\(\s*(['"])([A-Za-z0-9_.]+)\1/g)) {
        if (getNode(strings, m[2]) === undefined) missing.push(`${path.relative(root, file)}: ${m[2]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('defines every dynamic key family', () => {
    const families: Record<string, string[]> = {
      'tabs': ['home', 'notes', 'create', 'spaces', 'tools'],
      'home.quick': ['scan', 'voice', 'expense', 'list'],
      'home.greeting': ['morning', 'afternoon', 'evening'],
      'home.activity': ['note', 'list', 'expense'],
      'create.options': ['note', 'list', 'expense', 'scan', 'voice', 'space'],
      'notes.filters': ['all', 'notes', 'lists', 'pinned', 'reminders', 'locked'],
      'reminder.presets': ['later', 'tomorrow', 'nextWeek'],
      'spaces.tabs': ['notes', 'expenses', 'people'],
      'expenses.modes': ['equal', 'exact', 'percent'],
      'scan.modes': ['code', 'text', 'doc'],
      'scan.hint': ['code', 'text', 'doc'],
      'scan.result': ['together', 'url', 'wifi', 'contact', 'phone', 'email', 'text', 'noText', 'noTextBody', 'ocrUnsupported'],
      'remote.brands': ['samsung', 'lg', 'sony'],
      'remote.keys': ['power', 'source', 'volUp', 'volDown', 'mute', 'chUp', 'chDown', 'up', 'down', 'left', 'right', 'ok', 'back', 'home', 'menu'],
      'tools.groups': ['capture', 'share', 'device'],
      'tools.items': ['scanner', 'voice', 'expenses', 'nearby', 'import', 'remote', 'nfc'],
      'nfc.ideas': ['fridge', 'desk', 'kitchen', 'car', 'tv', 'bed'],
      'settings.content.sources': ['bundled', 'cache', 'remote'],
    };
    const missing: string[] = [];
    for (const [base, keys] of Object.entries(families)) {
      for (const k of keys) if (getNode(strings, `${base}.${k}`) === undefined) missing.push(`${base}.${k}`);
    }
    expect(missing).toEqual([]);
  });
});
