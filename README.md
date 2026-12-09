# cpui.io

English | [简体中文](README.zh-CN.md)

The source of [cpui.io](https://cpui.io), the website of [CPUI](https://github.com/DEEIX-AI/cpui): the guides, a page with live examples for every component, and a showcase of projects built with CPUI. Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build), in English and Chinese.

## Getting started

Requires Node.js, pnpm, and the CPUI repository checked out beside this one as `../cpui` (or at the path in `CPUI_DIR`).

```sh
pnpm install
pnpm dev   # http://localhost:4321
```

| Command               | Action                                                                         |
| --------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`            | Generates the content and starts the development server.                       |
| `pnpm build`          | Generates the content and builds the site into `dist/`.                        |
| `pnpm preview`        | Serves the built site.                                                         |
| `pnpm check`          | Generates the content, then checks types, formatting and the showcase.         |
| `pnpm check:showcase` | Checks the showcase files and images; `--online` also checks the repositories. |
| `pnpm scan:showcase`  | Lists repositories with the `cpui` topic that the showcase does not show yet.  |
| `pnpm sync`           | Generates the content only.                                                    |
| `pnpm format`         | Formats the source with Prettier.                                              |

## How it works

**Generated content.** `scripts/sync.mjs` generates the guides, the component pages and the icon pages from the CPUI repository, so the site always matches the code. Edit the guides and the documentation comments there, not here.

**Live examples.** Every example is CPUI itself running in a canvas. `public/live/` holds the module, CPUI's `tools/site-live` compiled to WebAssembly, and `src/data/widgets.json` the size of each example. After changing a widget, the catalog or the fonts, regenerate both in the CPUI repository and commit the result:

```sh
scripts/web.sh site                      # the module
cargo run -p cpui-snapshots -- site      # widgets.json
```

`sync.mjs` fails when `widgets.json` no longer matches the catalog. If the examples' text changes, run `scripts/site-fonts.sh` first.

**Translation.** Interface strings are in `src/content/i18n/`. The Chinese of the component pages is in `src/data/zh.json`, by the English text; `sync.mjs` reports missing and unused entries.

**Showcase.** One folder per project in `src/content/showcase/`, checked by the schema in `src/content.config.ts` and by `scripts/check-showcase.mjs`. Projects arrive by pull request or by an issue form; see [CONTRIBUTING](.github/CONTRIBUTING.md).

## Layout

| Path                            | Contents                                                               |
| ------------------------------- | ---------------------------------------------------------------------- |
| `astro.config.mjs`              | Site, Starlight, sidebar and code block configuration.                 |
| `scripts/`                      | Content sync (`sync/`), showcase checks, scan and submission (`lib/`). |
| `src/components/`               | Starlight overrides (`Head`, `Header`, `Hero`, `PageFrame`) and pages. |
| `src/lib/`, `src/route-data.ts` | Helpers for URLs, locales, sections and the live examples.             |
| `src/content/`                  | Landing and showcase pages, showcase projects, interface strings.      |
| `src/data/`                     | Generated data, `stages.json`, `zh.json` and the showcase categories.  |
| `public/live/`                  | The compiled live examples.                                            |
| `.github/`                      | CI, the issue forms, the submission and scan workflows, contributing.  |

## Deployment

A Cloudflare Worker serves `dist/` as static assets (`wrangler.jsonc`). Work happens on `dev`; `main` is what is published, and only `dev` may be merged into it ("Release source" check). Cloudflare builds every push to `main` with:

```sh
git clone --depth 1 --branch main https://github.com/DEEIX-AI/cpui.git ../cpui && pnpm build
```

and deploys with `npx wrangler deploy`; `NODE_VERSION` and `PNPM_VERSION` select the toolchain. A change in the CPUI repository alone does not start a build: retry the latest deployment to publish it.

## License

[Apache License 2.0](LICENSE); see also [NOTICE](NOTICE). The showcased projects and their images belong to their authors.
