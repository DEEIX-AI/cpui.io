// The experimental TypeScript 7 checker also reads the `.astro` and `.ts` sources that Starlight
// and Expressive Code ship. Their virtual modules exist only at build time and come without type
// declarations, so they are declared here as untyped.
declare module 'virtual:starlight/*';
declare module 'virtual:astro-expressive-code/*';

/** A hash of the live module's files, set in `astro.config.mjs`. */
declare const __LIVE_VERSION__: string;
