// Highlighting for inline code in prose. A span is coloured as Wire or as
// Verilog when it reads as code in one of them, and left plain when it is a
// command, a flag, a path, or a bare name such as an error kind.

import { type Segment, toHtml, verilogSegments, wireSegments } from '../play/highlight';

const SHELL =
	/^(wire (new|init|check|verilog|sim|formal|test|lsp|fmt|completions|help|version|--|\d)|(brew|mise|curl|tar|shasum|sha256sum|verilator|iverilog|yosys|nextpnr-\w+|icepack|rm|swim|bun|cargo|git)\s)/;
const FLAG = /^--?\w/;
const PATH = /^[~.\w<>*-]*\/[\w.<>*/-]*$|^[\w.<>*-]*\.(wire|v|sv|vcd|toml|hs|gz|json|hex)$/;
const TOML_TABLE = /^\[[\w.]+\]$/;
const DOTTED_NAME = /^\w+(\.\w+)+$/;
const NAMES = /^[\w.:\s-]*$/;
const LITERAL = /^(0[bB][01_?]+|0[xX][\da-fA-F_]+|\d[\d_]*|true|false)$/;

const VERILOG =
	/^`|\d'[sS]?[bodhBODH]|\{\w+\{|\$\w|#\(|@\(|@\*|\|=>|\bwire\s*(\[|signed)|\binput\s|\b(always|always_comb|always_ff|assign|localparam|parameter|logic|typedef|packed|endmodule|posedge|negedge|casez|unique|priority|property|forever|genvar|generate|initial|full_case|parallel_case)\b/;
const VERILOG_WORDS = new Set(['case', 'default', 'begin', 'end', 'endcase', 'integer', 'output', 'input']);
const WIRE_WORDS = new Set(
	'if else match for in return module extern domain struct enum interface fn const let reg mem comb pipeline stage latency use pub type as out inout flip assert assume cover sync async high low none bool u s Index clock reset int uint str'.split(
		' ',
	),
);

/** The segments to colour `code` with, or `undefined` when it stays plain. */
export function inlineSegments(code: string): Segment[] | undefined {
	const text = code.trim();
	if (SHELL.test(text) || FLAG.test(text) || PATH.test(text) || TOML_TABLE.test(text) || DOTTED_NAME.test(text)) {
		return undefined;
	}
	let parts: Segment[] | undefined;
	if (VERILOG.test(text) || VERILOG_WORDS.has(text)) {
		parts = verilogSegments(code);
	} else if (!NAMES.test(text) || LITERAL.test(text) || text.split(/[^\w]+/).some((word) => WIRE_WORDS.has(word))) {
		parts = wireSegments(code);
	}
	return parts?.some((part) => part.kind) ? parts : undefined;
}

function escapeHtml(text: string): string {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** The HTML inside a `<code>` element for `code`. */
export function inlineHtml(code: string): string {
	const parts = inlineSegments(code);
	return parts ? toHtml(parts) : escapeHtml(code);
}
