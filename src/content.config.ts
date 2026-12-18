import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import categories from './data/showcase-categories.json';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

/** The site's own interface strings, translated in `src/content/i18n/`. */
const strings = z
	.object({
		'site.nav.label': z.string(),
		'site.nav.docs': z.string(),
		'site.nav.showcase': z.string(),
		'site.nav.components': z.string(),
		'site.nav.icons': z.string(),
		'site.showcase.official': z.string(),
		'site.showcase.external': z.string(),
		'site.language.short': z.string(),
		'site.language.name': z.string(),
		'site.theme.toggle': z.string(),
		'site.hero.release': z.string(),
		'site.gallery.label': z.string(),
		'site.icons.label': z.string(),
		'site.icons.browse': z.string(),
		'site.component.basic': z.string(),
		'site.component.reference': z.string(),
		'site.component.setting': z.string(),
		'site.component.description': z.string(),
		'site.component.shared': z.string(),
	})
	.partial();

/**
 * A project built with CPUI, one folder of `src/content/showcase/` each: `project.json` and its
 * images. `CONTRIBUTING.md` says how to add one.
 */
const showcase = defineCollection({
	loader: glob({ pattern: '*/project.json', base: './src/content/showcase' }),
	schema: ({ image }) =>
		z
			.object({
				name: z.string().min(1).max(40),
				/** `owner/name` on GitHub. */
				repository: z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'Use owner/name, as on GitHub'),
				author: z.string().min(1).max(40),
				/** The SPDX identifier GitHub shows for the repository, such as `MIT` or `GPL-3.0`; none when GitHub shows none. */
				license: z.string().min(2).max(40).optional(),
				kind: z.enum(['application', 'library']),
				/** A key of `src/data/showcase-categories.json`. */
				category: z.enum(Object.keys(categories) as [keyof typeof categories, ...(keyof typeof categories)[]]),
				/** Made by DEEIX AI: shown in a section of its own, first. */
				official: z.boolean().default(false),
				/** Where it stands among the others of its grid, the lowest first; those without one follow by name. */
				order: z.number().int().positive().optional(),
				description: z.object({
					en: z.string().min(10).max(140).regex(/\.$/, 'End with a full stop'),
					/** Shown instead of `en` on the Chinese pages, when there is one. */
					zh: z.string().min(2).max(80).regex(/。$/, '以句号结尾').optional(),
				}),
				/** A screenshot, shown from the top at 16:9. Applications need one. `pnpm check:showcase` checks the sizes. */
				cover: image().optional(),
				/** The cover for the dark theme, where the app looks different in it. */
				coverDark: image().optional(),
				/** The cover on the Chinese pages, where the picture has Chinese text of its own. */
				coverZh: image().optional(),
				/** A square logo. */
				icon: image().optional(),
			})
			.refine((project) => project.kind === 'library' || project.cover, {
				message: 'An application needs a cover',
				path: ['cover'],
			}),
});

export const collections = {
	showcase,
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend: strings }) }),
};
