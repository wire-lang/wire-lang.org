// Checks the rules the build cannot: Wire code on a page comes from a
// snippet file, so `wire` runs it. A fenced `wire` block would be shown
// without ever being compiled.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function files(directory: string): string[] {
	return readdirSync(directory).flatMap((name) => {
		const path = join(directory, name);
		return statSync(path).isDirectory() ? files(path) : [path];
	});
}

const problems: string[] = [];
for (const file of files('src').filter((f) => /\.(md|mdx|astro)$/.test(f))) {
	readFileSync(file, 'utf8')
		.split('\n')
		.forEach((line, i) => {
			if (/^\s*```\s*wire\b/.test(line)) {
				problems.push(`${file}:${i + 1}: a fenced wire block. Put the code in snippets/ and show it with <Snippet>.`);
			}
		});
}

if (problems.length > 0) {
	console.error(problems.join('\n'));
	process.exit(1);
}
