// Lists the repositories on GitHub that carry the `cpui` topic and are not in
// `src/content/showcase/` yet, as Markdown: candidates for a maintainer to look at, not entries.
//
//   pnpm scan:showcase

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/content/showcase/', import.meta.url).pathname;
const shown = new Set(
	readdirSync(root, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => JSON.parse(readFileSync(join(root, entry.name, 'project.json'), 'utf8')).repository.toLowerCase()),
);

const headers = { 'user-agent': 'cpui-site-scan', accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const found = [];
for (let page = 1; ; page++) {
	const response = await fetch(`https://api.github.com/search/repositories?q=topic:cpui&per_page=100&page=${page}`, {
		headers,
	});
	if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
	const { items } = await response.json();
	found.push(...items);
	if (items.length < 100) break;
}

// The framework itself, forks, and what has been put away.
const candidates = found.filter(
	(repo) =>
		!repo.fork && !repo.archived && repo.full_name !== 'DEEIX-AI/cpui' && !shown.has(repo.full_name.toLowerCase()),
);

if (candidates.length === 0) {
	console.log('No new repositories with the `cpui` topic.');
} else {
	console.log(
		'Repositories with the `cpui` topic that the showcase does not show yet. Look at each one: it should use CPUI and be a project people can use, and an application needs a screenshot.\n',
	);
	for (const repo of candidates) {
		const text = (repo.description ?? '').replace(/\s+/g, ' ').slice(0, 120);
		console.log(
			`- [ ] [${repo.full_name}](${repo.html_url}) · ★${repo.stargazers_count} · pushed ${repo.pushed_at.slice(0, 10)}${text ? ` · ${text}` : ''}`,
		);
	}
}
