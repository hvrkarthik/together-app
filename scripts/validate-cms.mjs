// Validates cms/content.*.json: well-formed, versioned, string leaves only,
// and every locale has the same keys as the English source of truth.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../cms/', import.meta.url).pathname;
const files = readdirSync(dir).filter((f) => /^content\.[a-z-]+\.json$/i.test(f));
let failed = false;
const fail = (m) => { console.error('✗ ' + m); failed = true; };

function leaves(node, prefix = '', out = new Map()) {
  for (const [k, v] of Object.entries(node)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) leaves(v, p, out);
    else out.set(p, v);
  }
  return out;
}

const docs = Object.fromEntries(files.map((f) => {
  try { return [f, JSON.parse(readFileSync(join(dir, f), 'utf8'))]; }
  catch (e) { fail(`${f}: invalid JSON (${e.message})`); return [f, null]; }
}));

const base = docs['content.en.json'];
if (!base) fail('content.en.json is missing');
else {
  const baseKeys = leaves(base.strings);
  for (const [f, d] of Object.entries(docs)) {
    if (!d) continue;
    if (!Number.isInteger(d.version)) fail(`${f}: "version" must be an integer`);
    const keys = leaves(d.strings);
    for (const [k, v] of keys) if (typeof v !== 'string' && !Array.isArray(v) && typeof v !== 'boolean') fail(`${f}: unsupported value type at ${k}`);
    if (f !== 'content.en.json') {
      for (const k of baseKeys.keys()) if (!keys.has(k)) fail(`${f}: missing key ${k}`);
    }
  }
  console.log(`${files.length} locale file(s), ${leaves(base.strings).size} keys in English`);
}
process.exit(failed ? 1 : 0);
