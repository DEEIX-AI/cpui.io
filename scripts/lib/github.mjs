// What the showcase scripts share: where the projects are, and a way to ask GitHub about them.
/** `src/content/showcase/`, with a trailing slash. */
export const showcaseDir = new URL('../../src/content/showcase/', import.meta.url).pathname;

/** A request to the GitHub API, with the token of `GITHUB_TOKEN` when there is one. */
export function github(path) {
	const headers = { 'user-agent': 'cpui-site', accept: 'application/vnd.github+json' };
	if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	return fetch(`https://api.github.com/${path}`, { headers });
}
