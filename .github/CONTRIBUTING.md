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
  	"kind": "application",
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
| `kind`              | `application` or `library`.                                                                                                                                                                                                             |
| `description.en`    | 10 to 140 characters: what it does, not how good it is.                                                                                                                                                                                 |
| `description.zh`    | Optional. Shown on the Chinese pages instead of the English.                                                                                                                                                                            |
| `cover`             | A screenshot of the running application, at least 800 px wide and near 16:9, best 1600x900 (PNG, JPEG or WebP, under 2 MB). The site cuts it to 16:9 from the top, so keep what matters there. A library needs none and shows its name. |
| `coverDark`, `icon` | Optional. `icon` is square, 64 px or more.                                                                                                                                                                                              |

Use a screenshot that shows real use, with no personal data in it. The folder is named in lower case with hyphens. `pnpm check:showcase --online` checks all of this, and a pull request runs it too.

By sending a project you confirm that you are its author, or have the author's permission to show it and its screenshot. The projects are made and owned by their authors; one can be changed or taken down on request.

Ours come first, then applications before libraries, then by name.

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

Pull requests go into `main`, with a `type: subject` title such as `feat: show the projects of one author together`, and a squashed history.
