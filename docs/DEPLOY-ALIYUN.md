# 部署到阿里云轻量应用服务器（IP + 端口，无域名）

面向"暂时不备案、先用 IP 访问"的场景：Nginx 监听 **8080**，`dist/` 直接托管，服务器上完成构建。

## 0. 前置条件

| 项 | 要求 |
|---|---|
| 服务器 | 阿里云轻量应用服务器，1 核 2 GB 起（构建 Astro + Pagefind 峰值约 600 MB） |
| 镜像 | Ubuntu 22.04 / 24.04，或 Alibaba Cloud Linux 3 |
| 端口 | 控制台防火墙放行 **8080/TCP**（默认只开 22/80/443） |
| Node | 脚本自动装 v22（要求 ≥ 22.22，低于此版本构建会警告） |

## 1. 服务器初始化

把仓库里的 `deploy/` 整个目录传到服务器，然后：

```bash
scp -r deploy root@<IP>:/root/
ssh root@<IP> 'bash /root/deploy/setup-aliyun.sh'
```

脚本做的事：装 git / Nginx / Node 22（npmmirror 二进制，国内快）→ 建 `/srv/term.log` → 写入 `/etc/nginx/conf.d/term-log.conf` → 处理 SELinux 与 ufw/firewalld → 放行 8080。

## 2. 放代码并构建

服务器直连 GitHub 常常很慢，两条路选一条：

**A. 服务器上 clone（GitHub 通畅时）**

```bash
cd /srv/term.log && git clone https://github.com/QWQ-smallAW/Astro-smallAW.git .
npm ci && SITE=http://<IP>:8080 npm run build
```

**B. 本机推上去（推荐，绕开 GitHub 与代理）**

```bash
rsync -avz --delete --exclude node_modules --exclude dist --exclude .git ./ root@<IP>:/srv/term.log/
ssh root@<IP> 'cd /srv/term.log && npm ci && SITE=http://<IP>:8080 npm run build && systemctl reload nginx'
```

> `SITE` 必须传 **带端口**的完整地址，否则 RSS / Sitemap / robots.txt 里会写成默认的 example.com。
> `BASE_PATH` 不要设置——走端口不是子路径，保持 `/`。

## 3. 验收

```bash
ssh root@<IP> 'curl -sI http://127.0.0.1:8080 | head -1'
curl -sI http://<IP>:8080 | head -1
```

浏览器打开 `http://<IP>:8080`，检查首页、`/archive/`、`/tags/`、一篇文章、`Ctrl+K` 搜索（Pagefind 索引已随构建生成）、`/rss.xml`。

## 4. 之后每次更新

```bash
rsync -avz --delete --exclude node_modules --exclude dist --exclude .git ./ root@<IP>:/srv/term.log/
ssh root@<IP> 'cd /srv/term.log && npm ci && SITE=http://<IP>:8080 npm run build && systemctl reload nginx'
```

只有 `content/` 变更时不必 `npm ci`，直接 `npm run build` 即可。

## 5. 以后上域名 + HTTPS

1. 域名备案通过 → 解析 A 记录到服务器 IP。
2. `deploy/nginx-term-log.conf` 里 `listen 8080` 改为 `listen 80`，`server_name _` 改为正式域名。
3. 用 certbot 签证书：`apt install certbot python3-certbot-nginx && certbot --nginx -d 你的域名`（自动改成 443 + HTTP 跳转）。
4. 重新构建时把 `SITE` 换成 `https://你的域名`，并配置为 `pagefind` 无关的构建参数 —— 目前项目里 `SITE` / `BASE_PATH` 都只在构建期读取。
5. 阿里云安全组/防火墙放开 80、443，关闭 8080。

## 6. 常见问题

- **8080 打不开**：先 `curl 127.0.0.1:8080` 确认 Nginx 正常，再查控制台防火墙规则（轻量服务器是"防火墙"页签，不是普通安全组）。
- **403 Forbidden**：Alibaba Cloud Linux 的 SELinux；重跑 `chcon -R -t httpd_sys_content_t /srv/term.log`。
- **直接访问 404、带斜杠才通**：`try_files` 已同时匹配 `$uri/` 与 `$uri.html`；若改过 nginx 配置记得 `nginx -t && systemctl reload nginx`。
- **搜索框没结果**：`pagefind --site dist` 必须在 `astro build` 之后执行，项目 `npm run build` 已串好，别手动只跑 astro。
- **内存不足 OOM**：加 2 GB swap（`fallocate -l 2G /swapfile && mkswap /swapfile && swapon /swapfile`）。
