import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { componentHeadings, findComponent } from './lib/components';
import { section } from './lib/section';
import { isChinese } from './lib/site';

export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const { t } = context.locals;

	// The guides and the component pages each have their own sidebar, and the previous and next
	// links stay within it.
	const here = section(route.id);
	route.sidebar = route.sidebar.filter(
		(entry) => entry.type !== 'group' || entry.entries.some((e) => e.type === 'link' && section(e.href) === here),
	);
	const { prev, next } = route.pagination;
	if (prev && section(prev.href) !== here) route.pagination.prev = undefined;
	if (next && section(next.href) !== here) route.pagination.next = undefined;

	// A component page is rendered by a component, so Starlight finds no headings in its Markdown.
	// Its table of contents is filled in here instead.
	const slug = /^(?:zh-cn\/)?components\/([^/]+)$/.exec(route.id)?.[1];
	const component = slug && findComponent(slug);
	if (!component || !route.toc) return;
	const labels = { basic: t('site.component.basic'), reference: t('site.component.reference') };
	const headings = componentHeadings(component, isChinese(route.locale), labels);
	route.toc.items.push(...headings.map((h) => ({ depth: 2, ...h, children: [] })));
});
