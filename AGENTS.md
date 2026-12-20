# AGENTS.md — 开发 agent 入口

> 本文件是本仓库给编码 agent 的唯一入口。项目知识以受版本控制的 `AGENTS.md` + `docs/` 为准。

## 0. 阅读顺序

1. 本文件：约束、命令、工作流。
2. `docs/ARCHITECTURE.md`：代码结构、路由、数据流、关键不变量。
3. 按任务读：
   - 写内容 → `docs/CONTENT.md`
   - 构建 / 部署 / 排障 → `docs/OPERATIONS.md`
   - 面向站长的操作手册 → `docs/USAGE.md`
4. `docs/PROJECT-MEMORY.md`：长期决策、历史坑、当前状态。

## 1. 项目快照

- 纯静态个人博客，Astro **7.x**，原生 Markdown + Content Collections。
- 无 UI 框架；样式集中在 `src/styles/global.css`，手写 CSS 设计系统。
- 终端风界面：深色优先、浅色可切换、View Transitions、滚动渐入。
- 内容：`content/blog/` 文章 + `content/notes/` 月便签。
- 搜索：构建期 Pagefind；评论：Twikoo 2.0.13，文章页 + 月便签页（前后端主版本必须一致）。
- 输出：`dist/`；部署 GitHub Pages / Cloudflare Pages。
- 阿里云 Nginx 部署配置已于 2026-12-13 删除，**不要恢复**，除非用户明确要求。

## 2. 命令

| 命令 | 作用 |
|---|---|
| `npm install` | 安装依赖 |
| `npm run dev` | 开发服务器，默认 `http://localhost:4321`；无 Pagefind 索引 |
| `npm run build` | `astro build && pagefind --site dist`，产物 `dist/` |
| `npm run preview` | 预览构建产物；搜索可用 |
| `npm run newpost -- "标题" [slug]` | 新建文章草稿；只支持文章 |
| `npm run newnote -- "标题" [slug]` | 新建月便签；默认当前时间到秒，标题可省，支持日期/标签/尺寸/发布 |
| `npx astro check` | 可选类型检查；未安装 `@astrojs/check` 时不可直接使用 |

没有测试、lint、typecheck 脚本。`astro build` **不会**执行 TypeScript 类型检查。

## 3. 硬约束

### 运行时

- Node **≥ 22.22.0**。`package.json` 的 `engines` 只警告、不强制；CI 使用 Node 22。
- ESM，`"type": "module"`。
- `npm ci` 需要 `package-lock.json` 与 `package.json` 同步。

### 输出与路径

- `trailingSlash: 'ignore'`，生成目录式文件（`dist/posts/slug/index.html`）。
  静态服务器必须支持 `$uri/`、`$uri/index.html` 回退。
- `SITE`：默认 `https://example.com`，影响 sitemap / robots.txt / RSS 的绝对地址。
- `BASE_PATH`：默认 `/`；子路径部署必须设置。
- 所有站内链接、静态资源引用必须走 `withBase()`；不要手写绝对路径。
- `dist/`、`.astro/`、`node_modules/`、`.env*` 均不提交。

### 内容 schema

- `content/blog/<slug>/index.md`：
  `title` 必填，`date` 必填，`description` / `updated` 可选，
  `tags` 默认 `[]`，`draft` 默认 `false`。
- `content/notes/<slug>/index.md`：
  `date` 必填，`title` 可选，`tags` 默认 `['日常']`，
  `draft` 默认 `false`，`size` 只能是 `half | full`，`order` 默认 `0`。
- Zod schema 未使用 `.strict()`：**未声明字段会被静默丢弃**；
  必填缺失、类型错误、非法 enum 会让构建失败。
- `draft: true` 不进入列表、标签页、RSS、静态路由；开发模式仍可预览。
- 当前月便签按**访客浏览器本地时间**计算；不依赖构建日期，跨月无需重新构建。
- 便签归月/展示按 `Asia/Shanghai`；旧日期-only 便签兼容，新便签显示到秒。
- `content/notes/` 为空时构建会提示 glob-loader warning，但构建成功。

### 搜索与评论

- Pagefind 只在 `npm run build` 后生成；`npm run dev` 搜索无索引属正常。
- Twikoo 前端版本锁定在 `Comments.astro` 的 `TWIKOO_VERSION`，当前 **2.0.13**；
  与后端主版本不一致会导致管理面板样式错乱。
- `public/_headers` 只对 Cloudflare Pages 生效；GitHub Pages 不支持自定义响应头。

## 4. 目录地图

