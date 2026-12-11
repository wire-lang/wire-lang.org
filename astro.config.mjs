// @ts-check

import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import { ExpressiveCodeTheme } from '@astrojs/starlight/expressive-code';
import { defineConfig } from 'astro/config';
import inlineCode from './src/lib/inline-code-plugin.ts';
import { lastmod } from './src/lib/lastmod.ts';
import { commands, stdModules } from './src/lib/reference.ts';
import { darkTheme, lightTheme } from './src/lib/theme.ts';
import wireGrammar from './src/lib/wire.tmLanguage.json' with { type: 'json' };

const REPO = 'https://github.com/wire-lang/wire';
const SITE = process.env.SITE_ORIGIN || 'https://wire-lang.org';

// A fully static build: `bun run build` writes plain files to dist/, served
// at the root of the host. SITE_ORIGIN gives the address for the canonical
// URL and the sitemap.
//
// The homepage, the playground and the other pages outside the docs are in
// src/pages/ with the layout src/layouts/Site.astro. The docs under /docs/
// are Starlight's, written in src/content/docs/docs/, and their reference
// pages are generated in src/pages/docs/.
export default defineConfig({
	site: SITE,
	output: 'static',
	trailingSlash: 'always',
	build: { format: 'directory', inlineStylesheets: 'always' },
	devToolbar: { enabled: false },
	// Inline code is coloured as Wire or Verilog where it reads as code.
	markdown: { processor: satteri({ hastPlugins: [inlineCode] }) },
	integrations: [
		// Named here, Starlight leaves the sitemap to it. Each page's lastmod is when its content last changed.
		sitemap({ serialize: (item) => ({ ...item, lastmod: lastmod(item.url)?.toISOString() }) }),
		starlight({
			// The suffix of every docs title. "Wire" alone is also a common word and a messenger.
			title: 'Wire HDL',
			description: 'How to use Wire, the hardware description language that compiles to Verilog.',
			favicon: '/favicon.svg',
			head: [
				// The icon iOS shows for a saved page, made by scripts/icon.ts, and the browser's colour for the page's chrome.
				{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
				{ tag: 'meta', attrs: { name: 'theme-color', content: '#0a0a0b', media: '(prefers-color-scheme: dark)' } },
				{ tag: 'meta', attrs: { name: 'theme-color', content: '#fbfbfa', media: '(prefers-color-scheme: light)' } },
				// Starlight sets the other Open Graph tags. The image is public/og.png, made by scripts/og.ts.
				{ tag: 'meta', attrs: { property: 'og:image', content: new URL('/og.png', SITE).href } },
				{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
				{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
				{
					tag: 'meta',
					attrs: {
						property: 'og:image:alt',
						content: 'Wire HDL: type-checked RTL. A hardware description language that compiles to Verilog.',
					},
				},
			],
			// Ends each docs page's og:title in "Wire HDL", like its <title>.
			routeMiddleware: './src/routeData.ts',
			social: [{ icon: 'github', label: 'GitHub', href: REPO }],
			editLink: { baseUrl: 'https://github.com/wire-lang/wire-lang.org/edit/main/' },
			customCss: ['./src/styles/docs.css'],
			components: { Header: './src/components/DocsHeader.astro' },
			// Code blocks are highlighted at build time, with their styles inlined into the page.
			expressiveCode: {
				emitExternalStylesheet: false,
				shiki: { langs: [/** @type {any} */ (wireGrammar)] },
				themes: [new ExpressiveCodeTheme(darkTheme), new ExpressiveCodeTheme(lightTheme)],
				styleOverrides: {
					borderRadius: '8px',
					borderColor: 'var(--line)',
					codeFontFamily: 'var(--mono)',
					codeFontSize: '0.8125rem',
					codeLineHeight: '1.65',
					uiFontFamily: 'var(--mono)',
					uiFontSize: '0.75rem',
					codePaddingBlock: '0.9rem',
					codePaddingInline: '1.1rem',
					frames: {
						frameBoxShadowCssValue: 'none',
						editorTabBarBackground: 'var(--code-bar)',
						editorActiveTabBackground: 'var(--code-bg)',
						editorActiveTabIndicatorTopColor: 'var(--accent)',
						editorTabBarBorderBottomColor: 'var(--line)',
						editorBackground: 'var(--code-bg)',
						terminalBackground: 'var(--code-bg)',
						terminalTitlebarBackground: 'var(--code-bar)',
						terminalTitlebarBorderBottomColor: 'var(--line)',
						terminalTitlebarDotsOpacity: '0.35',
						inlineButtonForeground: 'var(--fg)',
					},
				},
			},
			sidebar: [
				{
					label: 'Start',
					items: [
						{ label: 'Introduction', link: '/docs/' },
						{ label: 'Install', link: '/docs/install/' },
						{ label: 'Quickstart', link: '/docs/quickstart/' },
						{ label: 'Playground', link: '/play/' },
					],
				},
				{
					label: 'Learn',
					items: [
						{ label: 'Wire for Verilog users', link: '/docs/verilog/' },
						{ label: 'Examples', link: '/docs/examples/' },
						{ label: 'Using Wire in your flow', link: '/docs/flow/' },
					],
				},
				{
					label: 'Command line',
					collapsed: true,
					items: [
						{ label: 'All commands', link: '/docs/reference/cli/' },
						...commands.map((command) => ({ label: `wire ${command}`, link: `/docs/reference/cli/${command}/` })),
					],
				},
				{
					label: 'Standard library',
					collapsed: true,
					items: stdModules().map((module) => ({ label: module.path, link: `/docs/reference/std/${module.slug}/` })),
				},
				{ label: 'Changelog', link: '/docs/changelog/' },
			],
		}),
	],
});
