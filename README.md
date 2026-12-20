# term.log — 终端风博客

Astro 7 构建的纯静态个人博客：终端风界面、Markdown 文章、月便签、标签聚合、
Pagefind 全文搜索、Twikoo 评论、RSS / Sitemap。可部署到 GitHub Pages 或 Cloudflare Pages。

## 快速开始

```bash
npm install
npm run dev       # 本地开发 http://localhost:4321
npm run build     # 构建到 dist/（含 Pagefind 搜索索引）
npm run preview   # 预览产物，搜索可用
```

要求 **Node.js ≥ 22.22**。

## 文档

| 文档 | 面向 | 内容 |
|---|---|---|
| [`AGENTS.md`](AGENTS.md) | 编码 agent | 唯一入口：硬约束、工作流、必须保持的不变量 |
| [`docs/README.md`](docs/README.md) | 所有人 | 文档索引与阅读顺序 |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | 开发者 | 路由、内容集合、布局、组件、数据流 |
| [`docs/CONTENT.md`](docs/CONTENT.md) | 写作者 | 文章/月便签格式、字段、图片、标签、草稿 |
| [`docs/OPERATIONS.md`](docs/OPERATIONS.md) | 开发者/运维 | 构建、环境变量、部署、安全、排障 |
| [`docs/USAGE.md`](docs/USAGE.md) | 站长 | 配置作者信息、写作、评论、外观、上线 |
| [`docs/PROJECT-MEMORY.md`](docs/PROJECT-MEMORY.md) | 所有人 | 长期决策、历史教训、当前状态、待办 |

## 技术栈

- Astro 7 + Content Collections + 原生 Markdown
- 无 UI 框架；`src/styles/global.css` 手写设计系统
- Pagefind 全文搜索；构建期生成
- Twikoo 评论；前端锁 2.0.13，与后端主版本一致
- View Transitions、滚动渐入、季节粒子、迷你终端等原生脚本增强

## 目录

```text
astro.config.mjs          # site/base、Shiki、sitemap
content/blog/             # 文章：<slug>/index.md
content/notes/            # 月便签：<slug>/index.md
src/
├── site.config.ts        # 站名/作者/社交/评论开关
├── content.config.ts     # blog + notes schema
├── notes.ts              # 月便签分组与摘要
├── utils.ts              # withBase/排序/标签/阅读时长
├── layouts/              # BaseLayout / PostLayout
├── components/           # Profile/Search/Terminal/Comments/Lightbox 等
├── pages/                # 首页/文章/月便签/标签/归档/关于/404/RSS
└── styles/global.css     # 设计 token + 全部样式
public/                   # _headers、favicon、avatar
docs/                     # 项目文档
scripts/newpost.mjs       # 新建文章脚本
```

## 内容速览

- 文章：`content/blog/<slug>/index.md`，URL 为 `/posts/<slug>/`。
- 月便签：`content/notes/<slug>/index.md`，按 `date` 归月；新便签时间精确到秒，
  旧便签只写日期仍兼容；`/notes/` 看月份，`/notes/YYYY-MM/` 看当月块状排版。
- 首页「本月便签」按访客浏览器本地时间切换，不依赖构建日期。
- 图片放内容同文件夹，Markdown 用相对路径；构建时自动优化。
- `draft: true` 构建时隐藏；标签自动聚合到 `/tags/`。
- 月便签默认标签 `日常`，可用 `size: half|full` 控制半宽/整行。

完整字段见 [`docs/CONTENT.md`](docs/CONTENT.md)。

## 核心约定

- **Node ≥ 22.22**；`npm run build` 是唯一构建门禁。
- 所有站内链接用 `withBase()`；`SITE` / `BASE_PATH` 控制绝对地址与子路径。
- `npm run dev` 没有 Pagefind 索引；搜索需构建后预览。
- 只 commit 到本地仓库，不 push；推送由用户确认。
- 阿里云 Nginx 部署配置已删除，不要恢复。

部署与排障见 [`docs/OPERATIONS.md`](docs/OPERATIONS.md)；
agent 开工前先读 [`AGENTS.md`](AGENTS.md)。
