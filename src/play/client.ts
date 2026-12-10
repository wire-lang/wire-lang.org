// The playground: an editor, a command line and the output of `wire`.

import * as highlight from './highlight';
import { draw, parse } from './wave';
import type { Request, Response } from './worker';

interface Example {
	name: string;
	source: string;
	command: string;
	/** What the native wire printed for `command`, when the site was built. */
	output?: string;
	failed?: boolean;
	/** What Simulate runs on this example, when it needs inputs set. */
	sim?: string;
	/** Why the example fails, as HTML, when it is meant to. */
	expect?: string;
}

/** The page's element with `id`, which Playground.astro always renders. */
function element<T extends HTMLElement>(id: string): T {
	const found = document.getElementById(id);
	if (!found) throw new Error(`the playground has no #${id}`);
	return found as T;
}

const examples: Example[] = JSON.parse(element('examples').textContent ?? '[]');
const select = element<HTMLSelectElement>('example');
const editor = element<HTMLTextAreaElement>('source');
const command = element<HTMLInputElement>('command');
const output = element<HTMLPreElement>('output');
const share = element<HTMLButtonElement>('share');
const painted = element<HTMLElement>('source-hl');
const gutter = element<HTMLPreElement>('source-ln');
const note = element<HTMLParagraphElement>('note');
const wave = element<HTMLDivElement>('wave');
const views = element<HTMLDivElement>('views');
const actions = [...document.querySelectorAll<HTMLButtonElement>('[data-command]')];

/** How long a command may run before the playground stops it. */
const LIMIT_MS = 10_000;

let worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

