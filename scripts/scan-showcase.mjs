// Lists the repositories on GitHub that carry the `cpui` topic and are not in
// `src/content/showcase/` yet, as Markdown: candidates for a maintainer to look at, not entries.
//
//   pnpm scan:showcase

import { github, shownRepositories } from './lib/github.mjs';

const shown = shownRepositories();

const found = [];
for (let page = 1; ; page++) {
	const response = await github(`search/repositories?q=topic:cpui&per_page=100&page=${page}`);
	if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
	const { items } = await response.json();
	found.push(...items);
	if (items.length < 100) break;
}

// Not the framework or this site, nor forks and archived repositories.
const own = new Set(['deeix-ai/cpui', 'deeix-ai/cpui.io']);
const candidates = found.filter(
	(repo) =>
		!repo.fork && !repo.archived && !own.has(repo.full_name.toLowerCase()) && !shown.has(repo.full_name.toLowerCase()),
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
