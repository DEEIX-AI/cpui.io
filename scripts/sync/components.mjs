// The component pages: one per widget, from the rows of the catalog and the documentation of the
// methods, with their Chinese kept by hand in `zh.json`.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resetDir } from './files.mjs';

// One page per widget; rows that show the same method share a page.
// A method that is another way to use a widget is shown on that widget's page.
const variants = {
	avatar_group: 'avatar',
	calendar_range: 'calendar',
	date_range_picker: 'date_picker',
	grid_cols: 'grid',
	heading: 'text',
	menu_item: 'menu_bar',
	multi_combobox: 'combobox',
	multi_toggle_group: 'toggle_group',
	title: 'text',
};

/** The components of the catalog: the widgets' rows grouped by the method they show. */
export function buildComponents(widgets, docs) {
	const components = [];
	for (const [index, widget] of widgets.entries()) {
		const own = widget.api.match(/[a-z_]+(?=[^.a-z_]|$)/g).find((word) => word !== 'ui');
		const method = variants[own] ?? own;
		let component = components.find((c) => c.method === method);
		if (!component) {
			const words = method.split('_');
			const onUi = widget.api.includes(`ui.${method}`);
			const { methods, element } = onUi ? docs.reference(method) : { methods: [], element: false };
			component = {
				method,
				slug: words.join('-'),
				title: words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
				group: widget.group,
				api: widget.api,
				summary: docs.summary(method, onUi),
				reference: methods,
				element,
				rows: [],
			};
			components.push(component);
		}
		component.rows.push({ index, what: widget.what });
	}
	return components;
}

/**
 * `stages.json` names components and examples by hand: a rename in the catalog must not leave a
 * stale entry behind.
 */
export function checkStages(components, stages) {
	const named = [...stages.anchored, ...stages.centered, ...stages.scrolls, ...Object.keys(stages.compact)];
	for (const method of named) {
		if (!components.some((c) => c.method === method)) {
			throw new Error(`stages.json names "${method}", which is not a component of the catalog`);
		}
	}
	for (const [method, rows] of Object.entries(stages.compact)) {
		const have = components.find((c) => c.method === method).rows.map((r) => r.what);
		for (const what of rows) {
			if (!have.includes(what)) throw new Error(`stages.json: "${method}" has no example "${what}"`);
		}
	}
}

/**
 * Warns of what the Chinese of the pages lacks, which stays English, and of what `zh.json` keeps
 * that matches nothing in the catalog any more.
 */
export function checkTranslations(components, widgets, shared, zh) {
	const settings = [...new Set([...shared, ...components.flatMap((c) => c.reference)].map((m) => m.doc))];
	const missing = [
		...components.filter((c) => !zh.titles[c.slug]).map((c) => `title ${c.slug}`),
		...components.filter((c) => c.summary && !zh.text[c.summary]).map((c) => `summary ${c.slug}`),
		...widgets.filter((w) => !zh.text[w.what]).map((w) => `heading ${w.what}`),
		...settings.filter((doc) => doc && !zh.text[doc]).map((doc) => `setting ${doc.slice(0, 40)}`),
	];
	const slugs = new Set(components.map((c) => c.slug));
	const groups = new Set(widgets.map((w) => w.group));
	const sentences = new Set([...components.map((c) => c.summary), ...widgets.map((w) => w.what), ...settings]);
	const stale = [
		...Object.keys(zh.titles)
			.filter((slug) => !slugs.has(slug))
			.map((slug) => `title ${slug}`),
		...Object.keys(zh.groups)
			.filter((group) => !groups.has(group))
			.map((group) => `group ${group}`),
		...Object.keys(zh.text)
			.filter((text) => !sentences.has(text))
			.map((text) => `text ${text.slice(0, 40)}`),
	];
	for (const [what, list] of [
		['lacks', missing],
		['keeps, unused,', stale],
	]) {
		if (list.length) console.warn(`zh.json ${what} ${list.length} entries, e.g. ${list.slice(0, 3).join('; ')}`);
	}
}

/** Writes the page of each component and the index, in both languages. */
export function writeComponentPages(site, components, zh) {
	for (const [to, up, chinese] of /** @type {const} */ ([
		['src/content/docs/components', '../../..', false],
		['src/content/docs/zh-cn/components', '../../../..', true],
	])) {
		resetDir(join(site, to));
		for (const component of components) {
			const title = (chinese && zh.titles[component.slug]) || component.title;
			const page = [
				'---',
				`title: ${JSON.stringify(title)}`,
				`description: ${JSON.stringify(component.rows[0].what)}`,
				'---',
				`import Component from '${up}/components/Component.astro';`,
				'',
				`<Component slug="${component.slug}" />`,
				'',
			];
			writeFileSync(join(site, to, `${component.slug}.mdx`), page.join('\n'));
		}
		const index = [
			'---',
			`title: ${chinese ? '组件' : 'Components'}`,
			`description: ${chinese ? 'CPUI 窗口参考和组件交互示例。' : 'Window management and live examples of CPUI widgets.'}`,
			'---',
			`import ComponentIndex from '${up}/components/ComponentIndex.astro';`,
			'',
			chinese
				? '设置标题栏、恢复窗口位置或管理多个窗口，见[窗口](./window/)。'
				: 'See [Window](./window/) to set up a title bar, restore window positions or manage multiple windows.',
			'',
			chinese
				? '下方的组件示例由 CPUI 在 CPU 上实时绘制。代码取自 `catalog` 示例，可用 `cargo run --release -p cpui --example catalog` 运行。'
				: 'CPUI draws the widgets below live on the CPU. The code comes from the `catalog` example. Run it with `cargo run --release -p cpui --example catalog`.',
			'',
			'<ComponentIndex />',
			'',
		];
		writeFileSync(join(site, to, 'index.mdx'), index.join('\n'));
	}
}
