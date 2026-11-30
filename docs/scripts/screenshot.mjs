// Screenshot helper: scrolls the page so scroll-triggered animations fire, then captures viewport shots.
// usage: node scripts/screenshot.mjs <url> <outPrefix> [width] [height] [shots]
import puppeteer from 'puppeteer-core';

const [url, prefix, w = '1440', h = '900', shots = '6'] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
const shotCount = Number(shots);

const chromePath =
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: 'new',
  args: ['--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1'],
});

const page = await browser.newPage();
await page.setViewport({ width, height });
await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise((r) => setTimeout(r, 1800));

// scroll through the page to trigger IntersectionObserver/GSAP animations
await page.evaluate(async () => {
  const step = window.innerHeight * 0.6;
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
});
await new Promise((r) => setTimeout(r, 1200));

const total = await page.evaluate(() => document.body.scrollHeight);
const step = Math.max(height, Math.floor(total / shotCount));
for (let i = 0; i < shotCount; i++) {
  const y = Math.min(i * step, Math.max(0, total - height));
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: `${prefix}-${i}.png` });
  if (y >= total - height) break;
}
console.log(`captured ${shotCount} shots of ${url} (page height ${total})`);
await browser.close();
