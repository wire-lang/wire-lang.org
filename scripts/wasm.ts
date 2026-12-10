// Builds the playground's compiler: `wire` for wasm32-wasip1, from the
// checkout in WIRE_REPO (../wire by default), into public/wire.wasm. It
// checks that the result reports the version the site documents.

import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { ConsoleStdout, File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';

import pkg from '../package.json';

const repo = resolve(process.env.WIRE_REPO ?? '../wire');
const version: string = pkg.wire.version;

const build = spawnSync('cargo', ['build', '--target', 'wasm32-wasip1', '--profile', 'dist'], {
	cwd: repo,
	stdio: 'inherit',
});
if (build.status !== 0) process.exit(build.status ?? 1);
const built = join(repo, 'target/wasm32-wasip1/dist/wire.wasm');

// `wire version` in the build, run with the WASI shim the playground uses.
let stdout = '';
const wasi = new WASI(
	['wire', 'version'],
	[],
	[
		new OpenFile(new File([])),
		ConsoleStdout.lineBuffered((line) => (stdout += `${line}\n`)),
		ConsoleStdout.lineBuffered((line) => (stdout += `${line}\n`)),
	],
);
const module = await WebAssembly.compile(readFileSync(built));
const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
wasi.start(instance as { exports: { memory: WebAssembly.Memory; _start: () => unknown } });
const reported = stdout.trim();
if (reported !== `wire ${version}`) {
	console.error(
		`${built} reports "${reported}", but the site documents wire ${version}. Check out v${version} in ${repo}.`,
	);
	process.exit(1);
}

copyFileSync(built, 'public/wire.wasm');
writeFileSync('public/wire.json', `${JSON.stringify({ version })}\n`);
console.log(`public/wire.wasm: ${reported}`);
