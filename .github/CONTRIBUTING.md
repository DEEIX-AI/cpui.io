# Contributing to cpui.io

English | [简体中文](CONTRIBUTING.zh-CN.md)

This is the source of [cpui.io](https://cpui.io). Everyone taking part is expected to follow the [code of conduct](https://github.com/DEEIX-AI/cpui/blob/main/.github/CODE_OF_CONDUCT.md). Bugs and requests for the framework itself, and for its guides, go to the [CPUI repository](https://github.com/DEEIX-AI/cpui/issues/new/choose): the guides and the component pages are generated from it, and this repository only shows them.

## Add your project to the showcase

Any public project that uses CPUI is welcome, an application or a library. Choose what suits you:

- **Add the `cpui` topic** to its GitHub repository. Once a week a scan lists the new ones in an issue for the maintainers, who look at each. An application still needs a screenshot, so adding it here as below is faster.
- **Open an issue** with the form "Add a project to the showcase", or write to [support@deeix.ai](mailto:support@deeix.ai): the repository, the name, the author, one sentence and, for an application, a screenshot.
- **Open a pull request** that adds a folder to `src/content/showcase/`:

  ```text
  src/content/showcase/my-project/
  ├─ project.json
  ├─ cover.png        an application needs one
  ├─ cover-dark.png   optional: the cover for the dark theme
  └─ icon.png         optional: a square logo
  ```

  ```json
  {
  	"name": "My Project",
  	"repository": "owner/my-project",
  	"author": "owner",
  	"license": "MIT",
  	"kind": "application",
  	"categories": ["utilities"],
  	"description": {
  		"en": "What it does, in one sentence.",
  		"zh": "一句话说明它做什么。"
  	},
  	"cover": "./cover.png"
  }
  ```

| Field               |                                                                                                                                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | How the project is called, up to 40 characters.                                                                                                                                                                                         |
| `repository`        | `owner/name` on GitHub. It must be public and not archived.                                                                                                                                                                             |
| `author`            | The person or team to credit.                                                                                                                                                                                                           |
| `license`           | The SPDX identifier GitHub shows for the repository, such as `MIT` or `GPL-3.0`. It is checked against GitHub.                                                                                                                          |
| `kind`              | `application` or `library`.                                                                                                                                                                                                             |
| `official`          | `true` for the projects DEEIX AI makes, which have a section of their own at the top. Leave it out otherwise.                                                                                                                           |
| `order`             | Optional whole number: where the project stands among the others of its grid, the lowest first. Those without one follow by name.                                                                                                       |
| `categories`        | One or two keys of `src/data/showcase-categories.json`; the first is the main one and the one a card shows. See [Categories](#categories).                                                                                              |
| `description.en`    | One sentence of 10 to 140 characters, ending with a full stop. Say what it is and what it does, in the form "A ... that/for ...", and leave out praise such as "fast" or "beautiful".                                                   |
| `description.zh`    | Optional, ending with "。". Shown on the Chinese pages instead of the English.                                                                                                                                                          |
| `cover`             | A screenshot of the running application, at least 800 px wide and near 16:9, best 1600x900 (PNG, JPEG or WebP, under 2 MB). The site cuts it to 16:9 from the top, so keep what matters there. A library needs none and shows its name. |
| `coverDark`, `icon` | Optional. `icon` is square, 64 px or more.                                                                                                                                                                                              |

Use a screenshot that shows real use, with no personal data in it. The folder is named in lower case with hyphens. `pnpm check:showcase --online` checks all of this, and a pull request runs it too.

By sending a project you confirm that you are its author, or have the author's permission to show it and its screenshot. The projects are made and owned by their authors; one can be changed or taken down on request.

The page is one grid while there are up to 12 projects, the official ones first, each card naming its category. With more, it gives the official ones a section and every other project one under its main category. In a grid, projects with an `order` come first by it, then applications before libraries, then by name. A card shows the name, cover, description, author and license.

### Categories

The categories are those of the App Store, under the same names, so that nobody has to learn a new list. The table is `src/data/showcase-categories.json`, with each name in English and Chinese.

- Choose the category that says what the application is for, not what it is made of. A Markdown editor is Productivity; a code editor is Developer Tools.
- Give one main category, and a second only when the project is really both. Name a category once.
- A category is added in a pull request, with its Chinese name and the project that needs it. The names are the App Store's; the Chinese ones are those of Apple's Chinese page.
- Games, Photo & Video and Entertainment are left out on purpose: CPUI renders on the CPU, and the video and 3D content they need is not supported yet (see the roadmap). They come back when it is.
- Libraries are marked by `kind`, and also take a category.

## Other changes

- **Chinese.** The Chinese of the component pages is in `src/data/zh.json`, and the site's own words in `src/content/i18n/`. `pnpm sync` reports the sentences that lack a translation.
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

## Accepting a project from an issue

For maintainers. Read the issue made with the form; if the project belongs, add the label `accepted`. The workflow `showcase-submit.yml` writes the project's folder from the form, runs the checks, and opens a pull request into `dev` that closes the issue; if the form lacks something, it says what in a comment, and removing and adding the label again retries it. Merging the pull request is a maintainer's step, as is the release into `main`.
