import components from '../data/components.json';
import zh from '../data/zh.json';

export type Component = (typeof components)[number];

export interface Heading {
	slug: string;
	text: string;
}

const titles: Record<string, string> = zh.titles;
const groups: Record<string, string> = zh.groups;
const text: Record<string, string> = zh.text;

export { components };

export const findComponent = (slug: string) => components.find((c) => c.slug === slug);

/** A sentence taken from the source, in Chinese when a translation exists. */
export const translate = (english: string, chinese: boolean) => (chinese && text[english]) || english;

export const componentTitle = (component: Component, chinese: boolean) =>
	(chinese && titles[component.slug]) || component.title;

export const groupName = (group: string, chinese: boolean) => (chinese && groups[group]) || group;

/** An anchor made from the English text, so that it is the same in both languages. */
const anchor = (english: string) =>
	english
		.toLowerCase()
		.replace(/`/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/**
 * The headings of a component page: one per example when there are several, then the API
 * reference. The page and its table of contents both use this list.
 */
export function componentHeadings(
	component: Component,
	chinese: boolean,
	labels: { basic: string; reference: string },
): Heading[] {
	const headings: Heading[] = [];
	if (component.rows.length > 1) {
		const used = new Set<string>();
		component.rows.forEach((row, position) => {
			const english = position === 0 ? 'Basic' : row.what;
			let slug = anchor(english) || `example-${position + 1}`;
			if (used.has(slug)) slug = `${slug}-${position + 1}`;
			used.add(slug);
			headings.push({ slug, text: position === 0 ? labels.basic : translate(row.what, chinese) });
		});
	}
	if (component.reference.length > 0) headings.push({ slug: 'api-reference', text: labels.reference });
	return headings;
}
