// Checks what the schema of `src/content/showcase/` cannot: the files and the images of each
// project, and, with `--online`, that its repository is public and in use.
//
//   pnpm check:showcase [--online]

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const root = new URL('../src/content/showcase/', import.meta.url).pathname;
const online = process.argv.includes('--online');
const problems = [];
const problem = (slug, text) => problems.push(`${slug}: ${text}`);

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILES = /^(project\.json|cover(-dark)?\.(png|jpe?g|webp)|icon\.(png|webp))$/;
const MAX_BYTES = 2 * 1024 * 1024;

const projects = [];
for (const entry of readdirSync(root, { withFileTypes: true })) {
	if (!entry.isDirectory()) {
		problem(entry.name, 'only folders belong here');
		continue;
	}
	const slug = entry.name;
	const dir = join(root, slug);
	if (!SLUG.test(slug)) problem(slug, 'name the folder in lower case with hyphens, as `my-project`');
	let project;
	try {
		project = JSON.parse(readFileSync(join(dir, 'project.json'), 'utf8'));
	} catch (error) {
		problem(slug, `project.json: ${error.message}`);
		continue;
	}
	projects.push({ slug, dir, project });
	for (const file of readdirSync(dir)) {
		if (!FILES.test(file)) problem(slug, `${file} is not one of project.json, cover, cover-dark or icon`);
	}
}

const seen = new Map();
for (const { slug, dir, project } of projects) {
	const repository = String(project.repository).toLowerCase();
	if (seen.has(repository)) problem(slug, `${project.repository} is already shown by ${seen.get(repository)}`);
	seen.set(repository, slug);

	for (const key of ['cover', 'coverDark', 'icon']) {
		if (!project[key]) continue;
		const file = join(dir, project[key]);
		let size;
		try {
			size = statSync(file).size;
		} catch {
			problem(slug, `${key}: ${project[key]} is missing`);
			continue;
		}
		if (size > MAX_BYTES) problem(slug, `${project[key]} is ${(size / 1048576).toFixed(1)} MB; keep it under 2 MB`);
		const { width, height } = await sharp(file).metadata();
		if (key === 'icon') {
			if (width !== height || width < 64)
				problem(slug, `the icon is ${width}x${height}; make it square, 64 px or more`);
		} else {
			const ratio = width / height;
			if (width < 800) problem(slug, `${project[key]} is ${width} px wide; make it at least 800, best 1600x900`);
			// The site cuts the cover to 16:9 from the top, so a very tall one loses most of itself.
			if (ratio < 1.2 || ratio > 2.2)
				problem(slug, `${project[key]} is ${width}x${height}; the shape should be near 16:9`);
		}
	}
}

if (online) {
	const headers = { 'user-agent': 'cpui-site-check', accept: 'application/vnd.github+json' };
	if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	for (const { slug, project } of projects) {
		const response = await fetch(`https://api.github.com/repos/${project.repository}`, { headers });
		if (response.status === 404) problem(slug, `${project.repository} does not exist, or is private`);
		else if (response.status === 403 || response.status === 429)
			console.warn(`rate limited: ${slug} not checked online`);
		else if (!response.ok) problem(slug, `GitHub answered ${response.status} for ${project.repository}`);
		else {
			const repository = await response.json();
			if (repository.archived) problem(slug, `${project.repository} is archived`);
			// GitHub says `NOASSERTION` or nothing when it cannot tell, and then the data stands.
			const license = repository.license?.spdx_id;
			if (license && license !== 'NOASSERTION' && license !== project.license)
				problem(slug, `license is "${project.license}", GitHub shows "${license}"`);
		}
	}
}

if (problems.length > 0) {
	console.error(problems.map((text) => `  ${text}`).join('\n'));
	console.error(`\n${problems.length} problem(s) in src/content/showcase/`);
	process.exit(1);
}
console.log(
	`${projects.length} projects in src/content/showcase/ look right${online ? ', repositories checked online' : ''}`,
);
