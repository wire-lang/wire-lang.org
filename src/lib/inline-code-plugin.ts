// A Sätteri hast plugin that colours inline code in Markdown with inlineSegments.

import type { Element, ElementContent } from 'hast';
import { defineHastPlugin } from 'satteri';
import { inlineSegments } from './inline-code';

export default defineHastPlugin({
	name: 'wire-inline-code',
	element: {
		filter: ['code'],
		visit(node: Readonly<Element>, ctx) {
			const [text] = node.children;
			if (node.children.length !== 1 || text.type !== 'text') return;
			if (ctx.parent(node)?.type === 'element' && (ctx.parent(node) as Element).tagName === 'pre') return;
			const parts = inlineSegments(text.value);
			if (!parts) return;
			const children = parts.map(
				({ text, kind }): ElementContent =>
					kind
						? {
								type: 'element',
								tagName: 'span',
								properties: { className: [`t-${kind}`] },
								children: [{ type: 'text', value: text }],
							}
						: { type: 'text', value: text },
			);
			return { ...node, children };
		},
	},
});
