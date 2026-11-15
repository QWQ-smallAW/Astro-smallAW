# 部署到阿里云轻量应用服务器（IP + 8080 端口）

实测环境（2026-11-15 部署验证）：

| 项 | 值 |
|---|---|
| 实例 | 宝塔Linux面板-yjkx · 通用型 2 vCPU / 1 GiB / 30 GiB ESSD |
| 公网 IP | 47.93.197.204（私网 172.24.57.32） |
| 镜像 | 宝塔 Linux 面板 阿里云专享版 11.1.0 ← 关键，见"踩坑记录" |
| 系统 | Alibaba Cloud Linux 3.2104（OpenAnolis），x86_64，SELinux Disabled |
| 已装 | Nginx（nginx.org 源，**系统仓库被 exclude**）、Node v22.23.5、git |
| 站点根 | `/srv/term.log`，产物 `dist/` |
| 端口 | Nginx 监听 **8080**；22/8888 之外的所有端口在阿里云控制台防火墙默认关闭 |

## 1. 初始化服务器

```bash
# 本机（Windows）上传脚本
scp -r deploy root@47.93.197.204:/root/
ssh root@47.93.197.204 'bash /root/deploy/setup-aliyun.sh'
```

脚本做的事：装 git/curl → 装 Nginx（自动处理宝塔的 dnf exclude 与 nginx.org 源）→ 装 Node 22（npmmirror 二进制，选 ≥22.22 的最高版本）→ 不足 512 MB 时建 2 GB swap → 建 `/srv/term.log` → 写 `/etc/nginx/conf.d/term-log.conf` → `nginx -t` + 启动 → 处理 SELinux → 放行本机 8080。

## 2. 上传代码并构建

服务器直连 GitHub 慢，**用 tar 包推**（实测 1.1 MB，10 秒内传完）：

```bash
# 本机：打包（排除依赖与产物）
tar -czf term-log.tar.gz --exclude=node_modules --exclude=dist --exclude=.git --exclude=.astro -C /path/to/test1 .

scp term-log.tar.gz root@47.93.197.204:/root/

# 服务器：解压 + 构建
ssh root@47.93.197.204
rm -rf /srv/term.log/* && tar -xzf /root/term-log.tar.gz -C /srv/term.log
cd /srv/term.log
npm ci
SITE=http://47.93.197.204:8080 npm run build   # astro build && pagefind --site dist
systemctl reload nginx
```

> `SITE` 必须带端口写成完整地址，否则 RSS / Sitemap 里是 `https://example.com`。
> `BASE_PATH` **不要设置**：走端口不是子路径。
> 构建耗时：首次 `npm ci` 约 2–3 分钟，`npm run build` 约 40–90 秒（1 GiB 内存 + swap）。

## 3. 阿里云控制台放行 8080（必须手动）

轻量应用服务器 → 你的实例 → **防火墙** → 添加规则：

| 应用类型 | 协议 | 端口 | 说明 |
|---|---|---|---|
| 自定义 | TCP | 8080 | term.log |

不放行时，服务器内 `curl 127.0.0.1:8080` 正常，但公网访问超时（实测 8080/8888 均被拦，只有 22 通）。

## 4. 验收

```bash
ssh root@47.93.197.204 'curl -sI http://127.0.0.1:8080 | head -1'
curl -sI http://47.93.197.204:8080/ | head -1     # 本机
```

浏览器检查：首页提示符显示 `smallAW@blog:~$ whoami`、`/archive/`、`/tags/`、任选一篇文章、`Ctrl+K` 搜索、`/rss.xml`、`/robots.txt`（应为 `http://47.93.197.204:8080/sitemap-index.xml`）。

## 5. 以后更新（内容或代码）

```bash
tar -czf term-log.tar.gz --exclude=node_modules --exclude=dist --exclude=.git --exclude=.astro -C /path/to/test1 .
scp term-log.tar.gz root@47.93.197.204:/root/
ssh root@47.93.197.204 'rm -rf /srv/term.log/* && tar -xzf /root/term-log.tar.gz -C /srv/term.log && cd /srv/term.log && npm ci && SITE=http://47.93.197.204:8080 npm run build && systemctl reload nginx'
```

只改 `content/` 时不必 `npm ci`，直接 `npm run build`。

## 6. 以后接域名 + HTTPS

1. 域名备案通过 → A 记录指向 47.93.197.204。
2. `deploy/nginx-term-log.conf`：`listen 8080` → `listen 80`，`server_name _` → 正式域名。
3. `dnf install -y certbot python3-certbot-nginx && certbot --nginx -d 你的域名`（自动改 443 + 跳转）。
4. 构建时把 `SITE` 换成 `https://你的域名`。
5. 控制台防火墙再放行 80 / 443，可关掉 8080。

## 7. 踩坑记录（都已在脚本里修掉）

| 现象 | 根因 | 处理 |
|---|---|---|
| `dnf install nginx` → `Unable to find a match` | ① 宝塔镜像在 `/etc/dnf/dnf.conf` 写死 `exclude=httpd nginx php mysql ...`（保护面板自管软件）；② alinux3/epel 源里确实没有可装的 nginx | 加 nginx.org 官方源 + `--disableexcludes=all` |
| `dnf install nginx` → `All matches were filtered out by exclude filtering` | 同上第 ① 条 | 同上 |
| 装到 Node v22.20.0，构建报 `Node.js v22.20.0 is not supported by Astro!` | npmmirror 的 `latest-v22.x` 目录停在 22.20；Astro 7 硬要求 **≥22.22.0** | 从镜像目录列表里取最高的 v22.x（实测 v22.23.5） |
| 构建被 OOM 杀 / 极慢 | 1 GiB 内存跑 astro + pagefind | 加 2 GB swap（脚本自动） |
| 静态站 403 | SELinux（本机为 Disabled，其他镜像可能 Enforcing） | 脚本里 `chcon -R -t httpd_sys_content_t` |
| `/posts/xxx` 404 | Astro `trailingSlash: 'ignore'` 产出目录式文件 | `try_files $uri $uri/ $uri/index.html $uri.html =404` |
| 装了面板但没 Nginx | 宝塔镜像只装面板本体，Web 服务要在面板里"软件商店"装 | 本方案不用面板的 Nginx，直接用系统 Nginx（面板仍可在 8888 正常使用） |

## 8. 关于宝塔面板

- 面板端口 8888 在阿里云防火墙上默认也是关的，需要用时在控制台单独放行。
- 本方案不修改面板任何设置，面板"网站"列表里不会出现这个站（它是系统 Nginx 的独立 vhost）。
- 若以后想在面板里管理这个站，可以在面板"网站 → 添加站点"里指向 `/srv/term.log/dist`，然后删掉 `/etc/nginx/conf.d/term-log.conf` 避免 8080 冲突。
