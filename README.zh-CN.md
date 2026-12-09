# cpui.io

[English](README.md) | 简体中文

[cpui.io](https://cpui.io) 的源码，即 [CPUI](https://github.com/DEEIX-AI/cpui) 的官网：指南、带在线示例的组件页，以及使用 CPUI 构建的项目展示。基于 [Astro](https://astro.build) 和 [Starlight](https://starlight.astro.build)，提供中英文两个版本。

## 快速开始

需要 Node.js、pnpm，并把 CPUI 仓库放在本仓库旁边，目录名为 `../cpui`（或用 `CPUI_DIR` 指定路径）。

```sh
pnpm install
pnpm dev   # http://localhost:4321
```

| 命令                  | 作用                                                |
| --------------------- | --------------------------------------------------- |
| `pnpm dev`            | 生成内容并启动开发服务器。                          |
| `pnpm build`          | 生成内容并构建到 `dist/`。                          |
| `pnpm preview`        | 预览构建结果。                                      |
| `pnpm check`          | 生成内容，然后检查类型、格式和项目展示。            |
| `pnpm check:showcase` | 检查项目展示的文件和图片；`--online` 同时检查仓库。 |
| `pnpm scan:showcase`  | 列出带 `cpui` 话题、尚未收录的仓库。                |
| `pnpm sync`           | 仅生成内容。                                        |
| `pnpm format`         | 用 Prettier 格式化源码。                            |

## 工作方式

**生成的内容。** `scripts/sync.mjs` 从 CPUI 仓库生成指南、组件页和图标页，保证网站与代码一致。指南和文档注释请到 CPUI 仓库修改，不要改这里。

**在线示例。** 每个示例都是 CPUI 本身在 canvas 中运行。`public/live/` 是模块（CPUI 的 `tools/site-live` 编译为 WebAssembly），`src/data/widgets.json` 记录每个示例的尺寸。修改组件、目录示例或字体后，在 CPUI 仓库重新生成两者并提交：

```sh
scripts/web.sh site                      # 模块
cargo run -p cpui-snapshots -- site      # widgets.json
```

`widgets.json` 与目录示例不一致时，`sync.mjs` 会报错。示例中的文字有变化时，先运行 `scripts/site-fonts.sh`。

**翻译。** 界面文字在 `src/content/i18n/`。组件页的中文在 `src/data/zh.json`，以英文原文为键；`sync.mjs` 会报告缺少和多余的条目。

**项目展示。** `src/content/showcase/` 里一个项目一个文件夹，由 `src/content.config.ts` 中的数据定义和 `scripts/check-showcase.mjs` 检查。项目通过 PR 或 issue 表单提交，见[贡献指南](.github/CONTRIBUTING.zh-CN.md)。

## 目录

| 路径                            | 内容                                                                     |
| ------------------------------- | ------------------------------------------------------------------------ |
| `astro.config.mjs`              | 站点、Starlight、侧边栏和代码块配置。                                    |
| `scripts/`                      | 内容生成（`sync/`），项目展示的检查、扫描和提交（`lib/`）。              |
| `src/components/`               | 对 Starlight 的覆盖（`Head`、`Header`、`Hero`、`PageFrame`）和页面组件。 |
| `src/lib/`、`src/route-data.ts` | URL、语言、分区和在线示例的辅助代码。                                    |
| `src/content/`                  | 首页和展示页、展示的项目、界面文字。                                     |
| `src/data/`                     | 生成的数据、`stages.json`、`zh.json` 和项目分类。                        |
| `public/live/`                  | 编译好的在线示例。                                                       |
| `.github/`                      | CI、issue 表单、收录与扫描的工作流、贡献指南。                           |

## 部署

网站是一个 Cloudflare Worker，以静态资源方式提供 `dist/`（`wrangler.jsonc`）。日常工作在 `dev`，`main` 是已发布的版本，只接受从 `dev` 合并（「Release source」检查）。Cloudflare 对每次推送到 `main` 执行：

```sh
git clone --depth 1 --branch main https://github.com/DEEIX-AI/cpui.git ../cpui && pnpm build
```

并用 `npx wrangler deploy` 部署，工具链版本由 `NODE_VERSION` 和 `PNPM_VERSION` 指定。只有 CPUI 仓库变化不会触发构建：需要发布时，重试最近一次部署。

## 许可证

[Apache License 2.0](LICENSE)，另见 [NOTICE](NOTICE)。展示的项目及其图片归各自的作者所有。
