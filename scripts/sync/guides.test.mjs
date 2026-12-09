import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guide, joinChinese, rust } from './guides.mjs';

test('the lines rustdoc hides are not shown', () => {
	assert.equal(rust('# use a::b;\nlet x = 1;\n#\n# fn hidden() {}\nlet y = 2;'), 'let x = 1;\nlet y = 2;');
});

test('hard-wrapped Chinese prose is joined, but code and lists are left alone', () => {
	assert.equal(joinChinese('第一行\n第二行，\n第三行'), '第一行第二行，第三行');
	assert.equal(joinChinese('```\n中\n文\n```'), '```\n中\n文\n```');
	assert.equal(joinChinese('说明：\n- 条目'), '说明：\n- 条目');
});

test('a guide takes its title from the heading, and its links to other guides become relative', () => {
	const page = guide(
		'# Layout\n\nSee [theming](theming.md#colors), [the source](../crates/cpui/src/ui.rs) and [home](https://x.y/).\n',
		false,
	);
	assert.ok(page.startsWith('---\ntitle: "Layout"\n---\n'));
	assert.ok(page.includes('[theming](../theming/#colors)'));
	assert.ok(page.includes('[the source](https://github.com/DEEIX-AI/cpui/blob/main/crates/cpui/src/ui.rs)'));
	assert.ok(page.includes('[home](https://x.y/)'));
});
