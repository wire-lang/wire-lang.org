// Runs one `wire` command per message, in WebAssembly, on an in-memory
// file system that holds only `main.wire`.

import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI, WASIProcExit } from '@bjorn3/browser_wasi_shim';

export interface Request {
	args: string[];
	source: string;
}

export interface Response {
	output: string;
	status: number;
	/** `main.wire` after the command, which `wire fmt` rewrites. */
	source: string;
}

let compiled: Promise<WebAssembly.Module> | undefined;

self.onmessage = async (event: MessageEvent<Request>) => {
	const { args, source } = event.data;
	compiled ??= WebAssembly.compileStreaming(fetch('/wire.wasm'));
	const module = await compiled;

	let output = '';
	const append = (line: string) => {
		output += `${line}\n`;
	};
	const main = new File(new TextEncoder().encode(source));
	const root = new PreopenDirectory('.', new Map([['main.wire', main]]));
	const fds = [
		new OpenFile(new File([])),
		ConsoleStdout.lineBuffered(append),
		ConsoleStdout.lineBuffered(append),
		root,
	];
	const wasi = new WASI(['wire', ...args], ['NO_COLOR=1'], fds, { debug: false });
	const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });

	let status: number;
	try {
		status = wasi.start(instance as { exports: { memory: WebAssembly.Memory; _start: () => unknown } });
	} catch (error) {
		status = error instanceof WASIProcExit ? error.code : 101;
		if (!(error instanceof WASIProcExit)) append(`wire stopped: ${error}`);
	}
	const file = root.dir.contents.get('main.wire');
	const after = file instanceof File ? new TextDecoder().decode(file.data) : source;
	self.postMessage({ output: output.replace(/\s+$/, ''), status, source: after } satisfies Response);
};
