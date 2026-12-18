// Checks what the schema of `src/content/showcase/` cannot: the files and the images of each
// project, and, with `--online`, that its repository is public and in use.
//
//   pnpm check:showcase [--online]

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { github, showcaseDir as root } from './lib/github.mjs';

const online = process.argv.includes('--online');
const problems = [];
const problem = (slug, text) => problems.push(`${slug}: ${text}`);

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILES = /^(project\.json|cover(-dark|-zh)?\.(png|jpe?g|webp)|icon\.(png|webp))$/;
const MAX_BYTES = 2 * 1024 * 1024;

// The issue form lists the categories by hand: it must offer exactly those of the table.
const categories = JSON.parse(readFileSync(new URL('../src/data/showcase-categories.json', import.meta.url), 'utf8'));
const form = readFileSync(new URL('../.github/ISSUE_TEMPLATE/showcase.yml', import.meta.url), 'utf8');
const offered = form
	.match(/id: category[\s\S]*?options:\n((?:\s+- .+\n)+)/)?.[1]
	.match(/- (.+)/g)
	?.map((line) => line.slice(2));
const wanted = Object.values(categories).map((name) => name.en);
if (JSON.stringify(offered) !== JSON.stringify(wanted)) {
	problem('showcase.yml', `the category options are [${offered}], the table has [${wanted}]`);
}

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
		if (!FILES.test(file)) problem(slug, `${file} is not one of project.json, cover, cover-dark, cover-zh or icon`);
	}
}

const seen = new Map();
for (const { slug, dir, project } of projects) {
	const repository = String(project.repository).toLowerCase();
	if (seen.has(repository)) problem(slug, `${project.repository} is already shown by ${seen.get(repository)}`);
	seen.set(repository, slug);

	for (const key of ['cover', 'coverDark', 'coverZh', 'icon']) {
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
			// The site cuts the cover to 16:9 from the top, so a very tall cover loses most of its content.
			if (ratio < 1.2 || ratio > 2.2)
				problem(slug, `${project[key]} is ${width}x${height}; the shape should be near 16:9`);
		}
	}
}

if (online) {
	for (const { slug, project } of projects) {
		// A network failure or a server error says nothing about the project: it is reported, not failed.
		const response = await github(`repos/${project.repository}`).catch(() => undefined);
		if (!response || response.status >= 500) console.warn(`GitHub unavailable: ${slug} not checked online`);
		else if (response.status === 404) problem(slug, `${project.repository} does not exist, or is private`);
		else if (response.status === 403 || response.status === 429)
			console.warn(`rate limited: ${slug} not checked online`);
		else if (!response.ok) problem(slug, `GitHub answered ${response.status} for ${project.repository}`);
		else {
			const repository = await response.json();
			if (repository.archived) problem(slug, `${project.repository} is archived`);
			// The license is the one GitHub shows; none when GitHub shows none (or `NOASSERTION`).
			const license = repository.license?.spdx_id;
			const shown = license && license !== 'NOASSERTION' ? license : undefined;
			if (shown !== project.license)
				problem(
					slug,
					`license is ${project.license ? `"${project.license}"` : 'missing'}, GitHub shows ${shown ? `"${shown}"` : 'none'}`,
				);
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
