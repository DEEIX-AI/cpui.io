// The pure parts of turning an issue made with the form "Add a project to the showcase" into a
// project: reading the form, and writing what the folder holds. `submit-showcase.mjs` does the
// rest, and `submission.test.mjs` tests these.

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

/** The address of the first image in the form's Cover field, written as Markdown or as HTML. */
export const coverAddress = (text) =>
	(text.match(/!\[[^\]]*\]\((https:\/\/[^)\s]+)\)/) ?? text.match(/<img[^>]+src="(https:\/\/[^"]+)"/))?.[1];

/** `project.json` as Prettier writes it, so that the format check passes: short arrays on a line. */
export const projectJson = (project) =>
	JSON.stringify(project, null, '\t').replace(
		/\[\s+("[^\]]*?")\s+\]/g,
		(_, items) => `[${items.replace(/,\s+/g, ', ')}]`,
	) + '\n';
