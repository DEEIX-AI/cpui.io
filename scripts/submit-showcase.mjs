// Turns an issue made with the form "Add a project to the showcase" into the project's folder in
// `src/content/showcase/`:
//   node scripts/submit-showcase.mjs <event.json>
// where the file is the `issues` event (`$GITHUB_EVENT_PATH`). The issue is data, never code: each
// field is checked here, and the folder is checked again by `check-showcase.mjs` and the schema,
// which the workflow runs next. Writes `slug=` and `repository=` to `$GITHUB_OUTPUT`.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const root = new URL('../src/content/showcase/', import.meta.url).pathname;
const categories = JSON.parse(readFileSync(new URL('../src/data/showcase-categories.json', import.meta.url), 'utf8'));

class Problem extends Error {}
const fail = (message) => {
	throw new Problem(message);
};

/** The sections of an issue form's body, by the start of their heading. */
function sections(body) {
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

const headers = { 'user-agent': 'cpui-site-submit', accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

/** The image the issue shows under "Cover", as a buffer, from a GitHub address only. */
async function cover(text) {
	const link = text.match(/!\[[^\]]*\]\((https:\/\/[^)\s]+)\)/) ?? text.match(/<img[^>]+src="(https:\/\/[^"]+)"/);
	if (!link) fail('An application needs a cover: drag a screenshot into the Cover field.');
	const github = (url) => {
		const { hostname, pathname } = new URL(url);
		return (
			hostname.endsWith('.githubusercontent.com') ||
			(hostname === 'github.com' && pathname.startsWith('/user-attachments/'))
		);
	};
	if (!github(link[1])) fail('The cover must be an image attached to the issue, not a link elsewhere.');
	const response = await fetch(link[1], { headers: { 'user-agent': headers['user-agent'] }, redirect: 'follow' });
	if (!response.ok) fail(`The cover could not be downloaded (${response.status}).`);
	if (!github(response.url)) fail('The cover was served from outside GitHub.');
	if (!response.headers.get('content-type')?.startsWith('image/')) fail('The cover is not an image.');
	const image = Buffer.from(await response.arrayBuffer());
	if (image.length > 10 * 1024 * 1024) fail('The cover is over 10 MB.');
	return sharp(image).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

async function main(eventFile) {
	const body = JSON.parse(readFileSync(eventFile, 'utf8')).issue?.body ?? '';
	const field = sections(body);

	const repository = field('Repository').match(/^(?:https:\/\/github\.com\/)?([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1];
	if (!repository) fail('The repository is not an address like https://github.com/owner/name.');
	const answer = await fetch(`https://api.github.com/repos/${repository}`, { headers });
	if (answer.status === 404) fail(`${repository} does not exist, or is private.`);
	if (!answer.ok) fail(`GitHub answered ${answer.status} for ${repository}.`);
	const repo = await answer.json();
	if (repo.archived) fail(`${repository} is archived.`);
	const license = repo.license?.spdx_id;
	if (!license || license === 'NOASSERTION') {
		fail(`GitHub shows no license for ${repository}. Add a LICENSE file, so that the card can name it.`);
	}

	const slug = repo.name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	if (!slug) fail(`No folder name can be made from ${repo.name}.`);
	const folder = join(root, slug);
	if (existsSync(folder)) fail(`${repository} is in the showcase already.`);

	const category = Object.entries(categories).find(([, names]) => names.en === field('Category'));
	if (!category) fail('Choose one of the categories in the form.');
	const kind = { Application: 'application', Library: 'library' }[field('Type')];
	if (!kind) fail('Choose Application or Library.');
	const english = field('One sentence');
	const chinese = field('中文介绍');
	const project = {
		name: field('Name'),
		repository: `${repo.owner.login}/${repo.name}`,
		author: field('Author'),
		license,
		kind,
		categories: [category[0]],
		description: chinese ? { en: english, zh: chinese } : { en: english },
	};
	if (!project.name || !project.author || !english) fail('The name, the author and the sentence are needed.');

	mkdirSync(folder, { recursive: true });
	if (kind === 'application') {
		const image = await cover(field('Cover'));
		writeFileSync(join(folder, 'cover.webp'), image);
		project.cover = './cover.webp';
	}
	// Written as Prettier writes it, so that the format check passes: short arrays on one line.
	const text = JSON.stringify(project, null, '\t').replace(
		/\[\s+("[^\]]*?")\s+\]/g,
		(_, items) => `[${items.replace(/,\s+/g, ', ')}]`,
	);
	writeFileSync(join(folder, 'project.json'), text + '\n');

	if (process.env.GITHUB_OUTPUT) {
		appendFileSync(process.env.GITHUB_OUTPUT, `slug=${slug}\nrepository=${project.repository}\n`);
	}
	console.log(`Created src/content/showcase/${slug}/ for ${project.repository}`);
}

try {
	await main(process.argv[2] ?? fail('Usage: node scripts/submit-showcase.mjs <event.json>'));
} catch (error) {
	if (!(error instanceof Problem)) throw error;
	console.error(error.message);
	process.exit(1);
}
