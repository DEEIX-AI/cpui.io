// @ts-check
import { defineConfig } from 'astro/config';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import starlight from '@astrojs/starlight';

// Written by scripts/sync.mjs, which runs before `dev`, `build` and `check`: without them the
// sidebar would be empty, so a missing file stops here.
/** @type {{ slug: string, title: string, group: string }[]} */
const components = JSON.parse(readFileSync(new URL('./src/data/components.json', import.meta.url), 'utf8'));
/** @type {{ slug: string, title: string, zh: string }[]} */
const iconCategories = JSON.parse(readFileSync(new URL('./src/data/icon-categories.json', import.meta.url), 'utf8'));
/** @type {{ titles: Record<string, string> }} */
const zh = JSON.parse(readFileSync(new URL('./src/data/zh.json', import.meta.url), 'utf8'));

const repository = 'https://github.com/DEEIX-AI/cpui';

// Names the live module's URLs after a hash of its contents, so that browsers can cache them indefinitely
// (`public/_headers`).
const live = createHash('sha256');
for (const file of ['cpui_site.js', 'cpui_site_bg.wasm']) {
	live.update(readFileSync(new URL(`./public/live/${file}`, import.meta.url)));
}

/** @param {string} en @param {string} zh @param {string} slug */
const page = (en, zh, slug) => ({ label: en, translations: { 'zh-CN': zh }, slug });

export default defineConfig({
	site: 'https://cpui.io',
	vite: { define: { __LIVE_VERSION__: JSON.stringify(live.digest('hex').slice(0, 12)) } },
	// Redirects from the pages of renamed components.
	redirects: {
		'/components/custom': '/components/custom-area/',
		'/zh-cn/components/custom': '/zh-cn/components/custom-area/',
	},
	integrations: [
		starlight({
			title: 'CPUI',
			description: 'An immediate-mode UI framework for Rust, rendered on the CPU.',
			defaultLocale: 'root',
			locales: {
				root: { label: 'English', lang: 'en' },
				'zh-cn': { label: '简体中文', lang: 'zh-CN' },
			},
			social: [{ icon: 'github', label: 'GitHub', href: repository }],
			components: {
				Head: './src/components/Head.astro',
				Header: './src/components/Header.astro',
				Hero: './src/components/Hero.astro',
				PageFrame: './src/components/PageFrame.astro',
			},
			routeMiddleware: './src/route-data.ts',
			customCss: [
				'@fontsource-variable/ibm-plex-sans/wght.css',
				'@fontsource/ibm-plex-mono/400.css',
				'@fontsource/ibm-plex-mono/500.css',
				'./src/styles/custom.css',
			],
			expressiveCode: {
				// Styles travel with each page, so a cached page never asks for a stylesheet that a
				// later change of these settings has renamed.
				emitExternalStylesheet: false,
				// Plain blocks: no title bar or terminal window around the code.
				defaultProps: { frame: 'none' },
				themes: ['github-dark-default', 'github-light-default'],
				styleOverrides: {
					borderRadius: '0.5rem',
					borderColor: 'transparent',
					borderWidth: '0px',
					codeFontFamily: 'var(--sl-font-mono)',
					codeFontSize: '0.8125rem',
					codePaddingInline: '1.125rem',
					codeLineHeight: '1.7',
					codeBackground: 'var(--subtle)',
					frames: {
						shadowColor: 'transparent',
						editorBackground: 'var(--subtle)',
						frameBoxShadowCssValue: 'none',
						inlineButtonForeground: 'var(--muted)',
						inlineButtonBackground: 'var(--muted)',
						inlineButtonBackgroundIdleOpacity: '0',
						inlineButtonBackgroundHoverOrFocusOpacity: '0.15',
						inlineButtonBackgroundActiveOpacity: '0.25',
						inlineButtonBorder: 'transparent',
						inlineButtonBorderOpacity: '0',
					},
				},
			},
			sidebar: [
				{
					label: 'Guides',
					translations: { 'zh-CN': '指南' },
					items: [
						page('Getting started', '入门指南', 'guides/guide'),
						page('Layout', '布局', 'guides/layout'),
						page('Theming', '主题', 'guides/theming'),
						page('Internationalization', '国际化', 'guides/i18n'),
						page('Custom widgets', '自定义组件', 'guides/widgets'),
						page('Accessibility', '无障碍', 'guides/accessibility'),
						page('Testing', '测试', 'guides/testing'),
						page('Desktop integration', '桌面集成', 'guides/desktop'),
						page('Notifications', '系统通知', 'guides/notifications'),
						page('Packaging and distribution', '打包与分发', 'guides/distribution'),
					],
				},
				{
					label: 'Project',
					translations: { 'zh-CN': '项目' },
					items: [
						page('Design', '设计', 'guides/design'),
						page('Performance', '性能', 'guides/performance'),
						page('Roadmap', '路线图', 'guides/roadmap'),
						page('Versioning', '版本策略', 'guides/versioning'),
					],
				},
				{
					label: 'Icons',
					translations: { 'zh-CN': '图标' },
					items: [
						page('Overview', '总览', 'icons'),
						...iconCategories.map((c) => page(c.title, c.zh, `icons/${c.slug}`)),
					],
				},
				{
					label: 'Components',
					translations: { 'zh-CN': '组件' },
					items: [
						page('Overview', '总览', 'components'),
						page('Window', '窗口', 'components/window'),
						...components
							.toSorted((a, b) => a.title.localeCompare(b.title))
							.map((c) => ({
								label: c.title,
								translations: zh.titles[c.slug] ? { 'zh-CN': zh.titles[c.slug] } : undefined,
								slug: `components/${c.slug}`,
							})),
					],
				},
			],
		}),
	],
});
