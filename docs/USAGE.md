# term.log 使用文档

一份手把手的说明：从拿到项目到发布第一篇文章、配置个人信息、开启评论与搜索，再到上线。

> 文档索引见 [README.md](README.md)；开发/agent 入口见 [../AGENTS.md](../AGENTS.md)；
> 架构见 [ARCHITECTURE.md](ARCHITECTURE.md)，完整内容字段见 [CONTENT.md](CONTENT.md)。本文面向日常使用。

---

## 1. 环境要求

| 依赖 | 版本要求 | 说明 |
|------|----------|------|
| Node.js | **≥ 22.22** | Astro 7 的硬性要求，`node -v` 自查 |
| npm | ≥ 9.6.5 | 随 Node 附带 |

首次使用：

```bash
npm install      # 安装依赖
npm run dev      # 本地开发，http://localhost:4321
npm run build    # 构建到 dist/（含搜索索引）
npm run preview  # 预览构建产物（搜索功能只有在构建后可用）
```

---

## 2. 配置作者信息（最重要的一步）

所有个人信息集中在 **`src/site.config.ts`** 一个文件里，打开后逐项替换：

```ts
export const SITE = {
  title: 'term.log',                    // 站点名：首页刊头、浏览器标题、RSS
  subtitle: '记录、折腾、思考',          // 副标题：首页浏览器标签页标题
  author: 'Your Name',                  // 作者名：顶栏、作者栏、页脚版权
  signature: '把折腾变成文字，把文字变成沉淀。',  // 头像下方的手写签名
  description: '一个终端风格的个人博客…', // 首页刊头介绍、SEO meta 与 RSS
  repo: 'https://github.com/yourname/your-repo', // 仓库地址：页脚 source 链接
  postDir: 'content/blog',
};

export const SOCIALS = [               // 侧栏四个社交图标，改成自己的地址
  { name: 'GitHub',   url: 'https://github.com/你的用户名' },
  { name: 'Bilibili', url: 'https://space.bilibili.com/你的ID' },
  { name: '知乎',     url: 'https://www.zhihu.com/people/你的ID' },
  { name: 'QQ',       url: 'https://wpa.qq.com/msgrd?v=3&site=qq&menu=yes&uin=你的QQ号' },
];

export const TWIKOO_ENVID = '';        // 评论后端地址，留空 = 不显示评论区
```

改完保存，`npm run dev` 下即时生效。

### 2.1 更换头像

当前头像 `public/avatar.jpg`。换成自己的照片或图片：

1. 用同名新图覆盖 `public/avatar.jpg`（建议 160×160 以上、正方形；用其他文件名则同步改 `Profile.astro` 的引用）
2. 若改用 PNG，在 `src/components/Profile.astro` 中修改头像路径，例如：
   ```html
   <img class="avatar" src={withBase('/avatar.png')} alt="作者头像" width="96" height="96" />
   ```

头像会裁成圆形，点击可打开关于页。

### 2.2 修改站内文字提示

首页站名和介绍取自 `SITE.title` 与 `SITE.description`。其他文案按位置修改：

- 首页文章和本月便签入口：`src/pages/index.astro`
- 各页面标题：`src/pages/` 下对应页面；文章页标题来自文章 frontmatter
- 评论区标题：`src/components/Comments.astro`

---

## 3. 写文章

### 3.1 新建一篇文章

在 `content/blog/` 下**建一个文件夹**（文件夹名就是文章 URL），里面放 `index.md`：

```
content/blog/
└── hello-world/          # URL → /posts/hello-world/
    ├── index.md
    └── images/           # 本文的图片（可选）
        └── cover.png
```

`index.md` 内容：

```markdown
---
title: 我的第一篇文章
description: 显示在列表页和 RSS 里的一句话摘要
date: 2026-11-08
tags: [随笔, 教程]
draft: false
---

正文从这里开始，标准 Markdown。
```

保存后 `npm run build`，文章、标签页、归档、RSS、搜索索引全部自动生成。

### 3.2 frontmatter 字段说明

