# 构建与部署

> 约束与工作流先读 [`../AGENTS.md`](../AGENTS.md)；使用者的上线步骤见 [`USAGE.md`](USAGE.md)。

## 1. 环境

| 依赖 | 要求 | 说明 |
|---|---|---|
| Node.js | **≥ 22.22.0** | Astro 7 硬要求；`engines` 只警告不强制 |
| npm | ≥ 9.6.5 | 随 Node 附带 |
| 构建产物 | `dist/` | 纯静态，无服务端运行时 |

`npm ci` 需要 `package-lock.json` 与 `package.json` 同步。

## 2. 常用命令

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # astro build && pagefind --site dist
npm run preview   # 预览 dist，搜索可用
npm run newpost -- "标题" slug
```

- 默认不启动 `npm run dev` / `npm run preview`；构建与人工验收由用户本地做。
  若为验证启动，交付前必须停止，并确认没有残留进程/服务。
- `npm run build` 是唯一的构建门禁；没有测试/lint/typecheck 脚本。
- `astro build` 会做 Astro 模板/模块解析，但**不会**执行 TypeScript 类型检查。
- 需要类型检查时另行安装 `@astrojs/check` 并运行 `npx astro check`。

## 3. 构建流水线

```text
astro build
  ├─ 读取 content/blog + content/notes（Zod 校验）
  ├─ 过滤 draft
  ├─ getStaticPaths 生成路由
  ├─ Markdown → HTML（Shiki 双主题）
  └─ dist/

pagefind --site dist
  └─ dist/pagefind/（客户端搜索索引）
```

- 构建页数会随文章/便签/标签增长。
- `dist/` 与 `.astro/` 已 gitignore。
- `content/notes/` 为空时会出现 glob-loader warning，构建仍成功。

## 4. 环境变量

| 变量 | 默认 | 作用 |
|---|---|---|
| `SITE` | `https://example.com` | 站点绝对地址；影响 sitemap、robots.txt、RSS |
| `BASE_PATH` | `/` | 子路径部署前缀；所有站内链接通过 `withBase()` 拼接 |

示例：

```bash
# 本地 / 根路径
npm run build

# GitHub Pages 项目仓库（/repo/ 子路径）
SITE=https://user.github.io BASE_PATH=/repo npm run build

# GitHub Pages 用户主站（根路径）
SITE=https://user.github.io npm run build

# Cloudflare Pages / 自定义域名
SITE=https://blog.example.com npm run build
```

忘记设置 `SITE` 时构建仍成功，但 sitemap/RSS 里是 `https://example.com`。
使用端口部署时 `SITE` 要带端口（如 `http://1.2.3.4:8080`），且不要设置 `BASE_PATH`。

## 5. 部署

### GitHub Pages

`.github/workflows/deploy.yml`：

- push `main` 或手动触发。
- Node 22、`npm ci`、`npm run build`。
- 自动设置：
  - `SITE=https://<owner>.github.io`
  - `BASE_PATH=/<repo>`
- 上传 `dist/` 并部署。

路径规则：

- 仓库名 `<user>.github.io`：删除 workflow 里的 `BASE_PATH`。
- 其他仓库名：保持 `BASE_PATH`，站点在 `/<repo>/` 子路径。

GitHub Pages 不支持 `public/_headers` 的自定义响应头；需要安全头时用 Cloudflare 代理/迁移。

### Cloudflare Pages

1. 连接仓库或上传 `dist/`。
2. 构建命令：`npm run build`。
3. 输出目录：`dist`。
4. 环境变量：`NODE_VERSION=22`。
5. 绑定自定义域名时设置 `SITE=https://你的域名`。

Cloudflare Pages 会自动应用 `public/_headers`。

### 其他静态服务器

需要支持目录式静态文件：

```text
try_files $uri $uri/ $uri/index.html $uri.html =404;
```

否则 `/posts/<slug>/` 这类路径会 404。

## 6. 安全响应头

`public/_headers` 当前包含：

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`

只对 Cloudflare Pages 生效。GitHub Pages 无自定义响应头。

## 7. 安全基线

- 评论 `envId` 通过 `data-env-id` 属性传递，Astro 自动转义；不要拼接到内联脚本字符串。
- Twikoo 前端版本锁在 `Comments.astro` 的 `TWIKOO_VERSION`，当前 **2.0.13**；
  必须与后端主版本一致。
- 上线后在评论区齿轮设置管理员密码，并开启反垃圾。
- 外部链接使用 `rel="noopener"`。
- Pagefind 摘要来自构建期自写 Markdown，无用户注入面。
- 不要在仓库提交 `.env`、密钥、评论后端管理密码。

## 8. 上线检查清单

- [ ] `src/site.config.ts` 无占位作者/签名/社交链接/repo。
- [ ] 头像已替换（`public/avatar.jpg`）。
- [ ] 文章、便签内容已替换为真实内容。
- [ ] `about.astro` 自我介绍已修改。
- [ ] `SITE` 指向正式域名。
- [ ] 子路径部署已设置 `BASE_PATH`；主站/自定义域名未误设。
- [ ] Node 构建环境 ≥ 22.22（GH Actions 22；CF `NODE_VERSION=22`）。
- [ ] Twikoo 后端可用、前端/后端版本一致、管理员密码已设置。
- [ ] `public/_headers` 在支持自定义头的平台上生效。
- [ ] 构建后检查 `/`、`/posts/<slug>/`、`/notes/`、`/tags/`、`/rss.xml`、`/robots.txt`。

## 9. 排障

| 现象 | 原因 | 处理 |
|---|---|---|
| `Node.js vX is not supported by Astro` | Node < 22.22 | 升级 Node；CI 设 22 |
| `npm ci` 失败 | lockfile 与 package.json 不同步 | 本地 `npm install` 后提交 lockfile |
| 搜索无结果（dev） | Pagefind 索引只在 build 生成 | `npm run build && npm run preview` |
| 搜索无结果（线上） | 未执行 Pagefind 或路径错误 | 检查 `dist/pagefind/` 与 `BASE_PATH` |
| `[glob-loader] No files found ... content\notes` | 便签集合为空 | 正常警告；写第一条便签或忽略 |
| 静态服务器上文章 404 | 不支持目录索引 | 配置 `try_files` / 目录默认页 |
| sitemap/RSS 是 example.com | 未设置 `SITE` | 构建时设置 `SITE` 并重新部署 |
| Cloudflare 子路径资源 404 | 未设置 `BASE_PATH` | 设置 `BASE_PATH=/repo` |
| GitHub Pages 自定义域名异常 | 仍设置 `BASE_PATH` | 删除 `BASE_PATH` |
| 评论区不出现 | envId 未填/未重新构建/后端休眠 | 检查配置并重新 build；等后端唤醒 |
| 评论管理面板样式错乱 | 前后端 Twikoo 主版本不一致 | 统一到 2.0.13 或后端对应版本 |
| 类型错误未被构建发现 | 无 `astro check` | 安装 `@astrojs/check` 后单独运行 |

## 10. 已移除的部署方式

2026-12-13 用户要求删除阿里云 Nginx 部署配置：

- `deploy/nginx-term-log.conf`
- `deploy/setup-aliyun.sh`
- `docs/DEPLOY-ALIYUN.md`

仓库不再维护该方案。除非用户明确要求，否则不要恢复这些文件或重新引入服务器构建流程。
