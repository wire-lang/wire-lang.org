// Puts the playground's compiler in public/wire.wasm: the wire.wasm of the
// release package.json names, checked against the release's SHA256SUMS. A
// release that has none is built for wasm32-wasip1 from the checkout in
// WIRE_REPO (../wire by default), which must be at the release's tag. Either
// way the result has to report the version the site documents.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { ConsoleStdout, File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';

import pkg from '../package.json';

const version: string = pkg.wire.version;
const release = `https://github.com/wire-lang/wire/releases/download/v${version}`;

async function download(name: string): Promise<Uint8Array> {
	const response = await fetch(`${release}/${name}`);
	if (!response.ok) throw new Error(`cannot download ${release}/${name}: ${response.status}`);
	return new Uint8Array(await response.arrayBuffer());
}

/** The released wire.wasm, or `undefined` when the release has none. */
async function released(): Promise<Uint8Array | undefined> {
	const sums = new TextDecoder().decode(await download('SHA256SUMS'));
	const sum = sums.match(/^([0-9a-f]{64}) +\*?wire\.wasm$/m)?.[1];
	if (!sum) return undefined;
	const wasm = await download('wire.wasm');
	const actual = createHash('sha256').update(wasm).digest('hex');
	if (actual !== sum) throw new Error(`wire.wasm from ${release} has SHA-256 ${actual}, but SHA256SUMS says ${sum}`);
	return wasm;
}

function build(): Uint8Array {
	const repo = resolve(process.env.WIRE_REPO ?? '../wire');
	console.log(`v${version} has no wire.wasm, so it is built from ${repo}`);
	const cargo = spawnSync('cargo', ['build', '--target', 'wasm32-wasip1', '--profile', 'dist'], {
		cwd: repo,
		stdio: 'inherit',
	});
	if (cargo.status !== 0) process.exit(cargo.status ?? 1);
	return readFileSync(join(repo, 'target/wasm32-wasip1/dist/wire.wasm'));
}

/** What `wire version` prints in `wasm`, run with the WASI shim the playground uses. */
async function reportedVersion(wasm: Uint8Array): Promise<string> {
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
	const module = await WebAssembly.compile(wasm);
	const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
	wasi.start(instance as { exports: { memory: WebAssembly.Memory; _start: () => unknown } });
	return stdout.trim();
}

const wasm = (await released()) ?? build();
const reported = await reportedVersion(wasm);
if (reported !== `wire ${version}`) {
	console.error(`wire.wasm reports "${reported}", but the site documents wire ${version}.`);
	process.exit(1);
}

writeFileSync('public/wire.wasm', wasm);
writeFileSync('public/wire.json', `${JSON.stringify({ version })}\n`);
console.log(`public/wire.wasm: ${reported}`);
