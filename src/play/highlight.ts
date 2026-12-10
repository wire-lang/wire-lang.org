// Highlighting for the playground: Wire source, the Verilog `wire verilog`
// prints, and the diagnostics and results of the other commands. Each
// function returns HTML whose spans carry the classes play.css colours.

function escapeHtml(text: string): string {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Runs `pattern`'s named groups over `code`, wrapping each match in a span of the group's class. */
function tokens(code: string, pattern: RegExp): string {
	let html = '';
	let last = 0;
	for (const match of code.matchAll(pattern)) {
		const kind = Object.entries(match.groups ?? {}).find(([, text]) => text !== undefined)?.[0];
		html += escapeHtml(code.slice(last, match.index));
		html += kind ? `<span class="t-${kind}">${escapeHtml(match[0])}</span>` : escapeHtml(match[0]);
		last = match.index + match[0].length;
	}
	return html + escapeHtml(code.slice(last));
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
		String.raw`(?<keyword>\b(?:module|endmodule|input|output|inout|wire|reg|logic|assign|always|initial|begin|end|if|else|case|casez|endcase|default|posedge|negedge|or|localparam|parameter|signed|integer|function|endfunction|generate|endgenerate|for|genvar)\b)`,
		String.raw`(?<fn>\$\w+)`,
	].join('|'),
	'gm',
);

export function wire(code: string): string {
	return tokens(code, WIRE).replace(/class="t-number2"/g, 'class="t-number"');
}

export function verilog(code: string): string {
	return tokens(code, VERILOG);
}

/** Diagnostics, simulation traces and test and formal results. */
export function output(text: string): string {
	return text
		.split('\n')
		.map((line) => {
			const html = escapeHtml(line);
			if (/^\s*\d+ ps \[/.test(line)) {
				return html
					.replace(/^(\s*\d+ ps) (\[[^\]]*\]):/, '<span class="t-comment">$1</span> <span class="t-domain">$2</span>:')
					.replace(/(\w+)=(\S+)/g, '$1=<span class="t-number">$2</span>');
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
