// The icon pages: an overview with every icon, and one page per category of the icon set.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resetDir, writeJson } from './files.mjs';

/** Writes the icon pages under `site`; returns the categories of the icon set. */
export function syncIcons(site, root) {
	const iconSource = readFileSync(join(root, 'crates/cpui-icons/src/lib.rs'), 'utf8');
	const browser = readFileSync(join(root, 'crates/cpui/examples/common/icons.rs'), 'utf8');
	const iconCategories = [...iconSource.matchAll(/\n\s+Category::(\w+) => "([^"]+)",/g)].map(([, variant, title]) => ({
		variant,
		slug: variant.toLowerCase(),
		title,
		zh: browser.match(new RegExp(`IconCategory::${variant} => "([^"]+)"`))?.[1] ?? title,
	}));
	if (iconCategories.length === 0) throw new Error('no icon categories found in cpui-icons');
	writeJson(join(site, 'src/data/icon-categories.json'), iconCategories);
	for (const [to, up, chinese] of /** @type {const} */ ([
		['src/content/docs/icons', '../../..', false],
		['src/content/docs/zh-cn/icons', '../../../..', true],
	])) {
		resetDir(join(site, to));
		const view = `import LiveView from '${up}/components/LiveView.astro';`;
		const overview = [
			'---',
			`title: ${chinese ? '图标' : 'Icons'}`,
			`description: ${chinese ? 'CPUI 的内置线性图标，由 CPUI 实时绘制。' : "CPUI's built-in line icons, drawn live by CPUI."}`,
			'---',
			view,
			'',
			chinese
				? '基于 24 × 24 网格的线性图标。点击图标复制名称，用 `ui.icon(IconName::Folder)` 显示。在其他项目中可使用 [`cpui-icons`](https://crates.io/crates/cpui-icons)。'
				: 'Line icons on a 24 × 24 grid. Click an icon to copy its name, then show it with `ui.icon(IconName::Folder)`. Outside CPUI, use the [`cpui-icons`](https://crates.io/crates/cpui-icons) crate.',
			'',
			'<LiveView view="icons" />',
			'',
		];
		writeFileSync(join(site, to, 'index.mdx'), overview.join('\n'));
		for (const category of iconCategories) {
			const title = chinese ? category.zh : category.title;
			const page = [
				'---',
				`title: ${JSON.stringify(title)}`,
				`description: ${JSON.stringify(chinese ? `CPUI 的${category.zh}图标。` : `CPUI's ${category.title.toLowerCase()} icons.`)}`,
				'---',
				view,
				'',
				`<LiveView view="icons" category="${category.variant}" />`,
				'',
			];
			writeFileSync(join(site, to, `${category.slug}.mdx`), page.join('\n'));
		}
	}
	return iconCategories;
}
