// Starlight's route middleware, named in astro.config.mjs. A docs page's
// og:title is the page title alone, so a shared link read only "Install".
// It now matches the page's <title>, which ends in "Wire HDL".

import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

export const onRequest = defineRouteMiddleware((context) => {
	const { head } = context.locals.starlightRoute;
	const title = head.find((entry) => entry.tag === 'title')?.content;
	const ogTitle = head.find((entry) => entry.tag === 'meta' && entry.attrs?.property === 'og:title');
	if (title && ogTitle?.attrs) ogTitle.attrs.content = title;
});
