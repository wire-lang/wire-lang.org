// Runs the wire executable while the site builds. Every Wire snippet the
// site shows goes through here, so its output comes from a real run of the
// release the site documents.

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

import pkg from '../../package.json';

/** The wire release the site documents. */
export const version: string = pkg.wire.version;

/** The wire executable: `WIRE`, else `wire` on PATH. */
export const wireBin = process.env.WIRE ?? 'wire';

/** A checkout of the compiler's repository, for the files the release does not install. */
export const repo = resolve(process.env.WIRE_REPO ?? '../wire');

/** Where the snippet files live. */
export const snippets = resolve('snippets');

let checked = false;

/** Throws unless `wireBin` is the release the site documents. */
export function checkVersion() {
	if (checked) return;
	const result = spawnSync(wireBin, ['version'], { encoding: 'utf8' });
	if (result.error) {
		throw new Error(`cannot run \`${wireBin}\`: ${result.error.message}. Set WIRE to a wire ${version} executable.`);
	}
	const reported = result.stdout.trim();
	if (reported !== `wire ${version}`) {
		throw new Error(
			`the site documents wire ${version}, but \`${wireBin} version\` printed "${reported}". ` +
				`Set WIRE to a wire ${version} executable, or change "wire.version" in package.json.`,
		);
	}
	checked = true;
}

export interface Run {
	/** The command line as the page shows it. */
	command: string;
	/** Standard output and standard error, interleaved as a terminal shows them. */
	output: string;
	status: number;
}

/** Splits a command line on spaces, keeping single- or double-quoted words whole. */
export function words(line: string): string[] {
	return [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

/** Runs `wire` with `args` in `cwd`. */
export function wire(args: string[], cwd: string): { output: string; status: number } {
	checkVersion();
	const result = spawnSync('sh', ['-c', '"$0" "$@" 2>&1', wireBin, ...args], {
		cwd,
		encoding: 'utf8',
		env: { ...process.env, NO_COLOR: '1' },
		timeout: 60_000,
	});
	if (result.error) throw result.error;
	return { output: result.stdout.replace(/\s+$/, ''), status: result.status ?? -1 };
}

/** Reads a file under `snippets`. */
export function readSnippet(file: string): string {
	const path = join(snippets, file);
	if (!existsSync(path)) throw new Error(`no snippet file snippets/${file}`);
	return readFileSync(path, 'utf8');
}

export interface Expect {
	/** The run must fail. */
	fails?: boolean;
	/** The run must report this error kind. Implies `fails`. */
	error?: string;
}

const runs = new Map<string, Run>();

/**
 * Runs `wire <command>` on the snippet `file`, in a scratch copy, so
 * commands that write files leave the snippets alone. A `.wire` file gets
 * `--file`, and a directory is a spool and is the working directory.
 */
export function runSnippet(file: string, command: string, expect: Expect = {}): Run {
	const key = `${file}\0${command}\0${expect.fails}\0${expect.error}`;
	const cached = runs.get(key);
	if (cached) return cached;

	const path = join(snippets, file);
	if (!existsSync(path)) throw new Error(`no snippet file snippets/${file}`);
	const spool = statSync(path).isDirectory();
	const scratch = mkdtempSync(join(tmpdir(), 'wire-site-'));
	let run: Run;
	try {
		if (spool) {
			cpSync(path, scratch, { recursive: true });
			run = { command: `wire ${command}`, ...wire(words(command), scratch) };
		} else {
			const name = basename(path);
			cpSync(path, join(scratch, name));
			const shown = `${command} --file ${name}`;
			run = { command: `wire ${shown}`, ...wire(words(shown), scratch) };
		}
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}

	verify(`snippets/${file}`, run, expect);
	runs.set(key, run);
	return run;
}

/** Throws unless `run` ended as `expect` says. */
export function verify(what: string, run: Run, expect: Expect) {
	const fails = expect.fails || expect.error !== undefined;
	const problem =
		fails && run.status === 0
			? 'succeeded, but the page expects it to fail'
			: !fails && run.status !== 0
				? `failed with status ${run.status}, but the page expects it to succeed`
				: expect.error && !run.output.includes(`error[${expect.error}]`)
					? `did not report error[${expect.error}]`
					: undefined;
	if (problem) {
		throw new Error(`\`${run.command}\` on ${what} ${problem}. Its output:\n${run.output}`);
	}
}

export interface Step {
	command: string;
	output: string;
}

/**
 * Runs a shell session in a scratch directory, a copy of the snippet
 * directory `from` if given. `cd DIR` changes directory, and a leading `wire`
 * runs `wireBin`. Every command must succeed unless it is in `failing`.
 */
export function session(commands: string[], from?: string, failing: string[] = []): Step[] {
	checkVersion();
	const scratch = mkdtempSync(join(tmpdir(), 'wire-site-'));
	try {
		if (from) cpSync(join(snippets, from), scratch, { recursive: true });
		let cwd = scratch;
		return commands.map((command) => {
			const [program, ...args] = words(command);
			if (program === 'cd') {
				cwd = resolve(cwd, args[0]);
				return { command, output: '' };
			}
			const result =
				program === 'wire'
					? { command, ...wire(args, cwd) }
					: (() => {
							const r = spawnSync('sh', ['-c', `${command} 2>&1`], { cwd, encoding: 'utf8' });
							return { command, output: r.stdout.replace(/\s+$/, ''), status: r.status ?? -1 };
						})();
			verify('a session', result, { fails: failing.includes(command) });
			return { command, output: result.output };
		});
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}
}

/** Reads `path` from the compiler repository at the documented release's tag. */
export function fromRelease(path: string): string {
	const result = spawnSync('git', ['-C', repo, 'show', `v${version}:${path}`], { encoding: 'utf8' });
	if (result.status !== 0) {
		throw new Error(
			`cannot read ${path} at v${version} from ${repo}: ${result.stderr.trim()}. Set WIRE_REPO to a checkout of wire-lang/wire.`,
		);
	}
	return result.stdout;
}

/** Lists the files under `directory` in the compiler repository at the release's tag. */
export function listRelease(directory: string): string[] {
	const result = spawnSync('git', ['-C', repo, 'ls-tree', '--name-only', `v${version}`, `${directory}/`], {
		encoding: 'utf8',
	});
	if (result.status !== 0)
		throw new Error(`cannot list ${directory} at v${version} in ${repo}: ${result.stderr.trim()}`);
	return result.stdout.split('\n').filter(Boolean);
}

/** The version `command` prints, as `pattern`'s first group. Throws if the tool is missing or prints no match. */
export function toolVersion(command: string, pattern: RegExp): string {
	const result = spawnSync('sh', ['-c', `${command} 2>&1`], { encoding: 'utf8' });
	const found = result.status === 0 ? result.stdout.match(pattern)?.[1] : undefined;
	if (!found) throw new Error(`cannot read a version from \`${command}\`: ${result.stdout.trim() || result.error}`);
	return found;
}
