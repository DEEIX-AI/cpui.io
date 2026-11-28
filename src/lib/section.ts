/** The parts of the site with their own sidebar: the guides, the component pages and the icons. */
export type Section = 'docs' | 'components' | 'icons';

/** The part of the site a page belongs to, from its id (`zh-cn/components/button`) or its URL. */
export const section = (path: string): Section =>
	/(^|\/)components(\/|$)/.test(path) ? 'components' : /(^|\/)icons(\/|$)/.test(path) ? 'icons' : 'docs';
