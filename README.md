# CPUI website

The source of [cpui.io](https://cpui.io), the documentation site of [CPUI](https://github.com/DEEIX-AI/cpui). It is built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build) and contains the landing page, a page for every component, and the guides in English and Chinese.

Contributions are welcome, most of all projects for the [showcase](https://cpui.io/showcase/): see [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md).

## Requirements

- Node.js and pnpm.
- The CPUI repository checked out beside this one as `../cpui`, or at the path in `CPUI_DIR`. The CPUI scripts referred to below look for this repository at `../cpui-frontend`, or at `CPUI_SITE`.

## Commands

| Command               | Action                                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm install`        | Installs the dependencies.                                                                                 |
| `pnpm dev`            | Generates the content and starts the development server on port 4321.                                      |
| `pnpm build`          | Generates the content and builds the site into `dist/`.                                                    |
| `pnpm preview`        | Serves the built site.                                                                                     |
| `pnpm check`          | Generates the content, type-checks the TypeScript and Astro files, checks the formatting and the showcase. |
| `pnpm test`           | Tests the parts of the scripts that need no network or CPUI checkout.                                      |
| `pnpm check:showcase` | Checks the files and images of the showcase; `--online` also checks the repositories.                      |
| `pnpm scan:showcase`  | Lists the repositories with the `cpui` topic that the showcase lacks.                                      |
| `pnpm format`         | Formats the source with Prettier.                                                                          |
| `pnpm sync`           | Generates the content only.                                                                                |

`dev` and `build` pass `--force` to clear Astro's render cache. Without it, a page cached before a change to the code block settings can reference a stylesheet that no longer exists.

Type checking uses TypeScript 7.1 with `@astrojs/ts-content-mapper`, which lets `tsc` check `.astro` files. Both are prereleases; `src/virtual-modules.d.ts` declares the build-time modules that Starlight's sources import.

## Structure

| Path                    | Contents                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| `astro.config.mjs`      | Site, Starlight, sidebar and code block configuration.                                                |
| `scripts/sync.mjs`      | Generates the guides, the component pages and their data from CPUI; its parts are in `scripts/sync/`. |
| `scripts/lib/`          | What the showcase scripts share.                                                                      |
| `src/components/`       | Starlight overrides (`Head`, `Header`, `Hero`, `PageFrame`) and page components.                      |
| `src/lib/`              | Shared helpers: URLs and locales, component data, sections, live examples.                            |
| `src/route-data.ts`     | Per-section sidebars and the tables of contents of component pages.                                   |
| `src/content/docs/`     | The landing and showcase pages; the guides and component pages are generated.                         |
| `src/content/showcase/` | The projects of the showcase, a folder each: `project.json` and its images.                           |
| `src/content/i18n/`     | The site's interface strings in English and Chinese.                                                  |
| `src/data/zh.json`      | Chinese for the component pages.                                                                      |
| `src/styles/custom.css` | The site's styles.                                                                                    |
| `public/live/`          | The live examples, compiled from CPUI to WebAssembly.                                                 |
| `.github/`              | CI, the weekly showcase scan, the issue forms and `CONTRIBUTING.md`.                                  |

## Generated content

The content is generated from the CPUI repository, so the site always matches the code.

- **Guides** are copied from CPUI's `docs/` and `docs/zh-CN/` by `scripts/sync.mjs`, which runs before `dev` and `build`. Edit them in the CPUI repository.
- **Component pages** are generated by `sync.mjs`, one per component. Each catalog row that shows the component becomes an example with its live canvas and its code. The summary and the API reference come from the documentation comments of the method and of the type it returns. `src/data/stages.json` lists which components get a taller stage for their popups and which keep the scroll wheel; `sync.mjs` fails when it names something the catalog no longer has.
- **Live examples.** Every example on the site is CPUI running in a canvas, not a picture. The module in `public/live/` is CPUI's `tools/site-live` compiled to WebAssembly (about 9 MB, 2.5 MB compressed). A page with examples starts fetching it as soon as it is parsed, and browsers keep it for good, as its URL carries a hash of its contents (`public/_headers`). After changing a widget, the catalog, the gallery or the framework, run in the CPUI repository:

  ```sh
  scripts/web.sh site
  ```

  Commit the result, so that building the site requires no Rust toolchain. The script needs the `wasm32-unknown-unknown` target and `wasm-bindgen`.

- **Example sizes.** `src/data/widgets.json` records what each catalog row shows and how much room it needs, so that a page reserves that room before its canvas draws. After changing a widget or the catalog, run in the CPUI repository:

  ```sh
  cargo run -p cpui-snapshots -- site
  ```

  Commit the result. `sync.mjs` fails when the file no longer matches the catalog.

- **Fonts.** Browsers have no system fonts, so the module embeds its own from `assets/fonts/` in the CPUI repository: Inter and Geist Mono in full, and Noto Sans for Chinese, Arabic and Hebrew reduced to the characters the examples use. After changing such text, run `scripts/site-fonts.sh` in the CPUI repository, then the two commands above.

## Deployment

The site is a Cloudflare Worker serving `dist/` as static assets, configured in `wrangler.jsonc`. Work happens on `dev`; `main` is what is published, and only `dev` is merged into it (the check "Release source"). Cloudflare builds every push to `main` with:

```sh
git clone --depth 1 --branch main https://github.com/DEEIX-AI/cpui.git ../cpui && pnpm build
```

and deploys with `npx wrangler deploy`. The build variables `NODE_VERSION` and `PNPM_VERSION` select the toolchain. A change in the CPUI repository alone does not start a build; retry the latest deployment in the Cloudflare dashboard to publish it.

## Translation

- Interface strings are in `src/content/i18n/en.json` and `zh-CN.json`, declared in `src/content.config.ts`.
- The Chinese of the component pages is maintained in `src/data/zh.json`: titles and group names by key, and every other sentence by its English text. `sync.mjs` reports missing entries, which are shown in English.
- The landing page is `src/content/docs/index.mdx` and the showcase page is `src/content/docs/showcase.mdx`, with the Chinese versions under `src/content/docs/zh-cn/`.

## Showcase

The page lists the projects of `src/content/showcase/`: one folder each, with `project.json` and its images, checked by the schema in `src/content.config.ts` and by `scripts/check-showcase.mjs`, which CI runs. Astro cuts each cover to 16:9 and makes the sizes the page needs. A project gets there by a pull request or an issue form, as `.github/CONTRIBUTING.md` says; a maintainer's label `accepted` on an issue makes `.github/workflows/showcase-submit.yml` open the pull request from `scripts/submit-showcase.mjs`; once a week `scripts/scan-showcase.mjs`, run by `.github/workflows/scan.yml`, opens an issue that lists the repositories with the `cpui` topic that are not shown yet.

## License

Apache License 2.0, see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). The projects in the showcase and their images belong to their authors.
