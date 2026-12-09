# 为 cpui.io 做贡献

[English](CONTRIBUTING.md) | 简体中文

这里是 [cpui.io](https://cpui.io) 的源码。参与者请遵守[行为准则](https://github.com/DEEIX-AI/cpui/blob/main/.github/CODE_OF_CONDUCT.md)。框架本身及其指南的问题和需求，请到 [CPUI 仓库](https://github.com/DEEIX-AI/cpui/issues/new/choose)提：指南和组件页都是从那里生成的，这个仓库只负责展示。

## 把你的项目加入项目展示

任何使用 CPUI 的公开项目都欢迎，应用或库均可。按你的方便选一种：

- **给仓库加上 `cpui` 话题标签**（GitHub topic）。每周一次的扫描会把新的列在一个 issue 里，由维护者逐个查看。应用仍然需要截图，所以按下面的方式提交更快。
- **提一个 issue**，用"Add a project to the showcase"表单；或发邮件到 [support@deeix.ai](mailto:support@deeix.ai)：附上仓库链接、项目名、作者、一句话介绍，应用请再附一张截图。
- **提一个 PR**，在 `src/content/showcase/` 下加一个文件夹：

  ```text
  src/content/showcase/my-project/
  ├─ project.json
  ├─ cover.png        应用必须有
  ├─ cover-dark.png   可选：深色主题下的封面
  └─ icon.png         可选：方形 logo
  ```

  `project.json` 的写法见 [English 版](CONTRIBUTING.md)的示例。

| 字段                |                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | 项目名，最多 40 个字符。                                                                                                                                            |
| `repository`        | GitHub 上的 `owner/name`，必须公开且未归档。                                                                                                                        |
| `author`            | 要署名的个人或团队。                                                                                                                                                |
| `kind`              | `application`（应用）或 `library`（库）。                                                                                                                           |
| `description.en`    | 10 到 140 个字符：写它做什么，不写它有多好。                                                                                                                        |
| `description.zh`    | 可选。中文页面显示它，没有则显示英文。                                                                                                                              |
| `cover`             | 应用运行时的截图，宽度不小于 800 px、接近 16:9，最好 1600x900（PNG、JPEG 或 WebP，2 MB 以内）。网站会从上边按 16:9 裁切，重点内容请放在上面。库不需要，显示项目名。 |
| `coverDark`、`icon` | 可选。`icon` 为方形，64 px 以上。                                                                                                                                   |

截图要展示真实使用的样子，不含个人信息。文件夹名用小写字母加连字符。`pnpm check:showcase --online` 会检查以上所有内容，PR 也会自动运行它。

提交项目即表示你确认自己是作者，或已得到作者同意展示项目及其截图。项目归各自的作者所有，可以应要求修改或撤下。

排序：自家项目在前，然后应用在库之前，再按名称。

## 其他改动

- **中文：**组件页的中文在 `src/data/zh.json`，站点自己的文字在 `src/content/i18n/`。`pnpm sync` 会列出缺翻译的句子。
- **网站本身：**页面、样式和组件。较大的改动请先开 issue。

## 本地开发

需要 Node.js 和 pnpm，并把 [CPUI 仓库](https://github.com/DEEIX-AI/cpui)放在本仓库旁边，目录名为 `../cpui`。

```sh
pnpm install
pnpm dev            # 生成内容并在 4321 端口提供服务
pnpm check          # 类型、格式和项目展示
pnpm build
```

哪些部分是生成的、怎么重新生成，见 [`README.md`](../README.md)。

PR 提交到 `main`，标题用 `type: subject` 的格式，如 `feat: show the projects of one author together`，历史保持整洁。