| 字段 | 必填 | 说明 |
|------|------|------|
| `title` | ✅ | 文章标题 |
| `date` | ✅ | 发布日期 `YYYY-MM-DD`，影响排序与归档年份 |
| `updated` | 可省 | 最新更新日期 `YYYY-MM-DD`；距访客本地日期超过 7 天的文章头部会自动显示"内容可能过时"提示（天数实时计算），元信息行也会显示"更新于 …" |
| `description` | 建议 | 一句话摘要，列表页/搜索/RSS 展示 |
| `tags` | 可省 | 标签数组，自动聚合到标签页 |
| `draft` | 可省 | `true` = 构建时隐藏（草稿） |

已声明字段会做类型校验；必填缺失或类型错误会在 `npm run build` 时报错并指出位置。
Zod 默认会丢弃未声明字段，**字段名拼错不会报错**，只是被忽略——写完请对照字段表。
完整字段与写作约定见 [CONTENT.md](CONTENT.md)。

### 3.3 图片

图片放在文章自己的文件夹里，Markdown 中用相对路径：

```markdown
![图片说明](./images/cover.png)
```

支持 PNG / JPG / WebP / SVG，构建时自动压缩并加内容哈希。

> 建议：文件名（文件夹名和图片名）用英文或拼音，避免个别环境的中文路径编码问题。

### 3.4 草稿工作流

想法还没成型也先建文件夹，`draft: true`：

- `npm run dev` 时**仍然可见**，方便自己预览
- `npm run build` 时被隐藏，不会发布
- 写完把字段改成 `false` 即可发布

### 3.5 月便签

月便签是集中在月度页面里的短内容块，适合照片、随手记和不想写成完整文章的小片段。

在 `content/notes/` 下建文件夹，放 `index.md`（图片放同一文件夹）：

```
content/notes/
└── 2026-12-13-morning/
    ├── index.md
    └── coffee.jpg
```

```markdown
---
date: "2026-12-13T08:30:15+08:00"
title: 早晨          # 可省，不写就只显示日期时间
tags: [日常, 摄影]   # 可省，默认 [日常]
size: half           # half=半宽；full=整行，适合大图或多段文字
order: 0             # 可省，同一天内的顺序，越小越靠前
draft: false
---

今天把咖啡洒在键盘上了。![现场](./coffee.jpg)
```

- 快速创建：`npm run newnote -- "早晨" 2026-12-13-coffee --tags 日常,摄影`；默认写入当前时间到秒，标题可省，用 `--slug` 指定文件夹名
- 旧便签只写日期仍然兼容，会按日期显示；新便签显示到分秒
- 常用选项：`--date`（支持 `YYYY-MM-DD` 或完整日期时间）、`--tags`、`--size full`/`--full`、`--publish`；默认 `draft: true`
- `date` 决定便签归到哪个月，同月便签集中展示在 `/notes/YYYY-MM/`
- `/notes/` 按月列出所有便签；首页固定显示当前月的入口，按访客浏览器本地时间计算
- 桌面端两列自动排布，`size: full` 的便签跨整行；手机端单列
- 便签标签会和文章标签一起出现在 `/tags/`
- 当前月按访客浏览时的本地时间计算；跨月无需重新构建；当月无便签时首页显示 0 条空卡

### 3.6 插入 Bilibili 视频

文章和月便签正文都可以用一行特殊标记嵌入 Bilibili 视频：

```markdown
[[bilibili:BV1xx411c7mD]]
```

- 指定分 P：`[[bilibili:BV1xx411c7mD?p=2]]`
- av 号：`[[bilibili:av170001]]`
- 直接粘贴视频链接：`[[bilibili:https://www.bilibili.com/video/BV1xx411c7mD/?p=2]]`
- 播放器自动适配宽度和 16:9 比例；月便签里建议用 `size: full` 跨整行显示
- 默认静音；点击封面前可切换弹幕开关和静音开关，点击后按设置加载播放器
- 播放中的音量滑杆和实时弹幕开关在 B 站播放器自带控制条里（跨域 iframe 无法由页面直接控制内部音量和弹幕）；旁边有「B站打开」链接
- 支持 `BV` 号、`av` 号和 `bilibili.com/video/...` 链接；不支持 `b23.tv` 短链
- 标记写错时不会让构建失败，页面会保留原文并在构建终端输出警告

