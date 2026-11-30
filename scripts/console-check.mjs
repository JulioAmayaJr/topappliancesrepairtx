// Console-error check: loads each path on desktop and mobile and fails on any console
// error or warning, page error, failed request or non-200 response.
// Usage: node scripts/console-check.mjs <base-url> <path>...
import { chromium, devices } from 'playwright';

const base = process.argv[2] || 'http://localhost:8089';
const paths = process.argv.slice(3);
if (!paths.length) throw new Error('Pass at least one path, e.g. node scripts/console-check.mjs http://localhost:8089 /');

const browser = await chromium.launch();
let bad = 0;
let loads = 0;
for (const [label, opts] of [
	['desktop', { viewport: { width: 1440, height: 900 } }],
	['mobile', devices['Pixel 7']],
]) {
	const ctx = await browser.newContext(opts);
	for (const path of paths) {
		const page = await ctx.newPage();
		const errs = [];
		page.on('console', (m) => {
			if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${m.text()}`);
		});
		page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
		page.on('requestfailed', (r) => errs.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
		const res = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
		loads++;
		if (res.status() !== 200) errs.push(`HTTP ${res.status()}`);
		await page.waitForTimeout(800); // let lazy images and deferred scripts settle
		if (errs.length) {
			bad++;
			console.log(`✗ [${label}] ${path}`);
			for (const e of errs) console.log('    ' + e);
		} else {
			console.log(`✓ [${label}] ${path}`);
		}
		await page.close();
	}
	await ctx.close();
}
await browser.close();
console.log(`\n${loads} page loads, ${bad} with console errors`);
process.exit(bad ? 1 : 0);
