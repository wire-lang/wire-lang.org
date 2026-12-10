// The code colours, dark and light, as Expressive Code themes. The site's
// own highlighter (src/play/highlight.ts) reads the same colours from the
// --syn-* variables in page.css, which repeat these values.

interface Syntax {
	bg: string;
	fg: string;
	comment: string;
	keyword: string;
	type: string;
	number: string;
	string: string;
	fn: string;
	attribute: string;
	domain: string;
	operator: string;
	selection: string;
}

export const dark: Syntax = {
	bg: '#111113',
	fg: '#e4e4e7',
	comment: '#6e6e78',
	keyword: '#ff7b5f',
	type: '#7fc8f8',
	number: '#f4c76a',
	string: '#9ee2a8',
	fn: '#f3d9b1',
	attribute: '#ffb070',
	domain: '#7fe0d4',
	operator: '#a1a1aa',
	selection: '#3a2420',
};

export const light: Syntax = {
	bg: '#f4f4f2',
	fg: '#1f1f23',
	comment: '#8a8a93',
	keyword: '#c7361f',
	type: '#0b6bb3',
	number: '#9a5a00',
	string: '#1d7a3a',
	fn: '#7a4a12',
	attribute: '#b4560c',
	domain: '#0f7d72',
	operator: '#6b6b73',
	selection: '#f6d5cd',
};

/** A VS Code theme, the format Expressive Code reads. */
function theme(name: string, type: 'dark' | 'light', s: Syntax) {
	const rule = (scope: string[], foreground: string, fontStyle?: string) => ({
		scope,
		settings: fontStyle ? { foreground, fontStyle } : { foreground },
	});
	return {
		name,
		type,
		colors: {
			'editor.background': s.bg,
			'editor.foreground': s.fg,
			'editor.selectionBackground': s.selection,
		},
		tokenColors: [
			rule(['comment', 'punctuation.definition.comment'], s.comment, 'italic'),
			rule(['keyword', 'storage', 'storage.type', 'storage.modifier'], s.keyword),
			rule(['keyword.operator', 'punctuation'], s.operator),
			rule(['entity.name.type', 'support.type', 'entity.name.class', 'support.class'], s.type),
			rule(['constant.numeric', 'constant.language', 'constant.other', 'constant'], s.number),
			rule(['string', 'constant.character.escape'], s.string),
			rule(['entity.name.function', 'support.function'], s.fn),
			rule(['meta.attribute', 'meta.preprocessor', 'keyword.control.directive'], s.attribute),
			rule(['variable.other.domain'], s.domain),
		],
	};
}

export const darkTheme = theme('wire-dark', 'dark', dark);
export const lightTheme = theme('wire-light', 'light', light);
