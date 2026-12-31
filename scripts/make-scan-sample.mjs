/** Draws the made-up "Workshop Instructions" page the way a poor scanner would: grey, tilted and speckled. */
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 760 } });
await page.setContent(`<body style="margin:0;background:#d9d7d2"><main style="position:absolute;inset:0;padding:70px 90px;font:27px/1.75 'Courier New',monospace;color:#2b2a28;transform:rotate(.5deg)">
<h1 style="font-size:36px;text-align:center;text-decoration:underline">WORKSHOP INSTRUCTIONS</h1>
<p>1. Set up the tables prior to 8:30 a.m.</p><p>2. Distribute the materials.</p>
<p>3. Review the safety <span style="opacity:.42;filter:blur(1.6px)">guidelines</span>.</p>
<p>Participants shall wear closed shoes unless seated at the front desk. The fee is PHP 120 per person.</p></main><canvas width="1000" height="760" style="position:absolute;inset:0"></canvas></body>`);
await page.evaluate(() => {
  const context = document.querySelector('canvas').getContext('2d');
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i += 1) { context.fillStyle = `rgba(0,0,0,${next() * 0.22})`; context.fillRect(next() * 1000, next() * 760, 1.4, 1.4); }
});
await page.screenshot({ path: 'public/samples/workshop-instructions-scan.png' });
await browser.close();
