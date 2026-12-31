// Generates the site's content from the CPUI repository:
// - the guides, from `docs/` and `docs/zh-CN/`, with Starlight front matter;
// - the component pages and their data, from the catalog example and the documentation comments;
// - the icon pages.
// It also copies the guide for coding agents, `public/skill/`, to where `npx skills` looks for it.
// The parts are in `scripts/sync/`; this file runs them in order.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildComponents, checkStages, checkTranslations, writeComponentPages } from './sync/components.mjs';
import { readJson, writeJson } from './sync/files.mjs';
import { syncGuides } from './sync/guides.mjs';
import { syncIcons } from './sync/icons.mjs';
import { catalogRows, rustDocs } from './sync/rust-docs.mjs';
import { syncSkill } from './sync/skill.mjs';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
// The CPUI repository: beside this one unless `CPUI_DIR` says otherwise.
const root = process.env.CPUI_DIR ?? join(site, '../cpui');
if (!existsSync(join(root, 'crates/cpui'))) {
	throw new Error(`no CPUI repository at ${root}: set CPUI_DIR`);
}
const data = (name) => join(site, 'src/data', name);

const snippets = catalogRows(root);
const widgets = readJson(data('widgets.json'));
for (const [i, widget] of widgets.entries()) {
	if (snippets[i]?.api !== widget.api || snippets[i]?.what !== widget.what) {
		throw new Error(
			`widgets.json is out of date at "${widget.api}": run \`cargo run -p cpui-snapshots -- site\` in the CPUI repository`,
		);
	}
}
writeJson(data('snippets.json'), snippets);

const docs = rustDocs(root);
writeJson(data('shared.json'), docs.shared);
const components = buildComponents(widgets, docs);
writeJson(data('components.json'), components);
checkStages(components, readJson(data('stages.json')));
const zh = readJson(data('zh.json'));
checkTranslations(components, widgets, docs.shared, zh);
writeComponentPages(site, components, zh);

// Write the window reference after the catalog resets the component directories.
const guides = syncGuides(site, root);

const categories = syncIcons(site, root);

syncSkill(site);

console.log(`synced ${guides} guides, ${components.length} component pages and ${categories.length + 1} icon pages`);