function words(line: string): string[] {
	return [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

let current: Example | undefined;

/** Highlights the source into the copy under the textarea, and numbers its lines. */
function paint() {
	// A trailing newline keeps the copy as tall as the textarea's text.
	painted.innerHTML = `${highlight.wire(editor.value)}\n`;
	// The empty line after a final newline gets no number.
	const lines = editor.value.replace(/\n$/, '').split('\n').length;
	gutter.innerHTML = Array.from({ length: lines }, (_, i) => `<span>${i + 1}</span>`).join('\n');
	follow();
	caret();
}

/** Scrolls the highlighted copy and the line numbers with the textarea. */
function follow() {
	painted.parentElement?.scrollTo(editor.scrollLeft, editor.scrollTop);
	gutter.scrollTop = editor.scrollTop;
}

/** Marks the number of the line the caret is on. */
function caret() {
	const line = editor.value.slice(0, editor.selectionStart).split('\n').length - 1;
	gutter.querySelector('.is-current')?.classList.remove('is-current');
	if (document.activeElement === editor) gutter.children[line]?.classList.add('is-current');
}

/** Shows which action the command line holds. */
function mark() {
	const verb = words(command.value)[0] ?? '';
	for (const button of actions) {
		button.setAttribute('aria-current', String(words(button.dataset.command ?? '')[0] === verb));
	}
}

let view: 'wave' | 'text' = 'wave';
let trace: ReturnType<typeof parse>;
/** The width the waveform was last drawn for. */
let drawn = 0;

/** Draws the trace to the width of its pane, when that changed. */
function redraw() {
	const width = wave.clientWidth;
	if (!trace || wave.hidden || width === drawn) return;
	drawn = width;
	wave.innerHTML = draw(trace, width - 16);
}

new ResizeObserver(redraw).observe(wave);

/** Shows a command's output: Verilog highlighted, a trace as a waveform, the rest as text. */
function show(text: string, status: 'ok' | 'failed' | 'running') {
	output.dataset.status = status;
	const verb = words(command.value)[0];
	output.innerHTML = verb === 'verilog' && status === 'ok' ? highlight.verilog(text) : highlight.output(text);
	trace = status === 'ok' ? parse(text) : undefined;
	views.hidden = !trace;
	const waving = Boolean(trace) && view === 'wave';
	wave.hidden = !waving;
	output.hidden = waving;
	drawn = 0;
	redraw();
	for (const button of views.querySelectorAll('button')) {
		button.setAttribute('aria-pressed', String(button.dataset.view === view));
	}
}

function load(example: Example) {
	current = example;
	editor.value = example.source;
	command.value = example.command;
	note.innerHTML = example.expect ?? '';
	note.hidden = !example.expect;
	paint();
	mark();
	if (example.output === undefined) {
		output.textContent = '';
		views.hidden = true;
		wave.hidden = true;
		output.hidden = false;
	} else {
		show(example.output, example.failed ? 'failed' : 'ok');
	}
}

async function run() {
	const line = command.value.trim();
	const args = [...words(line), '--file', 'main.wire'];
	mark();
	show('Running...', 'running');

	const response = await new Promise<Response | undefined>((resolve) => {
		const timer = setTimeout(() => {
			worker.terminate();
			worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
			resolve(undefined);
		}, LIMIT_MS);
		worker.onmessage = (event: MessageEvent<Response>) => {
			clearTimeout(timer);
			resolve(event.data);
		};
		worker.postMessage({ args, source: editor.value } satisfies Request);
	});

	if (!response) {
		show(`Stopped after ${LIMIT_MS / 1000} seconds.`, 'failed');
		return;
	}
	if (words(line)[0] === 'fmt' && response.status === 0) {
		editor.value = response.source;
		paint();
	}
	const text = response.output || (response.status === 0 ? (words(line)[0] === 'check' ? 'No errors.' : 'Done.') : '');
	show(text, response.status === 0 ? 'ok' : 'failed');
}

/** The page's state, as base64url JSON, for the link Share makes. */
function encode(): string {
	const json = JSON.stringify({ source: editor.value, command: command.value });
	const bytes = new TextEncoder().encode(json);
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
}

function decode(hash: string): Example | undefined {
	try {
		const base64 = hash.replace(/-/g, '+').replace(/_/g, '/');
		const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
		const state = JSON.parse(new TextDecoder().decode(bytes));
		if (typeof state.source === 'string' && typeof state.command === 'string') {
			return { name: '', source: state.source, command: state.command };
		}
	} catch {
		// A link that does not decode falls back to the first example.
	}
	return undefined;
}

for (const [i, example] of examples.entries()) {
	select.add(new Option(example.name, String(i)));
}
const shared = location.hash.startsWith('#code=') ? decode(location.hash.slice(6)) : undefined;
if (shared) {
	select.add(new Option('shared.wire', 'shared'), 0);
	select.value = 'shared';
	load(shared);
} else {
	load(examples[0]);
}

select.addEventListener('change', () => {
	if (select.value !== 'shared') load(examples[Number(select.value)]);
});

for (const button of actions) {
	button.addEventListener('click', () => {
		const chosen = button.dataset.command ?? '';
		command.value = chosen.startsWith('sim') && current?.sim ? current.sim : chosen;
		run();
	});
}

for (const button of views.querySelectorAll<HTMLButtonElement>('button')) {
	button.addEventListener('click', () => {
		view = button.dataset.view === 'text' ? 'text' : 'wave';
		const waving = view === 'wave';
		wave.hidden = !waving;
		output.hidden = waving;
		redraw();
		for (const other of views.querySelectorAll('button')) {
			other.setAttribute('aria-pressed', String(other === button));
		}
	});
}

editor.addEventListener('input', () => {
	// Once the source changes, the note about the example may no longer hold.
	note.hidden = true;
	paint();
});
editor.addEventListener('scroll', follow);
document.addEventListener('selectionchange', caret);
editor.addEventListener('blur', caret);
command.addEventListener('input', mark);

element('command-line').addEventListener('submit', (event) => {
	event.preventDefault();
	run();
});

editor.addEventListener('keydown', (event) => {
	if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
		event.preventDefault();
		run();
	} else if (event.key === 'Tab' && !event.shiftKey) {
		event.preventDefault();
		editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end');
		paint();
	}
});

share.addEventListener('click', async () => {
	// A link always opens the playground, wherever the editor is.
	const link = new URL(`/play/#code=${encode()}`, location.origin).href;
	const onPlayground = location.pathname === '/play/';
	if (onPlayground) history.replaceState(null, '', link);
	try {
		await navigator.clipboard.writeText(link);
		share.textContent = 'copied';
	} catch {
		// Without clipboard access, the link goes in the address bar: on the
		// playground in place, elsewhere by opening the playground.
		if (!onPlayground) {
			location.href = link;
			return;
		}
		share.textContent = 'in the address bar';
	}
	setTimeout(() => (share.textContent = 'share'), 2000);
});
