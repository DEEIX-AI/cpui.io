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

/** Writes the guides of both languages under `site`; returns how many pages it wrote. */
export function syncGuides(site, root) {
	for (const [from, to, chinese] of [
		['docs', 'src/content/docs/guides', false],
		['docs/zh-CN', 'src/content/docs/zh-cn/guides', true],
	]) {
		resetDir(join(site, to));
		for (const name of pages) {
			const source = readFileSync(join(root, from, `${name}.md`), 'utf8');
			writeFileSync(join(site, to, `${name}.md`), guide(source, chinese));
		}
	}
	return pages.length * 2;
}
