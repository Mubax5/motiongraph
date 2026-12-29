import { chromium } from 'playwright';

/** Edge or Chrome as installed, or else Playwright's own (npx playwright install chromium). */
export async function launch(args = []) {
  for (const channel of [process.env.BROWSER, 'msedge', 'chrome', undefined].filter((name, i) => name || i === 3)) { try { return await chromium.launch({ channel, args }); } catch { /* the next one */ } }
  throw new Error('No browser. Install Chrome or Edge, or run: npx playwright install chromium');
}