---

## 4. 标签

- 一篇文章的 frontmatter 里写 `tags: [随笔, 教程]` 即可，**不需要注册**
- 月便签同样参与标签聚合，写 `tags: [日常]` 即可；省略时默认就是 `日常`
- `/tags/` 页自动聚合所有标签和数量
- 建议规范：一篇文章 ≤ 3 个标签；能归入已有标签就不新建；用一年后自己还会搜的词

---

## 5. 搜索

- 网站任意页面按 **Ctrl + K**（Mac 为 ⌘ + K）或点右上角放大镜
- 支持标题、正文全文检索，`↑` `↓` 选结果，`Enter` 打开，`Esc` 关闭
- 索引在 `npm run build` 时生成——`npm run dev` 下提示"索引未找到"是正常的

---

## 5.5 彩蛋（给愿意探索的访客）

- **迷你终端**：任意页面按反引号 **`**，或点击左上角 logo 的 `$` 符号——quake 式下拉终端。
  命令：`help` / `neofetch` / `whoami` / `ls` / `cat <slug>`（看文章）/ `grep <关键词>`（复用 Pagefind 索引，输出「文章名: 匹配行」）/ `tree`（按年份画文章树）、`tree tags`（按标签）/ `history`（`history -c` 清空）/ `waifu` / `particles on|off` / `sudo`。
  交互：`Tab` 补全命令 / 文章 slug / 标签（参数位），`↑` `↓` 翻历史，历史存 `localStorage`（`tshell-history`），刷新不丢。文章索引由构建期路由 `src/pages/posts.json.ts` 生成。
- **季节粒子**：3-5 月飘樱花、11-1 月飘雪（自动按月份切换），尊重系统"减少动态效果"设置
- **「千万别点」按钮**：在作者社交链接下方，点击触发 5 秒粉色风暴。
- 页脚的「萌ICP备xxxx号」是二次元博客圈的趣味传统，指向 [moe.icu](https://moe.icu/)，不是真备案；编号在 `src/layouts/BaseLayout.astro` 的 `moe-line` 处修改

---

## 6. 评论（Twikoo）

### 开启三步

1. 部署 Twikoo 后端（推荐 [Vercel 一键部署](https://twikoo.js.org/quick-start.html)，免费）：
   - 访问 Twikoo 官网 → Vercel 部署按钮 → 登录 GitHub 授权 → 得到后端地址，如 `https://twikoo-xxx.vercel.app`
2. 地址填入 `src/site.config.ts`：
   ```ts
   export const TWIKOO_ENVID = 'https://twikoo-xxx.vercel.app';
   ```
3. 重新构建部署。文章页和月便签页底部自动出现评论区（月便签按月份独立线程）

### 上线后必做

- 在任意文章的评论区点**齿轮图标**，设置管理员密码（否则任何人都能进管理面板）
- 管理面板里开启反垃圾选项（内置过滤 / Akismet）
- 评论数据保存在 Twikoo 后端（Vercel 挂 MongoDB Atlas），与本博客仓库无关，迁移时单独备份

### 关闭评论

`TWIKOO_ENVID` 改回 `''` 即可，页面上不会留下任何痕迹。

---

## 7. 外观定制

### 7.1 配色

主题色集中在 `src/styles/global.css` 顶部：

- `:root { ... }` —— 深色主题（默认）
- `[data-theme='light'] { ... }` —— 浅色主题

常用变量：

| 变量 | 含义 |
|------|------|
| `--bg` | 页面背景 |
| `--fg` | 正文文字 |
| `--accent` | 强调色（链接、当前页、光标） |
| `--cyan` / `--amber` / `--red` | 少量点缀色 |

明暗主题分别修改对应变量。首页湖景跟随主题切换，桌面图是 `public/lake-day.png` 和 `public/lake-night.png`，手机图为同名的 `-mobile.png`。粉色风暴另有樱色调版本（`lake-pink-*.png`）。更换时建议沿用原图比例。**注意**：`--shiki-dark` 相关的代码高亮切换规则不要动（见 7.3）。

