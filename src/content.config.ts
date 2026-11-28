import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

/** The site's own interface strings, translated in `src/content/i18n/`. */
const strings = z
	.object({
		'site.nav.label': z.string(),
		'site.nav.docs': z.string(),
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

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend: strings }) }),
};
