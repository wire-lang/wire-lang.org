// The reference pages that come from the release itself: the command line
// from `wire COMMAND --help`, and the standard library from its sources.

import { fromRelease, listRelease, wire } from './wire.ts';

/** The commands of `wire`, in the order `wire --help` lists them. */
export const commands = [
	'new',
	'init',
	'check',
	'fmt',
	'verilog',
	'sim',
	'formal',
	'test',
	'lsp',
	'completions',
	'help',
	'version',
];

/** `wire COMMAND --help`. */
export function commandHelp(command: string): string {
	const { output, status } = wire([command, '--help'], process.cwd());
	if (status !== 0) throw new Error(`\`wire ${command} --help\` failed:\n${output}`);
	return output;
}

/** `wire --help`. */
export function overallHelp(): string {
	return wire(['--help'], process.cwd()).output;
}

export interface Item {
	kind: string;
	name: string;
	/** The declaration: a module's or function's header, or a type's whole body. */
	declaration: string;
	/** The doc comment, without the slashes. */
	doc: string;
	attributes: string[];
}

export interface StdModule {
	/** As code names it: `std` or `std::cdc`. */
	path: string;
	slug: string;
	file: string;
	items: Item[];
}

/** The modules of the standard library, `std` first. */
export function stdModules(): StdModule[] {
	const files = listRelease('std').filter((file) => file.endsWith('.wire') && !file.endsWith('/prelude.wire'));
	const modules = files.map((file) => {
		const stem = file.replace(/^std\//, '').replace(/\.wire$/, '');
		const path = stem === 'root' ? 'std' : `std::${stem}`;
		return { path, slug: stem === 'root' ? 'std' : stem, file, items: parseItems(fromRelease(file)) };
	});
	return modules.sort((a, b) => (a.path === 'std' ? -1 : b.path === 'std' ? 1 : a.path.localeCompare(b.path)));
}

/** The names every file sees without a `use`, from `std/prelude.wire`. */
export function preludeNames(): string[] {
	const text = fromRelease('std/prelude.wire');
	const names: string[] = [];
	for (const match of text.matchAll(/pub use ([\w:]+)::\{([^}]*)\}/g)) {
		for (const name of match[2]
			.split(',')
			.map((n) => n.trim())
			.filter(Boolean)) {
			names.push(`${match[1]}::${name}`);
		}
	}
	return names;
}

const bodied = new Set(['domain', 'struct', 'enum', 'interface']);

/** The public items of a source file, with their doc comments. */
export function parseItems(text: string): Item[] {
	const lines = text.split('\n');
	const items: Item[] = [];
	let doc: string[] = [];
	let attributes: string[] = [];

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (line.startsWith('///')) {
			doc.push(line.replace(/^\/\/\/ ?/, ''));
			continue;
		}
		if (line.startsWith('#[')) {
			attributes.push(line.trim());
			continue;
		}
		const header = line.match(/^pub (?:extern )?(module|fn|struct|enum|domain|interface|const|type)\s+([A-Za-z_]\w*)/);
		if (header) {
			const kind = header[1];
			const collected: string[] = [];
			let depth = 0;
			let j = i;
			for (; j < lines.length; j++) {
				collected.push(lines[j]);
				for (const c of lines[j]) {
					if (c === '(' || c === '<' || c === '[') depth++;
					if (c === ')' || c === '>' || c === ']') depth--;
				}
				// `->` is not a closing angle bracket.
				depth += (lines[j].match(/->/g) ?? []).length;
				const end = lines[j].trimEnd();
				if (depth <= 0 && (end.endsWith('{') || end.endsWith(';'))) break;
			}
			let declaration = collected.join('\n').trimEnd();
			if (bodied.has(kind)) {
				for (j = j + 1; j < lines.length && !lines[j].startsWith('}'); j++) collected.push(lines[j]);
				declaration = [...collected, '}'].join('\n');
			} else {
				declaration = declaration.replace(/\s*\{$/, '');
			}
			items.push({ kind, name: header[2], declaration, doc: doc.join('\n'), attributes });
			i = j;
		}
		doc = [];
		attributes = [];
	}
	return items;
}

/** Joins names as prose: "a", "a and b", "a, b and c". */
export function list(names: string[]): string {
	return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
