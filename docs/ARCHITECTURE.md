# 架构

> 面向开发者和 coding agent。约束与工作流先读 [`../AGENTS.md`](../AGENTS.md)。

## 1. 概览

- **框架**：Astro 7，静态输出（`output: static` 默认）。
- **内容**：Astro Content Collections + `glob` loader，Markdown 原生渲染。
- **样式**：单文件手写 CSS（`src/styles/global.css`），无 UI 框架、无 CSS-in-JS。
- **交互**：原生 `<script>` + View Transitions；没有 React/Vue/Svelte 运行时。
- **搜索**：构建后 Pagefind 索引 `dist/`。
- **评论**：Twikoo，文章页与月便签页下方异步加载；月便签按月份页面路径独立线程。
- **部署**：GitHub Pages / Cloudflare Pages；无服务端运行时。

## 2. 构建与数据流

```text
content/blog/**/index.md
content/notes/**/index.md
        │
        ├─ content.config.ts（Zod schema）
        │
        ├─ getCollection() + sortPosts()/sortNotes()
        │
        ├─ getStaticPaths() 生成路由
        │
        ├─ render() 渲染 Markdown（Shiki 双主题 + bilibili-embed 视频嵌入）
        │
        └─ astro build → dist/
                              │
                              └─ pagefind --site dist → dist/pagefind/
```

关键点：

1. 内容在**构建期**读取；草稿过滤也在构建期完成。
2. 页面是纯静态 HTML；评论和搜索是客户端增强。
3. `npm run dev` 不会生成 Pagefind 索引，所以搜索框在开发模式不可用。
4. 新内容不需要注册路由：`getStaticPaths()` 从集合生成。
5. 正文中的 `[[bilibili:...]]` 由 `src/plugins/bilibili-embed.mjs` 在构建期转为 16:9 播放壳（封面 + 开关 + 点击播放），文章与月便签共用同一 Markdown 管线。

## 3. 路由表

| URL | 文件 | 说明 |
|---|---|---|
| `/` | `src/pages/index.astro` | 昼夜湖景刊头、当前月便签入口、最新 10 篇文章 |
| `/posts/<slug>/` | `src/pages/posts/[...slug].astro` | 文章详情；上一篇/下一篇 |
| `/notes/` | `src/pages/notes/index.astro` | 月便签总览（按月份倒序） |
| `/notes/<YYYY-MM>/` | `src/pages/notes/[month].astro` | 单月便签块状排版（仅为有便签的月份生成） |
| `/notes.json` | `src/pages/notes.json.ts` | 给首页“本月便签”客户端同步用的月份摘要，不是页面 |
| `/tags/` | `src/pages/tags/index.astro` | 标签索引，文章 + 便签计数 |
| `/tags/<tag>/` | `src/pages/tags/[tag].astro` | 标签详情，文章与便签分组展示 |
| `/archive/` | `src/pages/archive.astro` | 文章按年份归档（不含便签） |
| `/about/` | `src/pages/about.astro` | 关于页 |
| `/404.html` | `src/pages/404.astro` | 终端风 404 |
| `/rss.xml` | `src/pages/rss.xml.js` | 文章 RSS（不含便签） |
| `/robots.txt` | `src/pages/robots.txt.ts` | 动态 robots，sitemap 跟随 `SITE` |
| `/posts.json` | `src/pages/posts.json.ts` | 给迷你终端用的文章索引，不是页面 |
| `/sitemap-index.xml` | `@astrojs/sitemap` | 构建期生成 |

## 4. 内容集合

定义在 `src/content.config.ts`。

### blog

- 路径：`content/blog/<slug>/index.md`
- URL：`/posts/<slug>/`
- `title: string` 必填
- `date: Date` 必填（`z.coerce.date()`）
- `description?: string`
- `updated?: Date`；距访客本地日期 > 7 天时文章头部显示过时提示
- `tags: string[]`，默认 `[]`
- `draft: boolean`，默认 `false`

### notes

- 路径：`content/notes/<slug>/index.md`
- 月份：由 `date` 计算，不依赖文件夹名
- `date: Date` 必填（schema 接受日期字符串或完整时间，转换后派生 `hasTime: boolean`）
- `title?: string`
- `tags: string[]`，默认 `['日常']`
- `draft: boolean`，默认 `false`
- `size: 'half' | 'full'`，默认 `half`
- `order: number`，默认 `0`，同一天内排序微调

### 过滤与排序

- `sortPosts()`：过滤 `draft`，按日期倒序。
- `sortNotes()`：过滤 `draft`，按日期时间倒序；同一时间戳按 `order` 升序，再按 id。
- `groupNotesByMonth()`：按 `Asia/Shanghai` 的 `YYYY-MM` 聚合，月份倒序；每月内复用 `sortNotes` 顺序。
- 静态月份页只由 `groupNotesByMonth()` 生成；当月没有便签时不生成空月份页，首页由客户端显示 0 条空卡。

