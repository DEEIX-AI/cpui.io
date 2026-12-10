// The pure parts of turning an issue made with the form "Add a project to the showcase" into a
// project: reading the form. `submit-showcase.mjs` does the rest.

/** The sections of an issue form's body, found by the start of their heading. */
export function readForm(body) {
	const found = new Map();
	for (const part of body.split(/^### /m).slice(1)) {
		const [heading, ...rest] = part.split('\n');
		const value = rest.join('\n').trim();
		found.set(heading.trim(), value === '_No response_' ? '' : value);
	}
	return (start) => {
		for (const [heading, value] of found) if (heading.startsWith(start)) return value;
		return '';
	};
}

/** `owner/name` from a GitHub address or from `owner/name` itself, or nothing. */
export const repositoryOf = (text) => text.match(/^(?:https:\/\/github\.com\/)?([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1];

/** The name of a project's folder: lower case, words joined by hyphens. */
export const folderName = (name) =>
	name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** Whether an address is one that GitHub serves attachments from. */
export function isGitHubAddress(url) {
	const { hostname, pathname } = new URL(url);
	return (
		hostname.endsWith('.githubusercontent.com') ||
		(hostname === 'github.com' && pathname.startsWith('/user-attachments/'))
	);
}

/**
 * Whether `url`, where a download ended after its redirects, is storage GitHub serves attachments
 * from: its own hosts, or the Amazon S3 buckets it redirects `user-attachments` to.
 */
export function isGitHubStorage(url) {
	const { protocol, hostname } = new URL(url);
	return (
		protocol === 'https:' &&
		(isGitHubAddress(url) || /^github-production-[a-z-]+-[0-9a-f]+\.s3\.amazonaws\.com$/.test(hostname))
	);
}

/**
 * What is wrong with the text of a project's name, author or sentence, in words for the issue, or
 * nothing. The limits are those of the schema in `src/content.config.ts`, which would otherwise
 * stop the build with a message about the file, not the form.
 */
export function textProblem(label, text, { min = 1, max, stop }) {
	if (text.length < min) return `${label} is too short: ${min} characters at least.`;
	if (text.length > max) return `${label} is ${text.length} characters long; ${max} at most. Shorten it.`;
	if (stop && !text.endsWith(stop)) return `${label} must end with "${stop}".`;
}

/** The address of the first image in the form's Cover field, written as Markdown or as HTML. */
export const coverAddress = (text) =>
	(text.match(/!\[[^\]]*\]\((https:\/\/[^)\s]+)\)/) ?? text.match(/<img[^>]+src="(https:\/\/[^"]+)"/))?.[1];
