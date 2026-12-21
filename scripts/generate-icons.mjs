/**
 * Renders the Together launcher icons from vector shapes (two overlapping note cards = "together").
 * Usage: node scripts/generate-icons.mjs   (needs `playwright` + chromium available)
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = new URL('../assets/images/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const shapes = ({ a, b, lens, scale = 1 }) => `
  <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
    <defs><clipPath id="ca"><rect x="236" y="236" width="372" height="372" rx="104"/></clipPath></defs>
    <rect x="236" y="236" width="372" height="372" rx="104" fill="${a}"/>
    <rect x="416" y="416" width="372" height="372" rx="104" fill="${b}"/>
    <rect x="416" y="416" width="372" height="372" rx="104" fill="${lens}" clip-path="url(#ca)"/>
  </g>`;

const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}${body}</svg>`;

const files = {
  'icon.png': { svg: svg('#000000', shapes({ a: '#FFFFFF', b: '#FFC21A', lens: '#FFF1B8', scale: 0.92 })), transparent: false },
  'android-icon-foreground.png': { svg: svg(null, shapes({ a: '#FFFFFF', b: '#FFC21A', lens: '#FFF1B8', scale: 0.62 })), transparent: true },
  'android-icon-monochrome.png': { svg: svg(null, shapes({ a: '#000000', b: '#000000', lens: '#000000', scale: 0.62 })), transparent: true },
  'splash-icon.png': { svg: svg(null, shapes({ a: '#000000', b: '#FFC21A', lens: '#7A5800', scale: 0.9 })), transparent: true },
  'favicon.png': { svg: svg('#000000', shapes({ a: '#FFFFFF', b: '#FFC21A', lens: '#FFF1B8', scale: 0.92 })), transparent: false, size: 48 },
};

const browser = await chromium.launch();
for (const [name, { svg: markup, transparent, size = 1024 }] of Object.entries(files)) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${markup}</body></html>`);
  const buf = await page.screenshot({ omitBackground: transparent, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
  if (size !== 1024) {
    const small = await browser.newPage({ viewport: { width: size, height: size } });
    await small.setContent(`<html><body style="margin:0"><img style="width:${size}px;height:${size}px" src="data:image/png;base64,${buf.toString('base64')}"/></body></html>`);
    writeFileSync(out + name, await small.screenshot({ omitBackground: transparent }));
    await small.close();
  } else {
    writeFileSync(out + name, buf);
  }
  await page.close();
}
await browser.close();
console.log('icons written to', out);
