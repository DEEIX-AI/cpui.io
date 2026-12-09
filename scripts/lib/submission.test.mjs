import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverAddress, folderName, isGitHubAddress, projectJson, readForm, repositoryOf } from './submission.mjs';

test('the form is read by the start of each heading, and an empty answer is empty', () => {
	const field = readForm(
		'### Repository / 仓库\n\nhttps://github.com/o/n\n\n### 中文介绍（可选）\n\n_No response_\n\n### Cover / 封面\n\ntext\nmore\n',
	);
	assert.equal(field('Repository'), 'https://github.com/o/n');
	assert.equal(field('中文介绍'), '');
	assert.equal(field('Cover'), 'text\nmore');
	assert.equal(field('Missing'), '');
});

test('a repository is an address or owner/name, and nothing else', () => {
	for (const text of ['https://github.com/o/n', 'o/n', 'https://github.com/o/n.git', 'https://github.com/o/n/']) {
		assert.equal(repositoryOf(text), 'o/n', text);
	}
	for (const text of ['', 'not a repo', 'https://example.com/o/n', 'o/n/extra']) {
		assert.equal(repositoryOf(text), undefined, text);
	}
});

test('a folder is named in lower case with hyphens', () => {
	assert.equal(folderName('Scoop-Manager'), 'scoop-manager');
	assert.equal(folderName('My.App_X'), 'my-app-x');
	assert.equal(folderName('---'), '');
});

test('the cover is the first image, from GitHub only', () => {
	assert.equal(
		coverAddress('![a](https://github.com/user-attachments/assets/1) ![b](https://x.y/z.png)'),
		'https://github.com/user-attachments/assets/1',
	);
	assert.equal(
		coverAddress('<img width="8" src="https://github.com/user-attachments/assets/2" />'),
		'https://github.com/user-attachments/assets/2',
	);
	assert.equal(coverAddress('no image'), undefined);
	assert.ok(isGitHubAddress('https://github.com/user-attachments/assets/1'));
	assert.ok(isGitHubAddress('https://private-user-images.githubusercontent.com/1/a.png'));
	assert.ok(!isGitHubAddress('https://github.com/o/n/issues'));
	assert.ok(!isGitHubAddress('https://example.com/a.png'));
});

test('project.json keeps short arrays on one line, as Prettier writes them', () => {
	const text = projectJson({ name: 'N', categories: ['utilities'], description: { en: 'A.' } });
	assert.equal(text, '{\n\t"name": "N",\n\t"categories": ["utilities"],\n\t"description": {\n\t\t"en": "A."\n\t}\n}\n');
});
