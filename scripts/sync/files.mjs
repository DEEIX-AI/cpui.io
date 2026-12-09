import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Writes `value` as the JSON the site's data files use: tabs, and a final newline. */
export const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, '\t') + '\n');

/** Makes `path` an empty folder, so that what is no longer generated does not linger. */
export function resetDir(path) {
	rmSync(path, { recursive: true, force: true });
	mkdirSync(path, { recursive: true });
}
