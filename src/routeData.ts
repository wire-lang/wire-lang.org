// Starlight's route middleware, named in astro.config.mjs.
//
// A docs page's og:title is the page title alone, so a shared link read
// only "Install". It now matches the page's <title>, which ends in "Wire HDL".
//
// The 404 page had a canonical URL, /404/, that no page has. It now has
// none, and asks search engines not to index it.

import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const { head } = route;
	const title = head.find((entry) => entry.tag === 'title')?.content;
	const ogTitle = head.find((entry) => entry.tag === 'meta' && entry.attrs?.property === 'og:title');
	if (title && ogTitle?.attrs) ogTitle.attrs.content = title;

	if (route.entry.id === '404') {
		route.head = head.filter((entry) => !(entry.tag === 'link' && entry.attrs?.rel === 'canonical'));
		route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } });
	}
});
