/** The site's base path without a trailing slash; empty when the site is served from the root. */
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** The repository the site documents. */
export const repository = 'https://github.com/DEEIX-AI/cpui';

/** The two files of the live examples' module, built into `public/live/`. */
export const liveFiles = {
	module: `${base}/live/cpui_site.js?v=${__LIVE_VERSION__}`,
	wasm: `${base}/live/cpui_site_bg.wasm?v=${__LIVE_VERSION__}`,
};

/** Whether a Starlight locale is the Chinese one. */
export const isChinese = (locale: string | undefined) => locale === 'zh-cn';

/** The URL of a page in the given language. `path` starts with a slash. */
export const localized = (path: string, chinese: boolean) => `${base}${chinese ? '/zh-cn' : ''}${path}`;

/** A URL's path within the site, without the base and the language prefix. */
export const pagePath = (pathname: string) => pathname.slice(base.length).replace(/^\/zh-cn(?=\/|$)/, '') || '/';
