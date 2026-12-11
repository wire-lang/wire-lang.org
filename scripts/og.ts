// Renders scripts/og.html to public/og.png, the image link previews show.
// Its code panel is snippets/home/avg.wire and the error `wire check`
// reports for it, from a real run, so the image cannot show stale output.
// It needs Chrome: set CHROME to its executable where the default is wrong.
// The image is kept in git, so run this after changing og.html or the snippet.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readSnippet, snippets, wire } from '../src/lib/wire.ts';
import { output, type Segment, toHtml, wireSegments } from '../src/play/highlight.ts';

const SNIPPET = 'home/avg.wire';
const ERROR = 'TypeMismatch';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
	console.error(`no Chrome at ${chrome}. Set CHROME to a Chrome or Chromium executable.`);
	process.exit(1);
}

const code = readSnippet(SNIPPET).replace(/\s+$/, '');
const run = wire(['check', '--file', 'avg.wire'], join(snippets, 'home'));
if (run.status === 0 || !run.output.includes(`error[${ERROR}]`)) {
	console.error(`expected wire check to fail on ${SNIPPET} with ${ERROR}, but it printed:\n${run.output}`);
	process.exit(1);
}

// The first line names the line and column, and the line of carets the length.
const lines = run.output.split('\n');
const position = lines[0].match(/^\S+:(\d+):(\d+): /);
const carets = lines.find((l) => /^\s*\|\s*\^+/.test(l))?.match(/\^+/)?.[0].length;
if (!position || !carets) {
	console.error(`cannot find the position of the error in:\n${run.output}`);
	process.exit(1);
}
const codeLines = code.split('\n');
const start =
	codeLines.slice(0, Number(position[1]) - 1).reduce((n, l) => n + l.length + 1, 0) + Number(position[2]) - 1;
const end = start + carets;

// Splits the highlighted segments at the error's range and underlines the part inside it.
function underline(parts: Segment[]): string {
	let at = 0;
	return parts
		.map(({ text, kind }) => {
			const from = at;
			at += text.length;
			const cuts = [0, Math.max(0, start - from), Math.max(0, Math.min(text.length, end - from)), text.length];
			return [0, 1, 2]
				.map((i) => {
					const piece = text.slice(cuts[i], Math.max(cuts[i], cuts[i + 1]));
					if (!piece) return '';
					const html = toHtml([{ text: piece, kind }]);
					return i === 1 ? `<span class="squiggle">${html}</span>` : html;
				})
				.join('');
		})
		.join('');
}

const template = readFileSync(resolve('scripts/og.html'), 'utf8');
const page = template
	.replace('<head>', `<head>\n\t\t<base href="${pathToFileURL(resolve('scripts'))}/" />`)
	.replace('<!-- file -->', SNIPPET.split('/').pop() ?? '')
	.replace('<!-- code -->', underline(wireSegments(code)))
	.replace('<!-- error -->', output(lines[0]));

const scratch = mkdtempSync(join(tmpdir(), 'wire-og-'));
const html = join(scratch, 'og.html');
writeFileSync(html, page);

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
		pathToFileURL(html).href,
	],
	{ stdio: 'inherit' },
);
rmSync(scratch, { recursive: true, force: true });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`wrote ${out}`);
