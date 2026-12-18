# Contributing to cpui.io

English | [简体中文](CONTRIBUTING.zh-CN.md)

This is the source of [cpui.io](https://cpui.io). Everyone taking part is expected to follow the [code of conduct](https://github.com/DEEIX-AI/cpui/blob/main/.github/CODE_OF_CONDUCT.md). Bugs and requests for the framework itself, and for its guides, go to the [CPUI repository](https://github.com/DEEIX-AI/cpui/issues/new/choose): the guides and the component pages are generated from it, and this repository only shows them.

## Add a project to the showcase

Projects are added from issues only. [Open an issue](https://github.com/DEEIX-AI/cpui.io/issues/new?template=showcase.yml) with the form "Add a project to the showcase"; a maintainer reviews it, and an accepted project is added by an automated pull request. A pull request that adds a project directly is closed.

A project qualifies when it uses CPUI and its repository is public and not archived. The form asks for:

| Field          | What to write                                                                                                                                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository     | The GitHub address, as `https://github.com/owner/name`.                                                                                                                                                                                |
| Name, Author   | How the project is called, and the person or team to credit.                                                                                                                                                                           |
| Type, Category | Application or library, and one [category](#categories).                                                                                                                                                                               |
| One sentence   | In English, up to 140 characters, ending with a full stop, in the form "A ... that/for ...": what it is and does, without praise such as "fast" or "beautiful". Optionally the same in Chinese, up to 80 characters, ending with "。". |
| Cover          | For an application, a screenshot of it running, near 16:9, at least 800 px wide, best 1600x900, with no personal data. A library needs none.                                                                                           |

By submitting you confirm that you are the author, or have the author's permission to show the project and its screenshot. The projects are made and owned by their authors; one can be changed or taken down on request, by an issue.

### Categories

The categories are the usual ones of application stores, so that the list is already familiar. The table is `src/data/showcase-categories.json`, with each name in English and Chinese.

- Choose the category that says what the application is for, not what it is made of. A Markdown editor is Productivity; a code editor is Developer Tools.
- Give one category: the one that fits best. Libraries take one too.
- A category is added in a pull request, with its Chinese name and the project that needs it.
- Games, Photo & Video and Entertainment are left out on purpose: CPUI renders on the CPU, and the video and 3D content they need is not supported yet (see the roadmap). They come back when it is.

## Other changes

- **Chinese.** The Chinese of the component pages is in `src/data/zh.json`, and the site's own words in `src/content/i18n/`. `pnpm sync` reports the sentences that lack a translation, and the entries that match nothing any more.
- **The site itself:** its pages, styles and components. For a larger change, open an issue first.

## Working on the site

You need Node.js and pnpm, and the [CPUI repository](https://github.com/DEEIX-AI/cpui) checked out beside this one as `../cpui`.

```sh
pnpm install
pnpm dev            # generates the content and serves it on port 4321
pnpm check          # types, formatting and the showcase
pnpm build
```

[`README.md`](../README.md) says which parts are generated and how to regenerate them.

Pull requests go into `dev`, with a `type: subject` title such as `feat: show the projects of one author together`, and a squashed history.

## Branches and releases

`dev` is where the work happens. `main` is what [cpui.io](https://cpui.io) shows: Cloudflare builds and deploys every push to it, so a change is published by merging `dev` into `main`, in a pull request from `dev` that the check "Release source" accepts and nothing else. Pushes to `dev` build a preview where Cloudflare's builds of other branches are on.

## For maintainers

**Accepting a project.** Read the issue; if the project belongs, add the label `accepted`. The workflow `showcase-submit.yml` writes the project's folder from the form, runs the checks, and opens a pull request into `dev` that closes the issue. If the form lacks something, the workflow says what in a comment; fix the issue, then remove and add the label again. Merging the pull request is a maintainer's step, as is the release into `main`.

**Project files.** Each project is a folder of `src/content/showcase/` with `project.json` and its images, checked by `pnpm check:showcase --online`. The page is one grid while there are up to 12 projects, with the official ones first and each card naming its category; with more, it gives the official ones a section and every other project one under its category.

| Field                           | Meaning                                                                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`, `author`                | Up to 40 characters each.                                                                                                                      |
| `repository`, `license`         | `owner/name` on GitHub, and the SPDX license identifier GitHub shows for it, left out when GitHub shows none; both are checked against GitHub. |
| `kind`, `category`              | `application` or `library`, and a key of `showcase-categories.json`.                                                                           |
| `description.en`, `.zh`         | One sentence of 10 to 140 characters (`.zh`: up to 80), ending with "." or "。"; `.zh` is optional and shown on the Chinese pages.             |
| `cover`, `coverDark`, `coverZh` | A screenshot, under 2 MB; `coverDark` is the cover for the dark theme and `coverZh` the cover on the Chinese pages. A library needs none.      |
| `icon`                          | A square logo, 64 px or more.                                                                                                                  |
| `official`, `order`             | `official` marks what DEEIX AI makes; `order` is a whole number that moves a project forward, the lowest first.                                |
