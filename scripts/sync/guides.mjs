// The guides: `docs/` and `docs/zh-CN/` of the CPUI repository, as pages with Starlight front matter.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resetDir } from './files.mjs';

const repository = 'https://github.com/DEEIX-AI/cpui/blob/main/';
const pages = [
	'guide',
	'layout',
	'theming',
	'i18n',
	'widgets',
	'accessibility',
	'testing',
	'desktop',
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

/** One guide as a page: its title in the front matter, links to other guides made relative. */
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

const windowPath = '../../components/window/';

/** Keep the guide's numbered entry and bookmarks. The full chapter lives under Components. */
function splitWindow(markdown, chinese) {
	const chapter = /^(## \d+\. (?:Windows|窗口))\n+([\s\S]*?)(?=^## )/m.exec(markdown);
	if (!chapter) throw new Error('Missing window chapter in ' + (chinese ? 'docs/zh-CN/guide.md' : 'docs/guide.md'));
	const [section, heading, body] = chapter;
	const topics = [...body.matchAll(/^### (.+)$/gm)].map(([, title]) => ({
		title,
		id: title.toLowerCase().replaceAll(' ', '-'),
	}));
	const intro = chinese
		? `如何自定义标题栏、恢复窗口位置、处理文件拖放或管理焦点，见[窗口](${windowPath})。`
		: `See [Window](${windowPath}) to customize the title bar, restore window positions, handle file drops or manage focus.`;
	const links = topics.map(({ title, id }) => `- <a id="${id}" href="${windowPath}#${id}">${title}</a>`);

	// Split the long opening list at API names shared by both translations.
	const groups = new Map([
		['Options::integrated_title_bar', chinese ? '标题栏与边框' : 'Title bars and borders'],
		['Options::transparent', chinese ? '透明窗口与点击穿透' : 'Transparency and click-through'],
		['ui.window_size', chinese ? '尺寸、位置与显示器' : 'Size, position and monitors'],
		['ui.dropped_files', chinese ? '文件拖放与对话框' : 'Drag and drop, file dialogs'],
		['ui.key_pressed', chinese ? '键盘、焦点与剪贴板' : 'Keyboard, focus and clipboard'],
		['App::close_requested', chinese ? '关闭前确认' : 'Confirm before closing'],
	]);
	const start = chinese
		? '从[第一个窗口](../../guides/guide/#2-第一个窗口)开始。用 `Options` 设置窗口的初始状态，用 `Ui` 操作当前窗口，用 `AppControl` 在没有窗口时响应事件。'
		: 'Start with [a first window](../../guides/guide/#2-a-first-window). Use `Options` to configure a window, `Ui` to control the current window and `AppControl` to handle events even when no windows are open.';
	const reference = body
		.replaceAll('](../', '](../../guides/')
		.replace(/^### /gm, '## ')
		.replace(/^- [^`\n]*(?:\n  [^`\n]*)*`([\w.:]+)/gm, (line, api) => {
			const title = groups.get(api);
			return title ? `\n## ${title}\n\n${line}` : line;
		});
	return {
		guide: markdown.replace(section, () => `${heading}\n\n${intro}\n\n${links.join('\n')}\n\n`),
		page: `---\ntitle: ${chinese ? '窗口' : 'Window'}\n---\n\n${start}\n\n## ${chinese ? '窗口控制' : 'Window controls'}\n\n${reference}`,
		topics,
	};
}

/** Writes the guides of both languages under `site`; returns how many pages it wrote. */
export function syncGuides(site, root) {
	for (const [from, to, chinese] of [
		['docs', 'src/content/docs/guides', false],
		['docs/zh-CN', 'src/content/docs/zh-cn/guides', true],
	]) {
		resetDir(join(site, to));
		const read = (name) => readFileSync(join(root, from, `${name}.md`), 'utf8');
		const windows = splitWindow(guide(read('guide'), chinese), chinese);
		writeFileSync(join(site, to, '../components/window.md'), windows.page);
		for (const name of pages) {
			let content = name === 'guide' ? windows.guide : guide(read(name), chinese);
			// Send links from other guides straight to the relocated topic.
			for (const { title, id } of windows.topics) {
				content = content.replaceAll(
					`[${chinese ? '入门指南' : 'guide'}](../guide/#${id})`,
					`[${chinese ? title : title + ' section'}](${windowPath}#${id})`,
				);
			}
			writeFileSync(join(site, to, `${name}.md`), content);
		}
	}
	return pages.length * 2;
}
