#!/usr/bin/env bash
# term.log — 阿里云服务器初始化脚本（实测环境：Alibaba Cloud Linux 3 + 宝塔镜像）
# 用法：把本文件与 nginx-term-log.conf 放在同一目录，root 执行 bash setup-aliyun.sh
# 作用：装 Nginx / git / Node 22(>=22.22) + 2G swap，建 /srv/term.log，装站点配置，放行 8080。
set -euo pipefail

APP_DIR=/srv/term.log
PORT=8080
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
say() { printf '\n\033[36m==> %s\033[0m\n' "$*"; }

[ "$(id -u)" -eq 0 ] || { echo "请用 root 执行：sudo bash $0"; exit 1; }

say "系统信息"
. /etc/os-release 2>/dev/null || true
echo "发行版: ${PRETTY_NAME:-unknown} / 架构: $(uname -m) / 内存: $(free -m | awk '/^Mem:/{print $2}') MB"

# ---------- 1. 基础包 + Nginx + git ----------
say "安装 git / curl / Nginx"
if command -v apt-get >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates git tar xz-utils nginx
elif command -v dnf >/dev/null 2>&1; then
  dnf install -y -q curl ca-certificates git tar xz
  # 坑 1：宝塔镜像在 /etc/dnf/dnf.conf 写死 exclude=httpd nginx php mysql，必须显式绕过
  # 坑 2：Alibaba Cloud Linux 3 的 alinux/epel 源里没有可安装的 nginx，需要官方源
  if ! dnf install -y -q --disableexcludes=all nginx; then
    cat > /etc/yum.repos.d/nginx-org.repo <<'REPO'
[nginx-org]
name=nginx.org OSS repo
baseurl=http://nginx.org/packages/centos/8/$basearch/
gpgcheck=0
enabled=1
module_hotfixes=true
REPO
    dnf install -y -q --disableexcludes=all nginx
  fi
elif command -v yum >/dev/null 2>&1; then
  yum install -y -q curl ca-certificates git tar xz
  yum install -y -q --disableexcludes=all nginx
else
  echo "不认识的包管理器，请手动装 git / nginx / curl"; exit 1
fi

# ---------- 2. Node 22（Astro 7 硬要求 >= 22.22.0） ----------
need_node=1
if command -v node >/dev/null 2>&1; then
  v="$(node -v | sed 's/^v//')"
  if [ "$(printf '%s\n22.22.0\n' "$v" | sort -V | head -1)" = "22.22.0" ]; then
    need_node=0 && echo "已安装 Node v$v（>=22.22.0），跳过"
  else
    echo "现有 Node v$v 低于 22.22.0，升级"
  fi
fi
if [ "$need_node" -eq 1 ]; then
  say "安装 Node 22（npmmirror 二进制，比 NodeSource 快）"
  case "$(uname -m)" in
    x86_64|amd64) arch=linux-x64 ;;
    aarch64|arm64) arch=linux-arm64 ;;
    *) echo "不支持的架构: $(uname -m)"; exit 1 ;;
  esac
  base=https://registry.npmmirror.com/-/binary/node
  # 不要用 latest-v22.x 目录：镜像上的该目录可能停在 22.20 这种低于 Astro 要求的版本
  ver="$(curl -fsSL "$base/" | grep -oE 'v22\.[0-9]+\.[0-9]+' | sort -uV | tail -1)"
  [ -n "$ver" ] || { echo "拿不到 Node 22 版本列表"; exit 1; }
  echo "选用 Node $ver ($arch)"
  curl -fsSL --retry 3 -o /tmp/node.tar.xz "$base/$ver/node-$ver-$arch.tar.xz"
  tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1
  rm -f /tmp/node.tar.xz
  node -v && npm -v
fi
npm config set registry https://registry.npmmirror.com >/dev/null 2>&1 || true

# ---------- 3. swap（1 GiB 内存构建 Astro+Pagefind 会 OOM） ----------
if [ "$(free -m | awk '/^Swap:/ {print $2}')" -lt 512 ]; then
  say "创建 2 GB swap"
  if [ ! -f /swapfile ]; then
    fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile 2>/dev/null || true
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  free -m | grep -i swap
else
  echo "已有 swap，跳过"
fi

# ---------- 4. 站点目录 + Nginx 配置 ----------
say "准备站点目录 $APP_DIR"
mkdir -p "$APP_DIR"

say "安装 Nginx 站点配置"
if [ -f "$SELF_DIR/nginx-term-log.conf" ]; then
  cp "$SELF_DIR/nginx-term-log.conf" /etc/nginx/conf.d/term-log.conf
else
  echo "找不到 nginx-term-log.conf（应与本脚本同目录）"; exit 1
fi
nginx -t
systemctl enable --now nginx
systemctl reload nginx

# ---------- 5. SELinux（Alibaba Cloud Linux 默认 enforcing，不处理会 403） ----------
if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" = "Enforcing" ]; then
  say "SELinux 为 Enforcing，放行网站目录读取"
  chcon -R -t httpd_sys_content_t "$APP_DIR" || true
  setsebool -P httpd_can_network_connect 1 || true
fi

# ---------- 6. 本机防火墙（阿里云轻量还有一层控制台"防火墙"，脚本管不到） ----------
say "放行 $PORT/TCP"
if command -v ufw >/dev/null 2>&1 && ufw status | grep -qi active; then
  ufw allow "$PORT"/tcp || true
fi
if command -v firewall-cmd >/dev/null 2>&1 && firewall-cmd --state >/dev/null 2>&1; then
  firewall-cmd --permanent --add-port="$PORT"/tcp >/dev/null && firewall-cmd --reload
fi
echo "（阿里云控制台 → 轻量服务器 → 防火墙 仍需手动放行 TCP $PORT）"

cat <<EOF

初始化完成。接下来：
  1) 上传代码到 $APP_DIR（tar 包解压即可，见 docs/DEPLOY-ALIYUN.md）
  2) cd $APP_DIR && npm ci && SITE=http://<公网IP>:$PORT npm run build
  3) curl -I http://127.0.0.1:$PORT
  4) 控制台防火墙放行 TCP $PORT 后即可公网访问

EOF
