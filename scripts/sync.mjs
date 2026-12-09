// Generates the site's content from the CPUI repository:
// - the guides, from `docs/` and `docs/zh-CN/`, with Starlight front matter;
// - the component pages and their data, from the catalog example and the documentation comments.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
// The CPUI repository: beside this one unless `CPUI_DIR` says otherwise.
const root = process.env.CPUI_DIR ?? join(site, '../cpui');
if (!existsSync(join(root, 'crates/cpui'))) {
	throw new Error(`no CPUI repository at ${root}: set CPUI_DIR`);
}
const repository = 'https://github.com/DEEIX-AI/cpui/blob/main/';
const pages = [
	'guide',
	'layout',
	'theming',
	'i18n',
	'widgets',
	'notifications',
	'distribution',
	'design',
	'performance',
	'roadmap',
	'versioning',
];

/** Removes the lines rustdoc hides and the attributes after the language. */
function rust(code) {
	const shown = code.split('\n').filter((line) => !/^\s*#( |$)/.test(line));
	return shown.join('\n').replace(/^\n+/, '');
}

/** Chinese characters and punctuation, between which a line break would show as a space. */
const cjk = '\\u2e80-\\u9fff\\uf900-\\ufaff\\uff00-\\uffef';
// A link whose text starts with a character counts as that character.
const betweenCjk = new RegExp(`([${cjk}])\\n[ \\t]*(?=\\[?[${cjk}])`, 'g');
/** After full-width punctuation, a break before anything but the start of a block. */
const afterPunctuation = /([\u3000-\u303f\uff00-\uffef])\n[ \t]*(?=[^\s\-*+#|>\d`]|`(?!``))/g;

/** Joins the lines of hard-wrapped Chinese prose, outside code blocks. */
function joinChinese(text) {
	return text
		.split(/(```[\s\S]*?```)/)
		.map((part, i) => (i % 2 ? part : part.replace(betweenCjk, '$1').replace(afterPunctuation, '$1')))
		.join('');
}

function guide(source, chinese) {
	const lines = source.split('\n');
	const title = lines.shift().replace(/^# /, '');
	// The line that switches language; the site has its own switch.
	let body = lines.join('\n').replace(/^\n*.*(English \||\| 简体中文).*\n/, '\n');
	body = body.replace(/```rust[^\n]*\n([\s\S]*?)```/g, (_, code) => '```rust\n' + rust(code) + '```');
	body = body.replace(/\]\(([^)#]*)(#[^)]*)?\)/g, (link, target, fragment = '') => {
		if (target === '' || /^[a-z]+:/.test(target)) {
			return link;
		}
		const name = target.replace(/^(\.\.\/)+/, '').replace(/^zh-CN\//, '');
		const inDocs = chinese ? !target.startsWith('../../') : !target.startsWith('../');
		const slug = name.replace(/\.md$/, '');
		if (inDocs && pages.includes(slug)) {
			return `](../${slug}/${fragment})`;
		}
		return `](${repository}${name}${fragment})`;
	});
	if (chinese) body = joinChinese(body);
	return `---\ntitle: ${JSON.stringify(title)}\n---\n${body}`;
}

for (const [from, to, chinese] of [
	['docs', 'src/content/docs/guides', false],
	['docs/zh-CN', 'src/content/docs/zh-cn/guides', true],
]) {
	rmSync(join(site, to), { recursive: true, force: true });
	mkdirSync(join(site, to), { recursive: true });
	for (const name of pages) {
		const source = readFileSync(join(root, from, `${name}.md`), 'utf8');
		writeFileSync(join(site, to, `${name}.md`), guide(source, chinese));
	}
}

/** The text of the block that opens at `open`, without its braces. */
function block(source, open) {
	let depth = 0;
	for (let i = open; i < source.length; i++) {
		if (source[i] === '{') {
			depth++;
		} else if (source[i] === '}' && --depth === 0) {
			return source.slice(open + 1, i);
		}
	}
	throw new Error('unbalanced braces in the catalog');
}

function dedent(code) {
	const lines = code.replace(/^\n+|\s+$/g, '').split('\n');
	const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
	return lines.map((l) => l.slice(indent)).join('\n');
}

const catalog = readFileSync(join(root, 'crates/cpui/examples/common/catalog.rs'), 'utf8');
const snippets = [];
// `row(ui, "api", "what", |ui| { … })`, possibly over several lines.
const row = /\brow\(\s*ui,\s*"([^"]*)",\s*"([^"]*)",\s*(?:move )?\|ui\| \{/g;
for (let match; (match = row.exec(catalog));) {
	const code = block(catalog, match.index + match[0].length - 1);
	snippets.push({ api: match[1], what: match[2], code: dedent(code) });
}
const widgets = JSON.parse(readFileSync(join(site, 'src/data/widgets.json'), 'utf8'));
for (const [i, widget] of widgets.entries()) {
	if (snippets[i]?.api !== widget.api || snippets[i]?.what !== widget.what) {
		throw new Error(
			`widgets.json is out of date at "${widget.api}": run \`cargo run -p cpui-snapshots -- site\` in the CPUI repository`,
		);
	}
}
writeFileSync(join(site, 'src/data/snippets.json'), JSON.stringify(snippets, null, '\t') + '\n');

/** Every Rust source file of the framework, the widgets first. */
function sources(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			return entry.name === 'tests' ? [] : sources(path);
		}
		return entry.name.endsWith('.rs') && entry.name !== 'tests.rs' ? [path] : [];
	});
}
const rank = (path) => (path.includes('/ui/') ? 0 : path.endsWith('/ui.rs') ? 1 : 2);
const rustFiles = sources(join(root, 'crates/cpui/src'))
	.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
	.map((path) => readFileSync(path, 'utf8'));
// Where a setting that is not a method of `Ui` is documented: styles first, then every widget.
const settingFiles = ['style.rs', 'ui/widget.rs', 'ui/container.rs'].map((name) =>
	readFileSync(join(root, 'crates/cpui/src', name), 'utf8'),
);

/** The first paragraph of the documentation of the public method `name`, on `Ui` if `onUi`. */
function summary(name, onUi) {
	const signature = new RegExp(`\\n\\s*pub (?:const )?fn ${name}\\b`, 'g');
	for (const file of onUi ? rustFiles : [...settingFiles, ...rustFiles]) {
		for (const match of file.matchAll(signature)) {
			const before = file.slice(0, match.index);
			const owner = before.slice(before.lastIndexOf('\nimpl')).split('\n')[1];
			if (onUi && !/ Ui<'/.test(owner)) {
				continue;
			}
			return docBefore(file, match.index);
		}
	}
	return '';
}

/** The first paragraph of the documentation comment above byte `at` of `file`, with links to
 * other items turned into plain code. */
function docBefore(file, at) {
	const doc = [];
	for (const line of file.slice(0, at).split('\n').reverse()) {
		const text = line.trim();
		if (text.startsWith('///')) {
			doc.unshift(text.slice(3).trim());
		} else if (!text.startsWith('#[')) {
			break;
		}
	}
	const end = doc.findIndex((line) => line === '' || line.startsWith('#'));
	return (end < 0 ? doc : doc.slice(0, end))
		.join(' ')
		.replace(/\[(`[^`]*`|[^\]]*)\](\([^)]*\))?/g, '$1')
		.replace(/`crate::/g, '`');
}

/** The public methods declared directly in the `impl` blocks whose header matches `header`. */
function methodsOf(header) {
	const found = [];
	for (const file of rustFiles) {
		for (const match of file.matchAll(header)) {
			const open = match.index + match[0].length - 1;
			const body = block(file, open);
			// Methods of the block itself are one level deeper than its header.
			const indent = file.slice(match.index + 1).match(/^ */)[0].length + 4;
			const declared = new RegExp(
				`\\n {${indent}}pub (?:const )?fn (\\w+)(?:<[^(]*>)?\\(([^{;]*?)\\)(?: -> [^{]+)? (?:where[^{]*)?\\{`,
				'g',
			);
			for (const fn of body.matchAll(declared)) {
				const params = fn[2]
					.split(',')
					.map((p) => p.trim().replace(/\s+/g, ' '))
					.filter((p) => p && !/^(mut |&mut |&)?self$/.test(p))
					.map((p) => p.replace(/^mut /, ''));
				found.push({
					name: fn[1],
					signature: `${fn[1]}(${params.join(', ')})`,
					doc: docBefore(file, open + 1 + fn.index),
				});
			}
			// Container forwards style methods through a macro: `name(args) => "example";`.
			const forwarded = body.match(/\n {4}styled! \{([\s\S]*?)\n {4}\}/);
			for (const line of forwarded ? forwarded[1].matchAll(/\n {8}(\w+)\(([^)]*)\) =>/g) : []) {
				found.push({
					name: line[1],
					signature: `${line[1]}(${line[2].trim()})`,
					doc: summary(line[1], false),
				});
			}
		}
	}
	// A method declared for several platforms appears once.
	return found.filter((m, i) => found.findIndex((other) => other.name === m.name) === i);
}

/** The settings of the widget that `ui.<method>` returns, from the type it returns. */
function reference(method) {
	const signature = new RegExp(`\\n\\s*pub fn ${method}\\b[^{]*?-> ([^{]+?)\\s*(?:where[^{]*)?\\{`, 'g');
	for (const file of rustFiles) {
		for (const match of file.matchAll(signature)) {
			const before = file.slice(0, match.index);
			const owner = before.slice(before.lastIndexOf('\nimpl')).split('\n')[1];
			if (!/ Ui<'/.test(owner)) {
				continue;
			}
			const returned = match[1];
			// `Element<'_, 'a, Button>`: the widget is the third argument.
			const element = returned.match(/^Element<[^,]+,[^,]+,\s*(\w+)/);
			if (element) {
				const own = methodsOf(new RegExp(`\\nimpl[^{\\n]*Element<[^{\\n]*\\b${element[1]}\\b[^{\\n]*\\{`, 'g'));
				// Settings shared through a macro, such as the tones of badges and alerts:
				// `tones!(Badge, …)` stands for the `impl Element<'_, '_, $ty>` in `tones`.
				const invoked = file.match(new RegExp(`\\n(\\w+)!\\(${element[1]},`));
				const viaMacro = invoked ? methodsOf(new RegExp(`\\n +impl Element<'_, '_, \\$ty> \\{`, 'g')) : [];
				return { methods: [...viaMacro, ...own], element: true };
			}
			const builder = returned.match(/^(\w+)(?:<.*>)?$/);
			if (builder && /^[A-Z]/.test(builder[1]) && builder[1] !== 'Response') {
				return {
					methods: methodsOf(new RegExp(`\\nimpl(?:<[^>]*>)? ${builder[1]}(?:<[^{\\n]*>)? \\{`, 'g')),
					element: false,
				};
			}
			return { methods: [], element: false };
		}
	}
	return { methods: [], element: false };
}

// What every widget's `Element` offers, whatever the widget.
const shared = methodsOf(/\nimpl<'u, 'a, W: Widget> Element<'u, 'a, W> \{/g);
writeFileSync(join(site, 'src/data/shared.json'), JSON.stringify(shared, null, '\t') + '\n');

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
const components = [];
for (const [index, widget] of widgets.entries()) {
	const own = widget.api.match(/[a-z_]+(?=[^.a-z_]|$)/g).find((word) => word !== 'ui');
	const method = variants[own] ?? own;
	let component = components.find((c) => c.method === method);
	if (!component) {
		const words = method.split('_');
		const onUi = widget.api.includes(`ui.${method}`);
		const { methods, element } = onUi ? reference(method) : { methods: [], element: false };
		component = {
			method,
			slug: words.join('-'),
			title: words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
			group: widget.group,
			api: widget.api,
			summary: summary(method, onUi),
			reference: methods,
			element,
			rows: [],
		};
		components.push(component);
	}
	component.rows.push({ index, what: widget.what });
}
writeFileSync(join(site, 'src/data/components.json'), JSON.stringify(components, null, '\t') + '\n');

// `stages.json` names components and examples by hand: a rename in the catalog must not leave a
// stale entry behind.
const stages = JSON.parse(readFileSync(join(site, 'src/data/stages.json'), 'utf8'));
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

// Chinese for the component pages, kept by hand; what is missing stays English.
const zh = JSON.parse(readFileSync(join(site, 'src/data/zh.json'), 'utf8'));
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

for (const [to, up, chinese] of /** @type {const} */ ([
	['src/content/docs/components', '../../..', false],
	['src/content/docs/zh-cn/components', '../../../..', true],
])) {
	rmSync(join(site, to), { recursive: true, force: true });
	mkdirSync(join(site, to), { recursive: true });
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
// The icon pages: an overview with every icon, and one page per category of the icon set.
const iconSource = readFileSync(join(root, 'crates/cpui-icons/src/lib.rs'), 'utf8');
const browser = readFileSync(join(root, 'crates/cpui/examples/common/icons.rs'), 'utf8');
const iconCategories = [...iconSource.matchAll(/\n\s+Category::(\w+) => "([^"]+)",/g)].map(([, variant, title]) => ({
	variant,
	slug: variant.toLowerCase(),
	title,
	zh: browser.match(new RegExp(`IconCategory::${variant} => "([^"]+)"`))?.[1] ?? title,
}));
if (iconCategories.length === 0) throw new Error('no icon categories found in cpui-icons');
writeFileSync(join(site, 'src/data/icon-categories.json'), JSON.stringify(iconCategories, null, '\t') + '\n');
for (const [to, up, chinese] of /** @type {const} */ ([
	['src/content/docs/icons', '../../..', false],
	['src/content/docs/zh-cn/icons', '../../../..', true],
])) {
	rmSync(join(site, to), { recursive: true, force: true });
	mkdirSync(join(site, to), { recursive: true });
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

console.log(
	`synced ${pages.length * 2} guides, ${components.length} component pages and ${iconCategories.length + 1} icon pages`,
);