```text
astro.config.mjs          # site/base、Shiki、sitemap
content/blog/             # 文章：<slug>/index.md
content/notes/            # 月便签：<slug>/index.md
src/site.config.ts        # 站名/作者/社交/评论开关
src/content.config.ts     # blog + notes schema
src/notes.ts              # 月便签分组、摘要
src/utils.ts              # withBase/日期/排序/标签/阅读时长
src/layouts/              # BaseLayout / PostLayout
src/components/           # Profile/Search/Terminal/Comments/Lightbox 等
src/pages/                # 路由
src/plugins/              # Markdown 渲染插件（bilibili-embed.mjs）
src/styles/global.css     # 设计 token + 全部样式
scripts/newpost.mjs       # 新建文章脚本
public/                   # _headers、favicon、avatar
docs/                     # 项目文档
```

详细路由与组件职责见 `docs/ARCHITECTURE.md`。

## 5. 改动工作流

1. **先读相关文档和现有实现**，沿用现有模式，不新增第二套约定。
2. 改内容/代码后做静态自检：导入、路径、`withBase`、schema、路由。
3. 验证策略：
   - **默认不启动 `npm run dev` / `npm run preview`**；构建与人工验收由用户本地做。
   - 任务明确要求验证，或改动涉及构建配置、内容 schema、路由、客户端脚本时：
     至少运行 `npm run build`。
   - 只有用户明确要求做浏览器验收时，才启动 dev/preview；检查桌面 1280px + 手机 390px，
     确认无控制台错误、无横向溢出、图片/灯箱/搜索等交互正常。
   - **启动过 dev/preview 必须在交付前停止，并确认无残留进程/服务；**
     不要给用户留下后台服务器。
   - 临时内容、截图、预览服务在交付前清理。
4. **只 commit 到本地，不 push。**
   - 只提交你改的文件/行；不要 `git add -A` 把用户未处理的文章或改动带上。
   - 提交信息避免使用中文引号（历史上 `git commit -m` 会被截断）。
   - 推送必须由用户明确要求；需要代理时用
     `git -c http.proxy=http://127.0.0.1:7897 push`。
5. 行为或架构变了，同步更新 `docs/`；不要只改代码。

## 6. 必须保持的代码不变量

1. **Shiki 双主题方向**：
   暗色模式必须取 `var(--shiki-dark)`；不要改回 light 方向。
2. **View Transitions**：
   换页会替换 DOM。监听器挂 `document`（事件委托）或 `astro:page-load` 重新初始化；
   不要在模块顶层缓存 DOM 引用。
3. **Twikoo**：
   - 惰性加载，进入评论区附近才拉脚本。
   - `inited` 标记必须在 `window.twikoo` 就绪**之后**再设置。
   - View Transitions 会清掉 Twikoo 运行时注入的 `<style>`；
     `astro:before-swap` 暂存、`astro:after-swap` 恢复的逻辑不要删。
   - 修改前端版本前先确认后端主版本。
4. **迷你终端**：
   点击 logo 内 `$` 唤起终端时必须用**捕获阶段**监听并 `stopPropagation()`，
   否则 Astro 路由会先接管导致闪退。
5. **布局宽度**：
   顶栏、页脚、双栏布局共享容器宽度；改 `--container` / `--container-wide`
   或 880/640 断点时要联动检查三处。
6. **月便签**：
   按 `date` 归月；`size: full` 跨整行；标签与文章合并聚合；
   首页固定当前月入口，当前月按访客浏览器本地时间计算（客户端读取 notes.json 同步）。
7. **内容图片**：
   放内容同文件夹，Markdown 用相对路径；构建时由 Astro 优化进 `_astro/`。
8. **Markdown 规范**：
   正文禁 H1（标题由 frontmatter 提供），从 `##` 开始、不跳级；代码块标语言。

## 7. 不要做的事

- 不要恢复阿里云 Nginx 部署文件或 `docs/DEPLOY-ALIYUN.md`。
- 不要恢复已废除的 `categories` frontmatter 字段。
- 不要把 Twikoo 改到与后端不一致的版本。
- 不要为了“看起来完整”添加占位文章、假数据、TODO 或未接线的页面。
- 不要自动 push，不要改写用户未要求处理的内容。

## 8. 完成定义

- 请求的功能/文档全部落地，没有 stub、占位或静默缩范围。
- 变更涉及的检查已运行并记录结果。
- 临时文件、构建产物、截图、预览服务已清理。
- 本地提交完成，工作区干净；未 push。
- 相关 `docs/` 已同步。
