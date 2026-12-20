# 内容写作

> 面向站长的完整操作手册见 [`USAGE.md`](USAGE.md)。本文件是文章/月便签的格式参考，
> 也是 agent 修改内容 schema 时必须同步的文档。

## 1. 目录约定

一条内容一个文件夹，文件夹名就是 slug：

```text
content/
├── blog/
│   └── my-post/
│       ├── index.md
│       └── images/        # 可选
│           └── cover.png
└── notes/
    └── 2026-12-13-morning/
        ├── index.md
        └── coffee.jpg
```

- 文章 URL：`/posts/<slug>/`
- 月便签月份：由 frontmatter 的 `date` 决定，**不要求文件夹名带月份**。
- slug 和图片文件名建议用英文/拼音/数字/连字符，避免中文路径编码问题。
- 图片放内容同文件夹，Markdown 用相对路径引用；构建时 Astro 自动优化进 `_astro/`。

## 2. 文章

### frontmatter

```yaml
---
title: 文章标题
description: 一两句话的摘要（列表页、RSS、搜索）
date: 2026-12-13
updated: 2026-12-20     # 可选
tags: [随笔, 教程]
draft: false
---
```

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | string | 标题；正文不要再写 H1 |
| `date` | 是 | date | 发布日期，影响排序与归档年份 |
| `description` | 否 | string | 摘要；列表页/RSS 使用 |
| `updated` | 否 | date | 更新时间；与 `date` 不同时显示“更新于” |
| `tags` | 否 | string[] | 默认 `[]`，自动聚合到标签页 |
| `draft` | 否 | boolean | 默认 `false`；`true` 构建时隐藏 |

`updated ?? date` 距**访客本地日期**超过 7 天时，文章头部显示过时提示，
天数由页面脚本实时计算；无 JS 时回退到构建时的判断与数值。

### URL 与排序

- URL 由文件夹名决定：`content/blog/hello-world/index.md` → `/posts/hello-world/`。
- 已发布文章按 `date` 倒序；首页取前 10 篇。
- 上一篇/下一篇按同一排序生成。

## 3. 月便签

### frontmatter

```yaml
---
date: "2026-12-13T08:30:15+08:00"
title: 早晨            # 可选
tags: [日常, 摄影]     # 可选，默认 [日常]
size: half             # half | full
order: 0               # 同一天内排序，越小越靠前
draft: false
---
```

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `date` | 是 | date / datetime | 决定归到哪个月；旧便签可只写 `YYYY-MM-DD`，新便签写 `YYYY-MM-DDTHH:mm:ss+08:00` |
| `title` | 否 | string | 不写时只显示日期时间 |
| `tags` | 否 | string[] | 默认 `['日常']` |
| `size` | 否 | `half \| full` | 默认 `half`；`full` 跨整行 |
| `order` | 否 | number | 默认 `0`；同一时间戳内的微调 |
| `draft` | 否 | boolean | 默认 `false` |

- 旧便签只写日期仍兼容，页面只显示 `YYYY-MM-DD`；带时间的便签显示 `YYYY-MM-DD HH:mm:ss`（按北京时间）。
- 月份归组与时间展示统一按 `Asia/Shanghai`，UTC 构建不会把凌晨便签分到上个月。

### 展示规则

- `/notes/`：按月份倒序列出所有月份。
- `/notes/<YYYY-MM>/`：该月便签块状排版。
  - 桌面：两列 grid，`grid-auto-flow: dense`。
  - `size: full`：跨整行。
  - `max-width: 640px`：单列。
- 首页：本月便签固定在最新文章上方，显示条数和最新摘要；点击摘要进入当月，点击「全部便签」浏览所有月份。当前月按**访客浏览器本地时间**计算，通过 `notes.json` 客户端同步，不依赖构建日期。
- 当前月没有便签时首页显示 0 条空卡并链接到全部便签；不会生成空月份页。
- 便签不进入 RSS、归档；它们有独立的月份页面。
- 便签标签与文章标签一起聚合到 `/tags/`。
- 有便签的月份页面底部有评论区，按月份独立线程；空月份不显示评论区。

### 空集合警告

`content/notes/` 只有 `.gitkeep` 时，构建会提示：

```text
[glob-loader] No files found matching "**/index.md" in directory "content\notes"
```

这是正常警告，构建仍成功。写入第一条便签后消失。

## 4. Markdown 规范

- 正文**不要写 H1**；标题由 frontmatter 提供。
- 从 `##` 开始，不跳级（`##` → `###`）。
- 代码块必须标语言，便于 Shiki 高亮。
- 图片用相对路径：

```markdown
![说明](./coffee.jpg)
```

- 支持 PNG / JPG / WebP / SVG；构建时自动压缩并加内容哈希。
- 站内链接不要手写 `https://域名/...`；在页面组件中使用 `withBase()`。
- 内容文件统一 LF（`.gitattributes` 已配置）。

