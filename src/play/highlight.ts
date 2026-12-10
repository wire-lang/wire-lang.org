// Highlighting for the playground: Wire source, the Verilog `wire verilog`
// prints, and the diagnostics and results of the other commands. Each
// function returns HTML whose spans have the classes tokens.css colours.

function escapeHtml(text: string): string {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** A run of text, and the token class it is coloured as. */
export interface Segment {
	text: string;
	kind?: string;
}

/** Splits `code` into the matches of `pattern`'s named groups and the text between them. */
function segments(code: string, pattern: RegExp): Segment[] {
	const out: Segment[] = [];
	let last = 0;
	for (const match of code.matchAll(pattern)) {
		const kind = Object.entries(match.groups ?? {}).find(([, text]) => text !== undefined)?.[0];
		if (match.index > last) out.push({ text: code.slice(last, match.index) });
		out.push({ text: match[0], kind: kind === 'number2' ? 'number' : kind });
		last = match.index + match[0].length;
	}
	if (last < code.length) out.push({ text: code.slice(last) });
	return out;
}

/** Renders segments as HTML, each coloured one in a span of class `t-<kind>`. */
export function toHtml(parts: Segment[]): string {
	return parts
		.map(({ text, kind }) => (kind ? `<span class="t-${kind}">${escapeHtml(text)}</span>` : escapeHtml(text)))
		.join('');
}

// The token patterns of src/lib/wire.tmLanguage.json, in the same order.
const WIRE = new RegExp(
	[
		'(?<comment>//.*)',
		String.raw`(?<string>"(?:[^"\\\n]|\\.)*")`,
		String.raw`(?<attribute>#\[[^\]\n]*\])`,
		String.raw`(?<number>\b0[bB][01_?]+\b|\b0[xX][0-9a-fA-F_]+\b|\b[0-9][0-9_]*\b|\b(?:true|false)\b)`,
		String.raw`(?<keyword>\b(?:if|else|match|for|in|return|module|extern|domain|struct|enum|interface|fn|const|let|reg|mem|comb|pipeline|stage|latency|use|pub|type|as|out|inout|flip|assert|assume|cover|sync|async|high|low|none)\b)`,
		String.raw`(?<type>\b(?:bool|u|s|Index|clock|reset|int|uint|str)\b(?=\s*(?:<|[,;)>\]=]|$))|\b[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*\b)`,
		String.raw`(?<number2>\b[A-Z][A-Z0-9_]*\b)`,
		String.raw`(?<fn>\b[a-z_][a-zA-Z0-9_]*(?=\s*(?:::\s*<[^>]*>\s*)?\())`,
		'(?<domain>@[A-Za-z_][A-Za-z0-9_]*)',
	].join('|'),
	'gm',
);

const VERILOG = new RegExp(
	[
		'(?<comment>//.*)',
		String.raw`(?<attribute>\x60\w+)`,
		String.raw`(?<number>\b\d+'[sS]?[bodhBODH][0-9a-fA-F_xzXZ?]+|\b\d+\b)`,
		String.raw`(?<keyword>\b(?:module|endmodule|input|output|inout|wire|reg|logic|assign|always|always_comb|always_ff|initial|forever|begin|end|if|else|case|casez|unique|priority|endcase|default|posedge|negedge|or|localparam|parameter|signed|integer|function|endfunction|generate|endgenerate|for|genvar|typedef|enum|struct|packed|assert|assume|cover|property|disable|iff)\b)`,
		String.raw`(?<fn>\$\w+)`,
	].join('|'),
	'gm',
);

export function wireSegments(code: string): Segment[] {
	return segments(code, WIRE);
}

export function verilogSegments(code: string): Segment[] {
	return segments(code, VERILOG);
}

export function wire(code: string): string {
	return toHtml(wireSegments(code));
}

export function verilog(code: string): string {
	return toHtml(verilogSegments(code));
}

/** Diagnostics, simulation traces and test and formal results. */
export function output(text: string): string {
	return text
		.split('\n')
		.map((line) => {
			const html = escapeHtml(line);
			const sim = html.match(/^(\s*\d+ ps) (\[[^\]]*\]):(.*)$/);
			if (sim) {
				const values = sim[3].replace(/(\w+)=(\S+)/g, '$1=<span class="t-number">$2</span>');
				return `<span class="t-comment">${sim[1]}</span> <span class="t-domain">${sim[2]}</span>:${values}`;
			}
			if (/^\s*(\d+ )?\|/.test(line) && /\^/.test(line)) {
				return html
					.replace(/(\^+)/g, '<span class="t-error">$1</span>')
					.replace(/^(\s*\d* ?\|)/, '<span class="t-comment">$1</span>');
			}
			if (/^\s*\d* ?\|/.test(line)) {
				return html.replace(/^(\s*\d* ?\|)/, '<span class="t-comment">$1</span>');
			}
			return html
				.replace(/^(\S+:\d+:\d+:) /, '<span class="t-comment">$1</span> ')
				.replace(/\b(error(?:\[\w+\])?)(?=:)/, '<span class="t-error">$1</span>')
				.replace(/\b(note|help)\b:/, '<span class="t-type">$1</span>:')
				.replace(/\b(ok|PASSED|[1-9]\d* passed)\b/g, '<span class="t-ok">$1</span>')
				.replace(/\b(FAILED|[1-9]\d* failed)\b/g, '<span class="t-error">$1</span>');
		})
		.join('\n');
}
