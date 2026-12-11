// The sitemap's lastmod for each page: when its content last changed.
// That is the later of the last commit to the page's own files, its
// source and its snippets, and the release the site documents, since a
// release changes the output of every snippet and the reference pages.
// Changes to the layout or styles do not count: they are not content.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { repo, version } from './wire.ts';

/** The last commit date of `paths` in `cwd`, or of `rev` alone without paths. */
function commitDate(args: string[], cwd = '.'): Date | undefined {
	const result = spawnSync('git', ['--literal-pathspecs', '-C', cwd, 'log', '-1', '--format=%cI', ...args], {
		encoding: 'utf8',
	});
	const text = result.status === 0 ? result.stdout.trim() : '';
	return text ? new Date(text) : undefined;
}

/** The files a page at `path` is written in, such as `docs/flow`. A generated page counts its template. */
function sources(path: string): string[] {
	if (path === '') return ['src/pages/index.astro', 'snippets/home'];
	if (path === 'docs') return ['src/content/docs/docs/index.mdx'];
	if (path === 'docs/changelog') return ['src/pages/docs/changelog.astro'];
	if (path === 'docs/reference/cli') return ['src/pages/docs/reference/cli/index.astro'];
	if (path.startsWith('docs/reference/cli/')) return ['src/pages/docs/reference/cli/[command].astro'];
	if (path.startsWith('docs/reference/std/'))
		return ['src/pages/docs/reference/std/[module].astro', 'src/lib/reference.ts'];
	const page = path.match(/^docs\/([\w-]+)$/)?.[1];
	if (page) return [`src/content/docs/docs/${page}.mdx`, `snippets/${page}`];
	if (!path.includes('/')) return [`src/pages/${path}.mdx`, `src/pages/${path}.astro`, `snippets/${path}`];
	return [];
}

let released: Date | undefined | null = null;

/** When the page at `url` last changed, or undefined where git cannot say. */
export function lastmod(url: string): Date | undefined {
	if (released === null) released = commitDate([`v${version}`], repo);
	const files = sources(new URL(url).pathname.replace(/^\/|\/$/g, '')).filter((file) => existsSync(file));
	const edited = files.length > 0 ? commitDate(['--', ...files]) : undefined;
	const dates = [edited, released].filter((date): date is Date => date !== undefined);
	return dates.length > 0 ? new Date(Math.max(...dates.map(Number))) : undefined;
}
