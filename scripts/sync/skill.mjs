// The guide for coding agents, as `npx skills add cpui.io` asks for it: an index and the files it lists.
import { cpSync, readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { resetDir, writeJson } from './files.mjs';

/** Copies `public/skill` to `public/.well-known/skills/cpui` under `site` and writes the index of its files. */
export function syncSkill(site) {
	const from = join(site, 'public/skill');
	const to = join(site, 'public/.well-known/skills');
	const description = readFileSync(join(from, 'SKILL.md'), 'utf8').match(/^description: (.+)$/m)?.[1];
	if (!description) throw new Error('no description in public/skill/SKILL.md');
	// The index contains URL paths, even when the site is built on Windows.
	const files = readdirSync(from, { recursive: true })
		.filter((file) => file.endsWith('.md'))
		.map((file) => file.replaceAll(sep, '/'));
	resetDir(to);
	cpSync(from, join(to, 'cpui'), { recursive: true });
	writeJson(join(to, 'index.json'), { skills: [{ name: 'cpui', description, files: files.sort() }] });
}
