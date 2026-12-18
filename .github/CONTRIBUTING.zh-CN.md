# 为 cpui.io 做贡献

[English](CONTRIBUTING.md) | 简体中文

这里是 [cpui.io](https://cpui.io) 的源码。参与者请遵守[行为准则](https://github.com/DEEIX-AI/cpui/blob/main/.github/CODE_OF_CONDUCT.md)。框架本身及其指南的问题和需求，请到 [CPUI 仓库](https://github.com/DEEIX-AI/cpui/issues/new/choose)提：指南和组件页都是从那里生成的，这个仓库只负责展示。

## 提交项目到项目展示

项目只通过 issue 收录。用表单「Add a project to the showcase」[提交 issue](https://github.com/DEEIX-AI/cpui.io/issues/new?template=showcase.yml)，维护者审核后，通过的项目由自动生成的 PR 加入。直接提交新增项目的 PR 会被关闭。

项目需要满足：使用 CPUI，仓库公开且未归档。表单需要填写：

| 字段         | 怎么写                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 仓库         | GitHub 地址，如 `https://github.com/owner/name`。                                                                                                      |
| 项目名、作者 | 项目的名称，以及要署名的个人或团队。                                                                                                                   |
| 类型、分类   | 应用或库，以及一个[分类](#分类)。                                                                                                                      |
| 一句话介绍   | 英文，最多 140 个字符，以句号结尾，写成 "A ... that/for ..."：它是什么、做什么，不写「快速」「漂亮」这类夸赞。可另附中文，最多 80 个字，以「。」结尾。 |
| 封面         | 应用需要一张运行时的截图，接近 16:9，宽度不小于 800 px，最好 1600x900，不含个人信息；库不需要。                                                        |

提交即表示你确认自己是作者，或已得到作者同意展示项目及其截图。项目归各自的作者所有，可以通过 issue 要求修改或撤下。

### 分类

分类沿用应用商店通行的分类和名称，不另起一套，用户无需重新学习。分类表是 `src/data/showcase-categories.json`，每项有英文和中文名。

- 按应用**是做什么用的**选，不按它是用什么写的。Markdown 编辑器属于「效率」，代码编辑器属于「开发者工具」。
- 只选一个最合适的分类，库也一样。
- 新增分类要提 PR，附中文名和需要它的项目。
- 游戏、摄影与录像、娱乐是有意不收的：CPUI 纯 CPU 渲染，它们需要的视频和 3D 内容暂不支持（见路线图），支持后再加回来。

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

## 给维护者

**收录项目。**读完 issue，项目合适就加上标签 `accepted`。工作流 `showcase-submit.yml` 会按表单写出项目文件夹、运行检查，并向 `dev` 开一个会关闭该 issue 的 PR。表单缺了什么，它会在评论里说明；修改 issue 后，把标签去掉再加一次即可重试。合并 PR 和发布到 `main` 都由维护者来做。

**项目文件。**每个项目是 `src/content/showcase/` 下的一个文件夹，含 `project.json` 和图片，由 `pnpm check:showcase --online` 检查。项目不超过 12 个时，页面是一个网格，官方项目在前，每张卡片标出分类；超过后，页面给官方项目一个分区，其他项目按分类各一个分区。

| 字段                            | 含义                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `name`、`author`                | 各最多 40 个字符。                                                                                           |
| `repository`、`license`         | GitHub 上的 `owner/name` 和 GitHub 显示的 SPDX 许可证标识（GitHub 没有显示就不写），两者都会与 GitHub 核对。 |
| `kind`、`category`              | `application` 或 `library`，以及 `showcase-categories.json` 里的一个键。                                     |
| `description.en`、`.zh`         | 10 到 140 个字符的一句话（`.zh` 最多 80），以 "." 或「。」结尾；`.zh` 可选，中文页显示。                     |
| `cover`、`coverDark`、`coverZh` | 截图，2 MB 以内；`coverDark` 是深色主题下的封面，`coverZh` 是中文页的封面。库都不需要。                      |
| `icon`                          | 方形 logo，64 px 以上。                                                                                      |
| `official`、`order`             | `official` 标记 DEEIX AI 自己做的项目；`order` 是整数，数字小的靠前。                                        |