### 插入 Bilibili 视频

文章和月便签正文都支持用单独一行标记嵌入 Bilibili 播放器：

```markdown
[[bilibili:BV1xx411c7mD]]
```

也支持指定分 P 和 av 号、完整视频链接：

```markdown
[[bilibili:BV1xx411c7mD?p=2]]
[[bilibili:av170001]]
[[bilibili:https://www.bilibili.com/video/BV1xx411c7mD/?p=2]]
```

- 渲染为响应式 16:9 播放壳，自动适配深色/浅色背景和手机宽度。
- 点击封面后才加载播放器；加载前可切换「弹幕：开/关」「静音：开/关」，**默认静音**。
- 播放中的音量调节和实时弹幕开关使用 B 站播放器自带控制条（跨域 iframe 无法由页面直接控制内部音量和弹幕）；控制条提供「B站打开」链接。
- 语法也可写在行内文字中，但独占一段时布局最佳；便签内容较大时建议 frontmatter 用 `size: full`。
- 仅支持 `BV` 号、`av` 号、`bilibili.com/video/...` 链接；`b23.tv` 短链需联网解析，构建期不支持（会保留原文并给出构建警告）。
- 代码块中的标记不会转换。
- 语法写错或目标无法解析时构建不会失败，原文保留并在终端输出警告。

## 5. 标签

- 文章：`tags: [随笔, 教程]`；便签：`tags: [日常, 摄影]`。
- 不需要注册；`/tags/` 自动聚合文章 + 便签计数。
- 标签 URL 由 `tagSlug()` 生成：去空白、空格转连字符，中文保留。
- 建议：一篇文章 ≤ 3 个标签；优先复用已有标签。
- 草稿不参与标签计数与标签页生成（`sortPosts` / `sortNotes` 过滤）。

## 6. 草稿

```yaml
draft: true
```

- `npm run dev` 仍可预览。
- `npm run build` 不生成路由、不进入列表/标签/RSS。
- 写完改为 `false` 再发布。

## 7. 新建内容

### 文章

```bash
npm run newpost -- "文章标题" my-post-slug
```

- 纯英文标题可省略 slug。
- 中文标题必须手动给英文 slug。
- 生成 `content/blog/<slug>/index.md`，默认 `draft: true`。
- 自动填 `title` / `date` / 空 `description` / `tags: []`。

### 月便签

```bash
npm run newnote -- "早晨" 2026-12-13-coffee --tags 日常,摄影
npm run newnote -- --slug 2026-12-13-coffee --date "2026-12-13 08:30:15" --publish
```

- 标题可省略；省略时只显示日期时间，但必须用 `--slug` 指定文件夹名。
- 默认当前时间（精确到秒，带本地时区）、标签 `日常`、`size: half`、`order: 0`、`draft: true`。
- `--date` 决定归到哪个月；支持 `YYYY-MM-DD`（按当天 00:00:00 写入）或完整日期时间；`--size full` 或 `--full` 跨整行。
- `--publish` 直接写 `draft: false`；省略则保持草稿。
- 生成 `content/notes/<slug>/index.md`；图片放同文件夹。
- 已有同 slug 会报错，换一个 slug。

## 8. 搜索

- Pagefind 在 `npm run build` 后索引 `dist/`。
- 搜索覆盖文章和便签页面；摘要来自构建期 Markdown。
- `npm run dev` 下搜索不可用，属正常。
- 本地体验完整搜索：`npm run build && npm run preview`。

## 9. 常见错误

| 现象 | 原因 | 处理 |
|---|---|---|
| 构建报 frontmatter 错误 | 必填缺失、日期无法解析、`size` 非法 | 按报错文件/字段修 |
| 字段写了但页面没变化 | Zod 未声明字段被静默丢弃 | 对照本文件字段表；不要拼错 |
| 文章 404 | 文件夹没有 `index.md`，或 slug 不符 | 检查 `content/blog/<slug>/index.md` |
| 便签没出现在某月 | `date` 不是目标月份 | 改 `date`，不是文件夹名 |
| 图片不显示 | 用了站内绝对路径或图片不在同文件夹 | 改相对路径 `./image.png` |
| 首页便签月份不对 | 访客浏览器本地时间/时区不同 | 检查访客系统时间；当前月由客户端计算，无需重新构建 |
| 标签页没有新标签 | 内容仍是 `draft: true`，或未重新构建 | 改 `draft: false` 后构建 |

## 10. 内容检查清单

- [ ] 文件夹名是英文 slug。
- [ ] `index.md` 在内容文件夹内。
- [ ] frontmatter 字段名、类型正确。
- [ ] 正文没有 H1，标题层级不跳级。
- [ ] 图片相对路径、同文件夹存在。
- [ ] 标签复用已有词，数量合理。
- [ ] 发布前 `draft: false`。
- [ ] `npm run build` 通过（需要验证时）。