## 5. 布局

### BaseLayout (`src/layouts/BaseLayout.astro`)

- `<head>`：meta、favicon、RSS、标题、首帧主题脚本、`<ClientRouter />`。
- 顶栏：logo、居中导航（首页/归档/便签/标签/关于）、搜索按钮、主题切换。
- 首页通过 `slot name="banner"` 显示全宽刊头。双栏左侧为 sticky 作者栏（`Profile` + `slot name="sidebar"`），右侧为 `<slot />`。首页主栏先展示本月便签（`NotesCurrentSync` 读取 `notes.json` 按访客本地时间更新），再列出最新文章。
- 全局挂载：`SearchModal`、`Lightbox`、`TerminalShell`、`Particles`、toast、`CodeCopy`、`BiliEmbed`。
- 页脚：版权、CC BY-SA 4.0、RSS、源码、萌 ICP 备。
- 全局脚本：主题切换、滚动渐入、粉色风暴事件。

### PostLayout (`src/layouts/PostLayout.astro`)

- 文章头：归档链接、标题、日期/更新日期、阅读时长、标签。
- 过时提示：`updated ?? date` 距访客本地日期 > 7 天；构建值作无 JS 回退，客户端在 `astro:page-load` 时重算天数并切换显隐。
- 正文：`<slot />`，外层 `.prose`。
- 侧栏：`SidebarToc` 通过 `Fragment slot="sidebar"` 注入。
- 文末：上一篇/下一篇、`Comments`、返回首页。

### 月便签页 (`src/pages/notes/[month].astro`)

- `getStaticPaths()` 使用 `groupNotesByMonth()`，只为有便签的月份生成页面。
- 页尾渲染 `Comments`；评论线程按 `/notes/<YYYY-MM>/` 路径区分。
- 每条便签先 `render()`，再放进 `.note-grid`。
- 卡片使用 `.note-card`；`size: full` 加 `.note-card--full`。
- 有相邻月份时显示导航。

## 6. 组件

| 组件 | 职责 | 客户端行为 / 注意 |
|---|---|---|
| `PostItem.astro` | 首页和标签详情的文章列表项 | 标题链接到文章，标签链接到标签详情 |
| `MonthItem.astro` | 便签总览的月份条目 | 输出 `data-month-key`；「本月」徽标由 `NotesCurrentSync` 按访客本地时间显示 |
| `NotesCurrentSync.astro` | 首页/便签总览的当前月同步 | `astro:page-load` 时按浏览器本地月份读取 `notes.json` 并更新卡片/徽标 |
| `Profile.astro` | 侧栏资料卡 | 「千万别点」按钮派发 `pink-storm` 事件 |
| `SidebarToc.astro` | 文章目录 | 滚动 spy 高亮；`astro:page-load` 重初始化 |
| `SearchModal.astro` | 全屏搜索浮层 | 惰性 import `pagefind/pagefind.js`；Ctrl/⌘+K、Esc、↑↓、防抖 |
| `TerminalShell.astro` | quake 式迷你终端 | 读 `posts.json` + Pagefind；localStorage 历史；捕获阶段拦截 logo 点击 |
| `Comments.astro` | 文章/月便签评论区 | 惰性加载；版本锁 2.0.13；`<style>` 暂存/恢复；就绪后再标记 inited |
| `Lightbox.astro` | 正文图片灯箱 | 事件委托；`astro:after-swap` 关闭 |
| `CodeCopy.astro` | 代码块复制按钮 | 运行时包裹 `.code-wrap`；`astro:page-load` 增强 |
| `BiliEmbed.astro` | B 站视频壳交互 | 事件委托；点击封面按弹幕/静音开关拼 URL 参数加载 iframe（默认静音） |
| `Particles.astro` | 季节粒子 | 3–5 月樱花、11–1 月雪；尊重 reduced-motion |

## 7. 客户端脚本与 View Transitions

`BaseLayout` 使用 Astro 的 `ClientRouter`（View Transitions）。这是本项目最容易踩坑的地方：

- 换页会替换 `body` 内 DOM；模块顶层缓存的元素引用会失效。
- 监听器两种安全写法：
  1. 事件委托挂 `document`（主题、终端、灯箱、搜索等）。
  2. `astro:page-load` 时重新查询并初始化（滚动渐入、TOC、代码复制、评论）。
- 第三方库运行时注入的 `<style>` 会在换页时丢失；Twikoo 已有暂存/恢复逻辑。
- 需要在链接内部拦截点击时，使用捕获阶段（终端 logo 的 `$`）。

