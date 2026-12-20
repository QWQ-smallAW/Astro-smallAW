// 将 Markdown 正文中的 [[bilibili:目标]] 转为响应式 16:9 bilibili 播放壳：
// 点击封面后由 BiliEmbed.astro 按弹幕/静音开关加载播放器 iframe（默认静音）。
// 支持：
//   [[bilibili:BV1xx411c7mD]]
//   [[bilibili:BV1xx411c7mD?p=2]]
//   [[bilibili:av170001]]
//   [[bilibili:https://www.bilibili.com/video/BV1xx411c7mD/?p=2]]
// 解析失败时保留原文并输出构建警告，不中断构建。

const TOKEN_RE = /\[\[bilibili:([^\]\s]+)\]\]/gi;
const BV_RE = /^BV[0-9A-Za-z]{10}$/;
const AV_RE = /^av(\d+)$/i;
const SKIP_TAGS = new Set(['code', 'pre', 'script', 'style']);

function parsePage(value) {
  if (value == null || value === '') return 1;
  if (!/^\d+$/.test(String(value))) return null;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : null;
}

export function parseBilibili(raw) {
  const input = raw.trim();
  let kind = null;
  let id = null;
  let pageParam = null;

  if (
    /^(https?:)?\/\//i.test(input) ||
    /(^|\.)bilibili\.com\//i.test(input) ||
    /^b23\.tv\//i.test(input)
  ) {
    let url;
    try {
      const normalized = input.startsWith('//')
        ? `https:${input}`
        : /^https?:/i.test(input)
          ? input
          : `https://${input}`;
      url = new URL(normalized);
    } catch {
      return null;
    }
    // 只接受 bilibili 主站视频链接；b23.tv 短链需要联网解析，构建期不处理
    if (!/(^|\.)bilibili\.com$/i.test(url.hostname)) return null;
    const match = url.pathname.match(/\/video\/(BV[0-9A-Za-z]{10}|av\d+)(?:\/|$)/i);
    if (!match) return null;
    const videoId = match[1];
    if (/^av/i.test(videoId)) {
      kind = 'aid';
      id = videoId.slice(2);
    } else {
      kind = 'bvid';
      id = `BV${videoId.slice(2)}`;
      if (!BV_RE.test(id)) return null;
    }
    pageParam = url.searchParams.get('p');
  } else {
    const queryIndex = input.indexOf('?');
    const base = queryIndex === -1 ? input : input.slice(0, queryIndex);
    const query = queryIndex === -1 ? '' : input.slice(queryIndex + 1);
    pageParam = new URLSearchParams(query).get('p');
    if (AV_RE.test(base)) {
      kind = 'aid';
      id = AV_RE.exec(base)[1];
    } else if (/^bv[0-9A-Za-z]{10}$/i.test(base)) {
      kind = 'bvid';
      id = `BV${base.slice(2)}`;
      if (!BV_RE.test(id)) return null;
    } else {
      return null;
    }
  }

  const page = parsePage(pageParam);
  if (page === null) return null;

  const params = new URLSearchParams();
  if (kind === 'bvid') params.set('bvid', id);
  else params.set('aid', id);
  params.set('page', String(page));

  const label = kind === 'bvid' ? id : `av${id}`;
  return {
    src: `https://player.bilibili.com/player.html?${params.toString()}`,
    watch: `https://www.bilibili.com/video/${label}${page > 1 ? `?p=${page}` : ''}`,
    label,
    page,
  };
}

function el(tagName, properties, children = []) {
  return { type: 'element', tagName, properties, children };
}

function text(value) {
  return { type: 'text', value };
}

