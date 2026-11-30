// Open the ReleaseModal in the dev-served app and screenshot it.
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 860 });
await page.goto('http://localhost:5174/', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise((r) => setTimeout(r, 3000));

// find the version chip (button containing "v0.") and click it
const clicked = await page.evaluate(() => {
  const els = [...document.querySelectorAll('button, [role="button"], span, div')];
  const chip = els.find((el) => /^v0\./.test(el.textContent?.trim() ?? '') && el.children.length <= 2);
  if (chip) {
    chip.click();
    return chip.textContent;
  }
  return null;
});
console.log('clicked:', clicked);
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: 'Z:\\Projetos\\GraphFinder\\graphfinder-out\\modal.png' });

// dump computed styles of the notes container for verification
const info = await page.evaluate(() => {
  const el = document.querySelector('.release-notes');
  if (!el) return 'no .release-notes element';
  const cs = getComputedStyle(el);
  const p = el.querySelector('p, li');
  return {
    containerColor: cs.color,
    containerFontSize: cs.fontSize,
    childColor: p ? getComputedStyle(p).color : null,
    html: el.innerHTML.slice(0, 300),
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