## 8. 样式系统

`src/styles/global.css` 是唯一全局样式文件。

- 设计 token：`:root`（深色默认）+ `[data-theme='light']`。
- 容器：顶栏、刊头文字、双栏和页脚共用 `.container`。`--container-wide` 默认 `70rem`，窄屏使用 `--container: 46rem`。
- 断点：`880px`（作者栏折叠为顶部横排）、`640px`（导航紧凑、刊头换手机图、便签单列、文章导航纵向）。顶栏高从 `4rem` 缩至 `3.5rem`。
- Shiki：亮色内联样式 + `--shiki-dark` 变量；暗色必须用：
  `[data-theme='dark'] .astro-code span { color: var(--shiki-dark) !important }`。
- 动效统一走 `var(--ease)`；`prefers-reduced-motion` 下禁用/降级。
- 顶栏、页脚、双栏布局的容器宽度必须联动，改一处要检查三处。

## 9. 工具模块

### `src/utils.ts`

- `withBase(path)`：拼接 `import.meta.env.BASE_URL`，子路径部署必需。
- `formatDate(date)`：文章用 `YYYY-MM-DD`（本地日期）。
- `SITE_TIME_ZONE` / `getZonedDateParts(date)`：便签归月与时间展示统一按 `Asia/Shanghai`。
- `formatNoteDate(date, hasTime)`：旧便签显示 `YYYY-MM-DD`，新便签显示 `YYYY-MM-DD HH:mm:ss`。
- `noteDateAttr(date, hasTime)`：`<time datetime>` 属性值。
- `sortPosts(posts)`：过滤草稿 + 日期倒序。
- `readingTime(text)`：中英混排估算。
- `collectTags(entries)`：任意 `{ data: { tags } }` 的标签计数。
- `mergeTagCounts(...maps)`：合并文章 + 便签计数，按数量倒序。
- `tagSlug(tag)`：去空白、空格转连字符；中文保留。

### `src/plugins/bilibili-embed.mjs`

- mdast 阶段还原被 GFM 自动链接拆开的 `[[bilibili:https://...]]`；hast 阶段把 `[[bilibili:目标]]` 转为 `.bili-embed` 播放壳（封面、弹幕/静音开关、B 站链接）。
- 点击播放后由 `BiliEmbed.astro` 按开关拼 `autoplay / muted / danmaku` 参数加载 `player.bilibili.com` iframe（默认 `muted=1`）。
- 支持 `BV` 号（可带 `?p=N`）、`av` 号、完整 `bilibili.com/video/...` 链接；跳过 `code`/`pre`。
- 解析失败保留原文并输出警告，不中断构建；样式在 `global.css` 的 `.bili-embed`。

### `src/notes.ts`

- `monthKey` / `monthLabel`
- `sortNotes`
- `noteText`：Markdown 正文压成摘要
- `groupNotesByMonth`

## 10. 扩展指南

### 加一个普通页面

1. 在 `src/pages/` 新建 `.astro`，参考 `about.astro`。
2. 需要导航入口时改 `BaseLayout.astro` 的 `<nav>`，并考虑 640px 紧凑布局。
3. 站内链接用 `withBase()`。

### 加一个内容集合

1. `src/content.config.ts` 定义 collection + Zod schema。
2. 需要聚合/排序逻辑时放到 `src/utils.ts` 或新模块。
3. 用 `getStaticPaths()` 生成路由；草稿在构建期过滤。
4. 更新 `docs/CONTENT.md` 和本文件。

### 加一个客户端组件

1. 组件挂到 `BaseLayout` 或具体布局。
2. 事件委托或 `astro:page-load` 初始化；不要缓存顶层 DOM。
3. 第三方库注入样式时处理 View Transitions 的样式恢复。
4. 在桌面/手机宽度、换页后各验证一次。

### 给便签加字段

1. 改 `content.config.ts` 的 notes schema。
2. 需要展示时改 `notes.ts`、`MonthItem.astro` 或 `notes/[month].astro`。
3. 同步 `docs/CONTENT.md`、`docs/USAGE.md`。

## 11. 已知限制

- 首页“本月便签”依赖客户端 JS 读取 `notes.json`；当月无便签时显示空卡，不生成空月份页。
- 首页只展示最新 10 篇文章，无分页。
- 便签不进入 RSS、归档；它们有独立的月份入口。
- `content/notes/` 为空时构建会提示 glob-loader warning，但成功。
- 没有测试套件、lint、typecheck 脚本；`astro build` 不检查 TypeScript 类型。
- 标签 slug 只做空白→连字符；极端字符（如 `/`）可能生成不理想的 URL。
