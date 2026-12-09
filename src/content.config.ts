import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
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
				kind: z.enum(['application', 'library']),
				/** Ours, to show first. */
				featured: z.boolean().default(false),
				description: z.object({
					en: z.string().min(10).max(140),
					/** Shown instead of `en` on the Chinese pages, when there is one. */
					zh: z.string().min(2).max(80).optional(),
				}),
				/** A screenshot, shown from the top at 16:9. Applications need one. `pnpm check:showcase` checks the sizes. */
				cover: image().optional(),
				/** The cover for the dark theme, where the app looks different in it. */
				coverDark: image().optional(),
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
