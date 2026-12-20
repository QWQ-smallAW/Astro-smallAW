# 项目记忆

> 本文件是**受版本控制**的长期记忆，记录决策、历史教训和当前状态。
> 日常流水（提交过程、临时排查）不写入本文件。
> 看到“当前状态”的日期过旧时，先核对仓库再更新。

## 1. 当前快照（2026-12-20）

- 版本：`package.json` 为 **2.0.0**（界面改版后提升）。
- 文章：7 篇（ai-astro / apple-means-goodnight-1 / cve-2026-85046 /
  gouzaodasai / image-bed-using-github-cloudflare / noip2025qwq / vmware）。
- 月便签：功能已实现；当前已有便签，数量与内容以 `content/notes/` 为准。
- 部署：GitHub Pages / Cloudflare Pages；阿里云 Nginx 配置已删除。
- Git：`origin = github.com/QWQ-smallAW/Astro-smallAW`；
  本地 `main` 领先 `origin/main`，未 push（具体数量以 `git status -sb` 为准）。
- 关键本地提交（未 push）：
  - `a8db024` feat(notes): 新增月便签页面与首页入口
  - `7163053` chore(deploy): 移除阿里云 Nginx 部署配置

内容数量会变化，以 `find content/blog content/notes` 为准。

## 2. 决策记录

| 日期 | 决策 | 原因 |
|---|---|---|
| 2026-11-07 | Astro 7.4.1，Node ≥ 22.22 | 升级清零 audit；Astro 7 硬要求 |
| 2026-11-07 | 纯静态 + Pagefind + 无 UI 框架 | 极简、零运行时、终端风手写 CSS |
| 2026-11-07 | 内容一文件夹一条，`**/index.md` | slug 即文件夹名，图片同目录 |
| 2026-11-07 | 废除 `categories` | 用户明确要求；只用 tags |
| 2026-11-07 | 只 commit 本地，不 push | 推送由用户确认 |
| 2026-11-08 | Twikoo 前端锁 2.0.13 | 与 Netlify 后端主版本一致 |
| 2026-12-13 | 删除阿里云 Nginx 部署配置 | 用户要求；只保留 GH Pages / CF Pages |
| 2026-12-13 | 月便签：按月聚合、块状排版、默认标签 `日常` | 类似 QQ 空间的碎片表达，集中在月度页面 |
| 2026-12-13 | 新增 `newnote` CLI | 降低月便签创建成本；与 `newpost` 同风格 |
| 2026-12-13 | 月便签页复用 Twikoo 评论 | 每月一个线程，避免每条便签多实例 |
| 2026-12-13 | 文档分层：`AGENTS.md` + `docs/` | 让其他 agent/机器可移植地接手 |
| 2026-12-13 | 首页采用昼夜像素湖景，便签移至作者栏，列表直接显示文章标题、摘要和标签 | 让文章更靠前，保留 `$` 终端入口和作者彩蛋 |
| 2026-12-13 | 本月便签从作者栏移到主栏首位 | 桌面和手机都优先展示当月动态 |
| 2026-12-20 | Markdown 支持 `[[bilibili:...]]` 嵌入 B 站视频 | 文章与月便签共用 Sätteri hast 插件，零客户端运行时，构建期静态生成 |
| 2026-12-20 | 月便签时间精确到秒，归月/展示按 `Asia/Shanghai` | 新便签需要同日精确排序；旧 date-only 便签保持兼容不迁移 |
| 2026-12-20 | 月便签“当前月”改为访客浏览器本地时间 | 避免静态构建日期跨月过期；首页通过 `notes.json` 客户端同步 |
| 2026-12-20 | B 站嵌入改为点击加载播放壳，默认静音，加载前可切弹幕/静音 | 跨域 iframe 无法直接控制内部音量与弹幕；播放中实时调节走 B 站自带控制条 |

## 3. 关键教训

### 构建与内容

- `npm run build` = `astro build && pagefind --site dist`；dev 下搜索不可用。
- 默认不启动 `npm run dev` / `npm run preview`；构建和人工验收由用户本地做。
  若为验证启动，交付前必须停止，确认无残留进程/服务。
- Zod schema 未用 `.strict()`：字段名拼错会被静默丢弃；必填缺失/类型错误才报错。
- `draft: true` 在构建期过滤；文章、便签、标签、路由都遵循。
- 月便签“当前月”按访客浏览器本地时间计算；构建日期不参与，跨月无需重新构建。
- `content/notes/` 为空时 glob-loader warning 不影响构建。
- `SITE` 忘设会导致 sitemap/RSS 使用 `https://example.com`。
- 所有站内链接用 `withBase()`；子路径部署才能正确。

### Shiki 与主题

- Astro Shiki 双主题的内联样式固定为亮色，暗色值在 `--shiki-dark`。
- 暗色规则必须取 `--shiki-dark`，方向不能反。
- 首帧主题脚本在 `<head>` 内联执行，防闪烁；`astro:after-swap` 恢复。

### View Transitions

- 换页替换 DOM：监听器挂 `document` 或 `astro:page-load` 重新初始化。
- 不要在模块顶层缓存 DOM 引用。
- 第三方库注入的 `<style>` 会丢；Twikoo 用 `astro:before-swap` 暂存、
  `astro:after-swap` 恢复。
- 拦截链接内部点击（终端 logo `$`）必须用捕获阶段 + `stopPropagation()`。

### Twikoo

- 前端版本锁 `Comments.astro` 的 `TWIKOO_VERSION`，必须与后端主版本一致。
- `inited` 标记必须在 `window.twikoo` 就绪之后设置；
  否则入口标记会永久阻塞后续 init。
- CDN 容错同时处理 `onerror` 和 hang（8s 看门狗）。
- Netlify 后端 envId 自动补 `/.netlify/functions/twikoo`。
- 改 `site.config.ts` 后必须重新构建，静态产物不会自动更新。

### 布局与终端

- 顶栏/页脚/双栏共享容器宽度；改 `--container` 或 880/640 断点要三处联动。
- 终端 `$` 在 logo `<a>` 内：捕获阶段监听，否则 Astro 路由先导航导致闪退。
- `curl -sI` 走代理时第一行 `200 Connection Established` 不代表资源存在；
  要看最终 HTTP 状态。
- `git commit -m` 带中文引号会截断参数；提交信息避免引号。

## 4. 已移除 / 不要恢复

- 阿里云 Nginx 部署文件：`deploy/nginx-term-log.conf`、
  `deploy/setup-aliyun.sh`、`docs/DEPLOY-ALIYUN.md`。
- `categories` frontmatter 字段。
- Twikoo 1.6.x 前端（与 2.0.13 后端不匹配）。
- 独立 `/search/` 页面（已改为全屏浮层）。
- 文章正文 H1（标题由 frontmatter 提供）。

## 5. 待办

- [ ] 推送本地提交（由用户决定）。
- [ ] Twikoo 管理员密码、反垃圾设置（若尚未完成）。
- [ ] 正式域名 / HTTPS（如需要）。
- [ ] 可选：引入 `@astrojs/check` 与测试，补齐构建门禁。

## 6. 记忆维护

- 长期事实写入本文件；日常流水不写入文档，只保留长期结论。
- 更新“当前状态”时同时更新日期；不要把会快速变化的数量写成永久事实。
- 决策变化时新增一行，不删除旧记录；在“已移除”里标注废弃项。
- 本文件与 `AGENTS.md`、`ARCHITECTURE.md` 冲突时，以代码和 `AGENTS.md` 的硬约束为准，
  并立即修正文档。
