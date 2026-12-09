# 为 cpui.io 做贡献

[English](CONTRIBUTING.md) | 简体中文

这里是 [cpui.io](https://cpui.io) 的源码。参与者请遵守[行为准则](https://github.com/DEEIX-AI/cpui/blob/main/.github/CODE_OF_CONDUCT.md)。框架本身及其指南的问题和需求，请到 [CPUI 仓库](https://github.com/DEEIX-AI/cpui/issues/new/choose)提：指南和组件页都是从那里生成的，这个仓库只负责展示。

## 把你的项目加入项目展示

任何使用 CPUI 的公开项目都欢迎，应用或库均可。按你的方便选一种：

- **给仓库加上 `cpui` 话题标签**（GitHub topic）。每周一次的扫描会把新的列在一个 issue 里，由维护者逐个查看。应用仍然需要截图，所以按下面的方式提交更快。
- **提一个 issue**，用"Add a project to the showcase"表单；或发邮件到 [support@deeix.com](mailto:support@deeix.com)：附上仓库链接、项目名、作者、一句话介绍，应用请再附一张截图。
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
| `license`           | GitHub 上该仓库显示的 SPDX 协议标识，如 `MIT`、`GPL-3.0`，会与 GitHub 核对。                                                                                        |
| `kind`              | `application`（应用）或 `library`（库）。                                                                                                                           |
| `official`          | DEEIX AI 自己做的项目填 `true`，它们在页面最上方有单独的「官方」分区；其他项目不用写。                                                                              |
| `order`             | 可选的整数：项目在所在网格里的位置，数字小的在前；没有填的随后按名称排。                                                                                            |
| `category`          | `src/data/showcase-categories.json` 里的一个键，如 `utilities`，见[分类](#分类)。                                                                                   |
| `description.en`    | 10 到 140 个字符的一句话，以句号结尾：写它是什么、做什么，写法为 "A ... that/for ..."，不写「快速」「漂亮」这类夸赞。                                               |
| `description.zh`    | 可选，同样以句号（。）结尾。中文页面显示它，没有则显示英文。                                                                                                        |
| `cover`             | 应用运行时的截图，宽度不小于 800 px、接近 16:9，最好 1600x900（PNG、JPEG 或 WebP，2 MB 以内）。网站会从上边按 16:9 裁切，重点内容请放在上面。库不需要，显示项目名。 |
| `coverDark`、`icon` | 可选。`icon` 为方形，64 px 以上。                                                                                                                                   |

截图要展示真实使用的样子，不含个人信息。文件夹名用小写字母加连字符。`pnpm check:showcase --online` 会检查以上所有内容，PR 也会自动运行它。

提交项目即表示你确认自己是作者，或已得到作者同意展示项目及其截图。项目归各自的作者所有，可以应要求修改或撤下。

项目不超过 12 个时，页面是一个网格，官方项目在前，每张卡片标出分类；超过后，页面给官方项目一个分区，其他项目按分类各一个分区。网格里先按 `order`，再是应用在库之前，最后按名称。卡片显示项目名、封面、描述、作者和协议。

### 分类

分类沿用应用商店通行的分类和名称，不另起一套，用户无需重新学习。分类表是 `src/data/showcase-categories.json`，每项有英文和中文名。

- 按应用**是做什么用的**选，不按它是用什么写的。Markdown 编辑器属于「效率」，代码编辑器属于「开发者工具」。
- 只选一个最合适的分类。
- 新增分类要提 PR，附中文名和需要它的项目。英文和中文名称都采用应用商店的通行叫法。
- 游戏、摄影与录像、娱乐是有意不收的：CPUI 纯 CPU 渲染，它们需要的视频和 3D 内容暂不支持（见路线图），支持后再加回来。
- 库用 `kind` 标记，同样要选分类。

## 其他改动

- **中文：**组件页的中文在 `src/data/zh.json`，站点自己的文字在 `src/content/i18n/`。`pnpm sync` 会列出缺翻译的句子，以及已经对不上任何内容的条目。
- **网站本身：**页面、样式和组件。较大的改动请先开 issue。

## 本地开发

需要 Node.js 和 pnpm，并把 [CPUI 仓库](https://github.com/DEEIX-AI/cpui)放在本仓库旁边，目录名为 `../cpui`。

```sh
pnpm install
pnpm dev            # 生成内容并在 4321 端口提供服务
pnpm check          # 类型、格式和项目展示
pnpm build
```

哪些部分是生成的、怎么重新生成，见 [`README.zh-CN.md`](../README.zh-CN.md)。

PR 提交到 `dev`，标题用 `type: subject` 的格式，如 `feat: show the projects of one author together`，历史保持整洁。

## 分支和发布

日常工作在 `dev`。`main` 就是 [cpui.io](https://cpui.io) 展示的内容：Cloudflare 会构建并部署每一次推送到 `main` 的提交，所以要发布一项改动，就是把 `dev` 合并进 `main`，只接受从 `dev` 发起、并通过「Release source」检查的 PR。Cloudflare 开启了其他分支构建时，推送到 `dev` 会生成预览。

## 从 issue 收录项目

给维护者看的。读完用表单提交的 issue，项目合适就加上标签 `accepted`。工作流 `showcase-submit.yml` 会按表单写出项目文件夹、运行检查，并向 `dev` 开一个会关闭该 issue 的 PR；表单缺了什么，它会在评论里说明，把标签去掉再加一次即可重试。合并 PR 和发布到 `main` 都由维护者来做。
