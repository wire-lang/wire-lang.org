// Draws the trace `wire sim` prints as a timing diagram: a clock row, a line
// for each one-bit signal and a bus for each wider one.

interface Trace {
	names: string[];
	/** One row per printed cycle: each signal's value, as printed. */
	cycles: Map<string, string>[];
}

const LINE = /^\s*\d+ ps \[[^\]]*\]:\s*(.*)$/;

/** The trace in `text`, or undefined when it holds no cycle lines. */
export function parse(text: string): Trace | undefined {
	const names: string[] = [];
	const cycles: Map<string, string>[] = [];
	for (const line of text.split('\n')) {
		const match = LINE.exec(line);
		if (!match) continue;
		const values = new Map<string, string>();
		for (const pair of match[1].matchAll(/([\w.[\]]+)=(\S+)/g)) {
			values.set(pair[1], pair[2]);
			if (!names.includes(pair[1])) names.push(pair[1]);
		}
		cycles.push(values);
	}
	return cycles.length ? { names, cycles } : undefined;
}

const ROW = 36;
const TOP = 26;
const CHAR = 7.4;

function escapeHtml(text: string): string {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

/** An SVG of `trace`, at least `width` pixels wide. */
export function draw(trace: Trace, width: number): string {
	const n = trace.cycles.length;
	const rows = ['clk', ...trace.names];
	const label = Math.max(...rows.map((name) => name.length)) * CHAR + 28;
	const cell = Math.max(24, (width - label - 8) / n);
	const w = label + n * cell + 8;
	const h = TOP + rows.length * ROW + 6;
	const x = (i: number) => label + i * cell;
	const parts: string[] = [];

	// The cycle grid and its numbers.
	const every = Math.ceil(36 / cell);
	for (let i = 0; i <= n; i++) {
		parts.push(`<line class="w-grid" x1="${x(i)}" y1="${TOP - 6}" x2="${x(i)}" y2="${h - 4}"/>`);
		if (i < n && i % every === 0) {
			parts.push(`<text class="w-tick" x="${x(i) + 4}" y="${TOP - 11}">${i}</text>`);
		}
	}

	rows.forEach((name, r) => {
		const top = TOP + r * ROW + 6;
		const bottom = top + ROW - 14;
		const mid = (top + bottom) / 2;
		parts.push(`<text class="w-name" x="12" y="${mid + 4}">${escapeHtml(name)}</text>`);

		if (r === 0) {
			let d = `M${x(0)} ${bottom}`;
			for (let i = 0; i < n; i++) d += `V${top}H${x(i) + cell / 2}V${bottom}H${x(i + 1)}`;
			parts.push(`<path class="w-clk" d="${d}"/>`);
			return;
		}

		const values = trace.cycles.map((cycle) => cycle.get(name) ?? '');
		if (values.every((value) => value === '0' || value === '1')) {
			let d = '';
			values.forEach((value, i) => {
				const y = value === '1' ? top : bottom;
				d += i === 0 ? `M${x(0)} ${y}` : `V${y}`;
				d += `H${x(i + 1)}`;
			});
			parts.push(`<path class="w-bit" d="${d}"/>`);
			return;
		}

		// A bus: one segment per run of equal values.
		let start = 0;
		for (let i = 1; i <= n; i++) {
			if (i < n && values[i] === values[start]) continue;
			const x0 = x(start) + 1;
			const x1 = x(i) - 1;
			const slant = Math.min(5, (x1 - x0) / 2);
			parts.push(
				`<polygon class="w-bus" points="${x0},${mid} ${x0 + slant},${top} ${x1 - slant},${top} ${x1},${mid} ${x1 - slant},${bottom} ${x0 + slant},${bottom}"/>`,
			);
			if (values[start].length * CHAR + 6 < x1 - x0) {
				parts.push(`<text class="w-value" x="${(x0 + x1) / 2}" y="${mid + 4}">${escapeHtml(values[start])}</text>`);
			}
			start = i;
		}
	});

	return `<svg class="wave" role="img" aria-label="Waveform of the simulation" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${parts.join('')}</svg>`;
}
