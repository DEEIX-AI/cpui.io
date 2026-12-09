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

/** Warns of what the Chinese of the pages lacks; what is missing stays English. */
export function warnUntranslated(components, widgets, shared, zh) {
	const untranslated = [
		...components.filter((c) => !zh.titles[c.slug]).map((c) => `title ${c.slug}`),
		...components.filter((c) => c.summary && !zh.text[c.summary]).map((c) => `summary ${c.slug}`),
		...widgets.filter((w) => !zh.text[w.what]).map((w) => `heading ${w.what}`),
		...[...new Set([...shared, ...components.flatMap((c) => c.reference)].map((m) => m.doc))]
			.filter((doc) => doc && !zh.text[doc])
			.map((doc) => `setting ${doc.slice(0, 40)}`),
	];
	if (untranslated.length) {
		console.warn(`zh.json lacks ${untranslated.length} entries, e.g. ${untranslated.slice(0, 3).join('; ')}`);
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
			`description: ${chinese ? 'CPUI 的全部组件，由 CPUI 自己绘制。' : 'Every CPUI widget, drawn by CPUI itself.'}`,
			'---',
			`import ComponentIndex from '${up}/components/ComponentIndex.astro';`,
			'',
			chinese
				? '每个组件页上的画面均由 CPUI 在 CPU 上实时绘制，网页不做任何修饰。代码取自 `catalog` 示例，可用 `cargo run --release -p cpui --example catalog` 运行。'
				: 'Every example on these pages is drawn live by CPUI on the CPU, with nothing added by the page. The\ncode comes from the `catalog` example; run it with `cargo run --release -p cpui --example catalog`.',
			'',
			'<ComponentIndex />',
			'',
		];
		writeFileSync(join(site, to, 'index.mdx'), index.join('\n'));
	}
}
