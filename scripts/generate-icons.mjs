// Génère les icônes PNG de la PWA à partir de public/icons/icon.svg (via Playwright/Chromium).
// Usage : npm run icons
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright n'est pas une dépendance du projet : on prend celui installé sur la machine.
const { chromium } = createRequire(import.meta.url)('playwright');

const svg = readFileSync('public/icons/icon.svg', 'utf8');
const targets = [
  { file: 'icon-192.png', size: 192, padding: 0, rounded: true },
  { file: 'icon-512.png', size: 512, padding: 0, rounded: true },
  { file: 'apple-touch-icon.png', size: 180, padding: 0, rounded: false },
  // maskable : fond plein + logo dans la "safe zone" (80 %)
  { file: 'icon-maskable-512.png', size: 512, padding: 0.1, rounded: false },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  const inner = t.size * (1 - 2 * t.padding);
  const markup = t.rounded ? svg : svg.replace('rx="112"', 'rx="0"');
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<html><body style="margin:0;background:${t.rounded ? 'transparent' : '#4f46e5'}">
      <div style="width:${t.size}px;height:${t.size}px;display:flex;align-items:center;justify-content:center">
        <div style="width:${inner}px;height:${inner}px">${markup.replace('<svg ', '<svg width="100%" height="100%" ')}</div>
      </div></body></html>`
  );
  await page.screenshot({ path: `public/icons/${t.file}`, omitBackground: t.rounded });
  console.log('✓', t.file);
}
await browser.close();