function embedElement(info) {
  const suffix = info.page > 1 ? ` · P${info.page}` : '';
  const title = `bilibili 视频 ${info.label}${info.page > 1 ? ` 第 ${info.page} P` : ''}`;

  return el(
    'span',
    {
      className: ['bili-embed'],
      'data-bili-embed': '',
      'data-bili-src': info.src,
      'data-bili-title': title,
    },
    [
      el('span', { className: ['bili-stage'], 'data-bili-stage': '' }, [
        el(
          'button',
          {
            type: 'button',
            className: ['bili-cover'],
            'data-bili-play': '',
          },
          [
            el('span', { className: ['bili-cover-tag'] }, [text('bilibili')]),
            el('span', { className: ['bili-cover-meta'] }, [text(`${info.label}${suffix}`)]),
            el('span', { className: ['bili-play'] }, [text('▶ 点击播放')]),
            el('span', { className: ['bili-cover-hint'] }, [text('默认静音')]),
          ]
        ),
        el('noscript', {}, [
          el(
            'a',
            {
              className: ['bili-noscript'],
              href: info.watch,
              target: '_blank',
              rel: 'noopener',
            },
            [text('在 B 站观看视频')]
          ),
        ]),
      ]),
      el('span', { className: ['bili-bar'] }, [
        el('span', { className: ['bili-pre'] }, [
          el(
            'button',
            {
              type: 'button',
              className: ['bili-toggle'],
              'data-bili-toggle': 'danmaku',
              ariaPressed: 'true',
            },
            [text('弹幕：开')]
          ),
          el(
            'button',
            {
              type: 'button',
              className: ['bili-toggle'],
              'data-bili-toggle': 'muted',
              ariaPressed: 'true',
            },
            [text('静音：开')]
          ),
        ]),
        el('span', { className: ['bili-hint'] }, [text('音量 / 弹幕可在播放器内调节')]),
        el(
          'a',
          {
            className: ['bili-link'],
            href: info.watch,
            target: '_blank',
            rel: 'noopener',
          },
          [text('B站打开 ↗')]
        ),
      ]),
    ]
  );
}

function isInSkippedElement(node, ctx) {
  let current = node;
  for (;;) {
    const parent = ctx.parent(current);
    if (!parent) return false;
    if (parent.type === 'element' && SKIP_TAGS.has(parent.tagName)) return true;
    current = parent;
  }
}

// GFM 会把 [[bilibili:https://...]] 里的 URL 自动变成链接节点，
// 先在 mdast 阶段把 "文本前缀 + link + 文本后缀" 还原成一个完整文本标记，
// 再交给 hast 插件统一替换成 iframe。按容器批量处理，避免同一段里
// 多个链接共用同一个文本节点时互相覆盖。
function unwrapAutolinks(container, ctx) {
  const children = container.children;
  if (!Array.isArray(children) || children.length < 3) return;

  const trims = new Map(); // 每个文本节点只改一次：{ head, tail }
  const linkReplacements = new Map();
  for (let i = 1; i < children.length - 1; i++) {
    const child = children[i];
    if (child.type !== 'link') continue;
    const prev = children[i - 1];
    const next = children[i + 1];
    if (prev.type !== 'text' || next.type !== 'text') continue;
    const prefix = prev.value.match(/\[\[bilibili:$/i);
    if (!prefix || !next.value.startsWith(']]')) continue;

    const prevTrim = trims.get(prev) ?? { head: 0, tail: 0 };
    prevTrim.tail = prefix[0].length;
    trims.set(prev, prevTrim);
    const nextTrim = trims.get(next) ?? { head: 0, tail: 0 };
    nextTrim.head = 2;
    trims.set(next, nextTrim);
    linkReplacements.set(child, { type: 'text', value: `[[bilibili:${child.url}]]` });
  }
  if (linkReplacements.size === 0) return;

  for (const [text, trim] of trims) {
    if (trim.head + trim.tail > text.value.length) continue;
    const value = text.value.slice(trim.head, text.value.length - trim.tail);
    if (value) ctx.replaceNode(text, { type: 'text', value });
    else ctx.removeNode(text);
  }
  for (const [link, replacement] of linkReplacements) {
    ctx.replaceNode(link, replacement);
  }
}

const unwrapVisitor = (node, ctx) => unwrapAutolinks(node, ctx);

export const bilibiliMdastPlugin = {
  name: 'bilibili-embed-unwrap-autolink',
  paragraph: unwrapVisitor,
  heading: unwrapVisitor,
  strong: unwrapVisitor,
  emphasis: unwrapVisitor,
  delete: unwrapVisitor,
  tableCell: unwrapVisitor,
};

export default {
  name: 'bilibili-embed',
  text(node, ctx) {
    if (!/\[\[bilibili:/i.test(node.value)) return;
    if (isInSkippedElement(node, ctx)) return;

    const out = [];
    const re = new RegExp(TOKEN_RE.source, 'gi');
    let last = 0;
    let match;
    while ((match = re.exec(node.value))) {
      if (match.index > last) out.push({ type: 'text', value: node.value.slice(last, match.index) });
      const info = parseBilibili(match[1]);
      if (info) {
        out.push(embedElement(info));
      } else {
        console.warn(`[bilibili-embed] 无法解析嵌入标记：${match[0]}（已按原文保留）`);
        out.push({ type: 'text', value: match[0] });
      }
      last = re.lastIndex;
    }
    if (last < node.value.length) out.push({ type: 'text', value: node.value.slice(last) });
    if (out.length > 0) ctx.replaceNode(node, out);
  },
};
