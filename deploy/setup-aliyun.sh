#!/usr/bin/env bash
# term.log — 阿里云轻量应用服务器初始化脚本
# 用法（在服务器上以 root 执行）：bash setup-aliyun.sh
# 作用：装 Node 22 + Nginx + git，建 /srv/term.log，装站点配置，放行 8080。
set -euo pipefail

APP_DIR=/srv/term.log
PORT=8080
say() { printf '\n\033[36m==> %s\033[0m\n' "$*"; }

[ "$(id -u)" -eq 0 ] || { echo "请用 root 执行：sudo bash $0"; exit 1; }

say "系统信息"
. /etc/os-release 2>/dev/null || true
echo "发行版: ${PRETTY_NAME:-unknown} / 架构: $(uname -m)"

# ---------- 1. 基础包 + Nginx + git ----------
say "安装 git / curl / Nginx"
if command -v apt-get >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates git tar xz-utils nginx
elif command -v dnf >/dev/null 2>&1; then
  dnf install -y -q curl ca-certificates git tar xz nginx
elif command -v yum >/dev/null 2>&1; then
  yum install -y -q curl ca-certificates git tar xz nginx
else
  echo "不认识的包管理器，请手动装 git / nginx / curl"; exit 1
fi

# ---------- 2. Node 22（走 npmmirror 二进制包，国内服务器比 NodeSource 快） ----------
need_node=1
if command -v node >/dev/null 2>&1; then
  cur="$(node -v | sed 's/^v//; s/\..*//')"
  [ "${cur:-0}" -ge 22 ] && need_node=0 && echo "已安装 Node $(node -v)，跳过"
fi
if [ "$need_node" -eq 1 ]; then
  say "安装 Node 22（npmmirror 二进制）"
  case "$(uname -m)" in
    x86_64|amd64) arch=linux-x64 ;;
    aarch64|arm64) arch=linux-arm64 ;;
    *) echo "不支持的架构: $(uname -m)"; exit 1 ;;
  esac
  base=https://registry.npmmirror.com/-/binary/node/latest-v22.x
  file="$(curl -fsSL "$base/SHASUMS256.txt" | awk -v a="$arch" '$2 ~ a"\.tar\.xz$" {print $2; exit}')"
  [ -n "$file" ] || { echo "拿不到 Node 22 包名"; exit 1; }
  curl -fsSL --retry 3 -o /tmp/node.tar.xz "$base/$file"
  tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1
  rm -f /tmp/node.tar.xz
  node -v && npm -v
fi
npm config set registry https://registry.npmmirror.com >/dev/null 2>&1 || true

# ---------- 3. 站点目录 ----------
say "准备站点目录 $APP_DIR"
mkdir -p "$APP_DIR"

# ---------- 4. Nginx 配置 ----------
say "安装 Nginx 站点配置"
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SELF_DIR/nginx-term-log.conf" ]; then
  cp "$SELF_DIR/nginx-term-log.conf" /etc/nginx/conf.d/term-log.conf
else
  echo "找不到 nginx-term-log.conf（应与本脚本同目录），跳过站点配置"
fi
nginx -t && systemctl enable --now nginx && systemctl reload nginx

# ---------- 5. SELinux（Alibaba Cloud Linux 默认 enforcing，不处理会 403） ----------
if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" = "Enforcing" ]; then
  say "SELinux 为 Enforcing，放行网站目录读取"
  chcon -R -t httpd_sys_content_t "$APP_DIR" || true
  setsebool -P httpd_can_network_connect 1 || true
fi

# ---------- 6. 本机防火墙 ----------
say "放行 $PORT/TCP"
if command -v ufw >/dev/null 2>&1 && ufw status | grep -qi active; then
  ufw allow "$PORT"/tcp || true
elif command -v firewall-cmd >/dev/null 2>&1 && firewall-cmd --state >/dev/null 2>&1; then
  firewall-cmd --permanent --add-port="$PORT"/tcp >/dev/null && firewall-cmd --reload
fi

cat <<EOF

初始化完成。接下来：
  1) 把代码放到 $APP_DIR（git clone 或本机 scp/rsync）
  2) cd $APP_DIR && npm ci && SITE=http://<公网IP>:$PORT npm run build
  3) curl -I http://127.0.0.1:$PORT  自测 200
  4) 阿里云控制台 → 轻量服务器 → 防火墙 → 添加规则：TCP $PORT

EOF
