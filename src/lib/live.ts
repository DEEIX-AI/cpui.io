// The live examples: one CPUI app for the whole visit, with a window in each example's canvas.
// The site moves between pages without reloading, so the app outlives each page; the windows of a
// page are closed when the site leaves it.

import { base } from './site';

/** The module that `scripts/web.sh site` builds in the CPUI repository. */
interface Live {
	default(): Promise<unknown>;
	start(host: string): void;
	show(canvas: string, row: number, ink: Float32Array, top: number | undefined, shown: () => void): void;
	show_gallery(canvas: string, chinese: boolean, shown: () => void, resized: (height: number) => void): void;
	show_icons(
		canvas: string,
		chinese: boolean,
		category: string | undefined,
		shown: () => void,
		resized: (height: number) => void,
	): void;
	close(canvas: string): void;
	set_dark(dark: boolean): void;
}

declare global {
	/** Frame times that CPUI records when the page is opened with `?frames`. */
	var cpuiFrames: number[] | undefined;
	/** The WebAssembly instance, exposed with `?frames` for measurement. */
	var cpuiLive: unknown;
}

const dark = () => document.documentElement.dataset.theme === 'dark';
let live: Promise<Live> | undefined;
let canvases = 0;
/** The ids of the canvases that have a window. */
const open = new Set<string>();

if (new URLSearchParams(location.search).has('frames')) globalThis.cpuiFrames = [];

/** Loads the module and starts the app, the first time an example comes into view. */
function load(): Promise<Live> {
	// A full URL: the dev server refuses to serve a path inside `public` as a module.
	const url = new URL(`${base}/live/cpui_site.js`, location.origin).href;
	live ??= import(/* @vite-ignore */ url).then(async (module: Live) => {
		const wasm = await module.default();
		module.set_dark(dark());
		new MutationObserver(() => module.set_dark(dark())).observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme'],
		});
		if (globalThis.cpuiFrames) globalThis.cpuiLive = wasm;
		// The app's own window: an empty canvas that persists across pages.
		const host = document.createElement('canvas');
		host.id = 'cpui-host-canvas';
		document.getElementById('cpui-host')!.append(host);
		module.start(host.id);
		return module;
	});
	return live;
}

/** Adds a canvas to `stage` and returns its id. Unless `scrolls`, the wheel scrolls the page. */
function addCanvas(stage: HTMLElement, scrolls: boolean): string {
	const canvas = document.createElement('canvas');
	canvas.id = `cpui-live-${canvases++}`;
	canvas.setAttribute('role', 'img');
	canvas.setAttribute('aria-label', stage.dataset.label ?? '');
	// CPUI focuses the canvas when it is pressed; that must not scroll the page.
	canvas.focus = () => HTMLElement.prototype.focus.call(canvas, { preventScroll: true });
	stage.append(canvas);
	if (!scrolls) {
		// Captured before CPUI sees it, so that the wheel scrolls the page.
		stage.addEventListener('wheel', (event) => event.stopPropagation(), { capture: true });
		canvas.style.touchAction = 'pan-y';
	}
	open.add(canvas.id);
	return canvas.id;
}

/** Fades the canvas in once it has drawn its first frame. */
const reveal = (stage: HTMLElement) => () => requestAnimationFrame(() => stage.classList.add('live'));

/** Shows catalog row `row` in `stage`; `ink` and `top` are passed to the module's `show`. */
export async function showRow(stage: HTMLElement, row: number, ink: Float32Array, top?: number) {
	const module = await load();
	module.show(addCanvas(stage, 'scrolls' in stage.dataset), row, ink, top, reveal(stage));
}

/**
 * Shows a view in `stage`. The gallery and a single icon category grow to their content's height,
 * so that the page scrolls them; the full icon browser keeps the stage's height and scrolls inside,
 * so it keeps the wheel.
 */
export async function showView(stage: HTMLElement, view: 'gallery' | 'icons', chinese: boolean, category?: string) {
	const module = await load();
	const resized = (height: number) => (stage.style.height = `${height}px`);
	if (view === 'icons') {
		const canvas = addCanvas(stage, category === undefined);
		module.show_icons(canvas, chinese, category, reveal(stage), resized);
		return;
	}
	module.show_gallery(addCanvas(stage, false), chinese, reveal(stage), resized);
}

/** Whether the browser can run the live examples. */
export const supported = () => typeof WebAssembly === 'object' && 'IntersectionObserver' in window;

// Close the windows of the page the site has left.
document.addEventListener('astro:after-swap', () => {
	const gone = [...open].filter((id) => !document.getElementById(id));
	if (gone.length === 0) return;
	gone.forEach((id) => open.delete(id));
	live?.then((module) => gone.forEach((id) => module.close(id)));
});
