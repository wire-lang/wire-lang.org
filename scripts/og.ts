// Renders scripts/og.html to public/og.png, the image link previews show.
// It needs Chrome: set CHROME to its executable where the default is wrong.
// The image is kept in git, so run this only after changing og.html.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
	console.error(`no Chrome at ${chrome}. Set CHROME to a Chrome or Chromium executable.`);
	process.exit(1);
}

const out = resolve('public/og.png');
const result = spawnSync(
	chrome,
	[
		'--headless',
		'--disable-gpu',
		'--hide-scrollbars',
		'--force-device-scale-factor=1',
		'--window-size=1200,630',
		// Gives the fonts time to load before the screenshot.
		'--virtual-time-budget=5000',
		'--allow-file-access-from-files',
		`--screenshot=${out}`,
		pathToFileURL(resolve('scripts/og.html')).href,
	],
	{ stdio: 'inherit' },
);
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`wrote ${out}`);
