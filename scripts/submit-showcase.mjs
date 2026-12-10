// Turns an issue made with the form "Add a project to the showcase" into the project's folder in
// `src/content/showcase/`:
//   node scripts/submit-showcase.mjs <event.json>
// where the file is the `issues` event (`$GITHUB_EVENT_PATH`). The issue is data, never code: each
// field is checked here, and the folder is checked again by `check-showcase.mjs` and the schema,
// which the workflow runs next. Writes `slug=` and `repository=` to `$GITHUB_OUTPUT`.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { github, showcaseDir } from './lib/github.mjs';
import {
	coverAddress,
	folderName,
	isGitHubAddress,
	isGitHubStorage,
	readForm,
	repositoryOf,
	textProblem,
} from './lib/submission.mjs';

const categories = JSON.parse(readFileSync(new URL('../src/data/showcase-categories.json', import.meta.url), 'utf8'));

const MAX_COVER = 10 * 1024 * 1024;

class Problem extends Error {}
const fail = (message) => {
	throw new Problem(message);
};

/** The image the issue shows under "Cover", as a buffer, from a GitHub address only. */
async function cover(text) {
	const address = coverAddress(text);
	if (!address) fail('An application needs a cover: drag a screenshot into the Cover field.');
	if (!isGitHubAddress(address)) fail('The cover must be an image attached to the issue, not a link elsewhere.');
	const response = await fetch(address, { headers: { 'user-agent': 'cpui-site' }, redirect: 'follow' });
	if (!response.ok) fail(`The cover could not be downloaded (${response.status}).`);
	if (!isGitHubStorage(response.url)) fail('The cover was served from outside GitHub.');
	if (!/^image\/(png|jpeg|webp)$/.test(response.headers.get('content-type') ?? ''))
		fail('The cover must be a PNG, JPEG or WebP image.');
	if (Number(response.headers.get('content-length')) > MAX_COVER) fail('The cover is over 10 MB.');
	const image = Buffer.from(await response.arrayBuffer());
	if (image.length > MAX_COVER) fail('The cover is over 10 MB.');
	return sharp(image).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

async function main(eventFile) {
	const body = JSON.parse(readFileSync(eventFile, 'utf8')).issue?.body ?? '';
	const field = readForm(body);

	const repository = repositoryOf(field('Repository'));
	if (!repository) fail('The repository is not an address like https://github.com/owner/name.');
	const answer = await github(`repos/${repository}`);
	if (answer.status === 404) fail(`${repository} does not exist, or is private.`);
	if (!answer.ok) fail(`GitHub answered ${answer.status} for ${repository}.`);
	const repo = await answer.json();
	if (repo.archived) fail(`${repository} is archived.`);
	// The card names the license GitHub shows, and none when GitHub shows none.
	const license = repo.license?.spdx_id !== 'NOASSERTION' ? repo.license?.spdx_id : undefined;

	const slug = folderName(repo.name);
	if (!slug) fail(`No folder name can be made from ${repo.name}.`);
	const folder = join(showcaseDir, slug);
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
		category: category[0],
		description: chinese ? { en: english, zh: chinese } : { en: english },
	};
	if (!project.name || !project.author || !english) fail('The name, the author and the sentence are needed.');
	const problem =
		textProblem('The name', project.name, { max: 40 }) ??
		textProblem('The author', project.author, { max: 40 }) ??
		textProblem('The English sentence', english, { min: 10, max: 140, stop: '.' }) ??
		(chinese && textProblem('The Chinese sentence', chinese, { min: 2, max: 80, stop: '。' }));
	if (problem) fail(problem);

	mkdirSync(folder, { recursive: true });
	if (kind === 'application') {
		const image = await cover(field('Cover'));
		writeFileSync(join(folder, 'cover.webp'), image);
		project.cover = './cover.webp';
	}
	writeFileSync(join(folder, 'project.json'), JSON.stringify(project, null, '\t') + '\n');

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
