// The little Markdown that doc comments and the changelog use: paragraphs,
// lists, `code`, [links](url) and **bold**.

import { inlineHtml } from './inline-code';

function escapeHtml(text: string): string {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Renders one line's inline Markdown as HTML. */
export function inline(text: string): string {
	return text
		.split(/(`[^`]*`)/)
		.map((part) =>
			part.startsWith('`') && part.endsWith('`') && part.length > 1
				? `<code>${inlineHtml(part.slice(1, -1))}</code>`
				: escapeHtml(part)
						.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
						.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'),
		)
		.join('');
}

/** Renders paragraphs and `*` or `-` lists as HTML. */
export function blocks(text: string): string {
	const out: string[] = [];
	for (const block of text.trim().split(/\n\s*\n/)) {
		const lines = block.split('\n');
		if (lines.every((line) => /^\s*[-*] /.test(line) || /^\s{2,}\S/.test(line))) {
			const items: string[] = [];
			for (const line of lines) {
				if (/^\s*[-*] /.test(line)) items.push(line.replace(/^\s*[-*] /, ''));
				else items[items.length - 1] += ` ${line.trim()}`;
			}
			out.push(`<ul>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`);
		} else {
			out.push(`<p>${inline(lines.join(' '))}</p>`);
		}
	}
	return out.join('\n');
}