### 7.2 字体

`--font-mono`（等宽，用于站名、日期、代码）和 `--font-sans`（导航和正文）在 `global.css` 顶部，默认使用系统字体栈。作者签名使用随站点打包的 Caveat。

### 7.3 不要动的两处（防复发提示）

- `[data-theme='dark'] .astro-code span { color: var(--shiki-dark) ... }` —— 代码高亮明暗切换的核心，方向不能反
- 顶栏/页脚容器的 `max-width` 与 `@media` 回退 —— 与内容列对齐相关，改动需三处联动

### 7.4 每页布局速记

- 深色优先、右上有主题切换按钮，选择存 localStorage 并跟随系统默认
- 移动端：侧栏折叠为顶部资料卡、导航回退为紧凑排列、目录出现在正文上方

---

## 8. 部署上线

### Cloudflare Pages（推荐）

1. 把项目推到 GitHub
2. Cloudflare Dashboard → Workers & Pages → 创建 Pages → 连接仓库
3. 构建命令 `npm run build`，输出目录 `dist`
4. **环境变量设置 `NODE_VERSION` = `22`**（Astro 7 要求）
5. 保存即上线，之后 git push 自动发布

### GitHub Pages

1. 推送仓库，仓库 Settings → Pages → Source 选 **GitHub Actions**
2. `.github/workflows/deploy.yml` 已配好（Node 22），push 到 main 自动部署
3. 路径规则：
   - 仓库名为 `你的用户名.github.io` → 打开 workflow，**删除 `BASE_PATH` 那一行**
   - 其他仓库名 → 保持现状，自动使用 `/仓库名/` 子路径

### 域名与 SEO

- 部署平台设置 `SITE` 环境变量为你的正式域名（如 `https://blog.example.com`），影响 sitemap / robots.txt / RSS 里的绝对地址
- CF Pages 会自动应用 `public/_headers` 里的安全响应头；GitHub Pages 不支持自定义响应头

---

## 9. 部署前检查清单

- [ ] `site.config.ts` 无占位内容（作者、签名、社交链接、repo）
- [ ] 头像已替换
- [ ] 文章/便签内容已替换为真实内容（检查 `content/blog/` 与 `content/notes/`）
- [ ] `about` 页的自我介绍已修改（`src/pages/about.astro`）
- [ ] `SITE` 环境变量指向正式域名
- [ ] Node 构建环境 ≥ 22.22（GH Actions 已配 22；CF Pages 设 `NODE_VERSION=22`）
- [ ] Twikoo 管理员密码已设置、反垃圾已开启

---

## 10. 常见问题

**Q：`npm run dev` 下搜索没反应？**
正常。索引只在 `npm run build` 生成，用 `npm run build && npm run preview` 体验完整搜索。

**Q：评论区不出现？**
检查 `TWIKOO_ENVID` 是否已填、是否重新构建过；Twikoo 后端免费额度休眠时首次加载会慢几秒。

**Q：构建报 frontmatter 错误？**
报错信息会指出具体文件和字段，通常是 `date` 格式（文章要 `YYYY-MM-DD`；便签可写 `YYYY-MM-DD` 或带秒的日期时间）、必填字段缺失
或便签 `size` 不是 `half|full`。字段名拼错可能被静默忽略，请对照 [CONTENT.md](CONTENT.md)。

**Q：GitHub Actions 构建失败提示 Node 版本？**
确认 workflow 里 `node-version: 22`，且 `package.json` 的 `engines.node` 为 `>=22.22.0`。

**Q：换电脑 / 换人接手？**
克隆仓库 → `npm install` → 先读 [../AGENTS.md](../AGENTS.md) 和 [README.md](README.md)。
个性化配置在 `src/site.config.ts` 和 `content/`；长期决策与历史坑见 [PROJECT-MEMORY.md](PROJECT-MEMORY.md)。

**Q：想加新页面（如友链）？**
在 `src/pages/` 下新建 `.astro`，复制 `about.astro` 的结构即可；导航入口在 `src/layouts/BaseLayout.astro` 的 `<nav>` 里加一项。
