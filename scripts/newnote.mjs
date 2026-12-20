#!/usr/bin/env node
// 自动创建月便签：content/notes/<slug>/index.md + 补全 frontmatter
// 用法：
//   npm run newnote -- "标题" [slug] [选项]
//   npm run newnote -- --slug <slug> [选项]
//   - 标题可省略；省略时页面只显示日期时间，但必须用 --slug 指定文件夹名
//   - 新便签默认写入当前时间（精确到秒）；旧便签只有日期仍兼容
//   - slug 规范：小写字母/数字/连字符（站内约定，图片文件名也用英文）

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';

function printUsage() {
  console.log(`用法:
  npm run newnote -- "标题" [slug] [选项]
  npm run newnote -- --slug <slug> [选项]

选项:
  --date <datetime>   默认当前时间（精确到秒）；支持 YYYY-MM-DD、
                      YYYY-MM-DDTHH:mm:ss、YYYY-MM-DD HH:mm:ss，可带 +08:00
  --tags a,b          标签，默认 日常（支持中文逗号）
  --size half|full    默认 half；full 跨整行
  --full              等价于 --size full
  --order N           同一天内的排序，越小越靠前，默认 0
  --publish           直接发布（draft: false）
  --slug <slug>       标题省略时指定文件夹名
  -h, --help          显示帮助

示例:
  npm run newnote -- "早晨" 2026-12-13-coffee --tags 日常,摄影
  npm run newnote -- --slug 2026-12-13-coffee --date "2026-12-13 08:30:00" --publish
  npm run newnote -- "周末" weekend --size full

只写日期时按当天 00:00:00 写入；新便签建议直接使用默认当前时间。
`);
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function slugify(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const pad = (n) => String(n).padStart(2, '0');

function localOffset(date = new Date()) {
  const minutes = -date.getTimezoneOffset();
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

function localDateTime(now = new Date()) {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return `${date}T${time}${localOffset(now)}`;
}

function calendarDateValid(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** 接受 YYYY-MM-DD 或带时间的写法，统一规范为带秒和时区的 ISO 字符串 */
function normalizeDateInput(value) {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?(?:(Z)|([+-])(\d{2}):?(\d{2}))?$/.exec(
      value.trim()
    );
  if (!match) return null;

  const [, ys, ms, ds, hs, mins, ss, zulu, sign, tzH, tzM] = match;
  const year = Number(ys);
  const month = Number(ms);
  const day = Number(ds);
  if (!calendarDateValid(year, month, day)) return null;

  // 只写日期：按当天 00:00:00 写入，新便签也保证精确到秒
  if (hs === undefined) {
    if (zulu || sign) return null;
    const local = new Date(year, month - 1, day, 0, 0, 0);
    return `${ys}-${ms}-${ds}T00:00:00${localOffset(local)}`;
  }

  const hour = Number(hs);
  const minute = Number(mins);
  const second = ss === undefined ? 0 : Number(ss);
  if (hour > 23 || minute > 59 || second > 59) return null;

  const dateTime = `${ys}-${ms}-${ds}T${pad(hour)}:${pad(minute)}:${pad(second)}`;

  if (zulu) return `${dateTime}Z`;

  if (sign) {
    if (Number(tzH) > 23 || Number(tzM) > 59) return null;
    return `${dateTime}${sign}${tzH}:${tzM}`;
  }

  const local = new Date(year, month - 1, day, hour, minute, second);
  return `${dateTime}${localOffset(local)}`;
}

let parsed;
try {
  parsed = parseArgs({
    options: {
      date: { type: 'string' },
      tags: { type: 'string' },
      size: { type: 'string' },
      full: { type: 'boolean' },
      order: { type: 'string' },
      publish: { type: 'boolean' },
      slug: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: true,
  });
} catch (error) {
  console.error(`✗ ${error.message}`);
  printUsage();
  process.exit(1);
}

const { values, positionals } = parsed;

if (values.help) {
  printUsage();
  process.exit(0);
}

if (positionals.length > 2) {
  fail('参数过多。标题和 slug 最多各一个。');
}

const title = (positionals[0] ?? '').trim();
const slugInput = positionals[1] ?? values.slug ?? '';

if (!title && !slugInput) {
  printUsage();
  process.exit(1);
}

const slug = slugify(slugInput || title);

if (!slug) {
  fail(
    '无法生成英文 slug。中文标题请手动提供 slug，或用 --slug 指定：\n' +
      '  npm run newnote -- "中文标题" my-english-slug'
  );
}

if (slugInput && slug !== slugify(slugInput)) {
  console.log(`ℹ slug 已规范化为: ${slug}`);
}

const dir = join(process.cwd(), 'content', 'notes', slug);
if (existsSync(dir)) {
  fail(`便签已存在: content/notes/${slug}/ （换个 slug，或直接往里写）`);
}

const dateInput = values.date ?? localDateTime();
const date = normalizeDateInput(dateInput);
if (!date) {
  fail(
    `日期时间格式错误: ${dateInput}。请使用 YYYY-MM-DD 或 YYYY-MM-DDTHH:mm:ss（可带 +08:00）。`
  );
}

const tags = values.tags
  ? values.tags
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
  : ['日常'];

if (tags.length === 0) {
  fail('--tags 不能为空；省略该选项时默认使用 日常。');
}

if (values.full && values.size && values.size !== 'full') {
  fail('--full 与 --size 冲突。');
}

const size = values.size ?? (values.full ? 'full' : 'half');
if (size !== 'half' && size !== 'full') {
  fail(`--size 只能是 half 或 full，收到: ${size}`);
}

const order = Number(values.order ?? 0);
if (!Number.isFinite(order)) {
  fail(`--order 必须是数字，收到: ${values.order}`);
}

const draft = !values.publish;
const titleLine = title ? `title: ${JSON.stringify(title)}\n` : '';
const tagsLine = `[${tags.map((tag) => JSON.stringify(tag)).join(', ')}]`;

const frontmatter = `---
date: ${JSON.stringify(date)}
${titleLine}tags: ${tagsLine}
size: ${size}
order: ${order}
draft: ${draft}
---
`;

const file = join(dir, 'index.md');
mkdirSync(dir, { recursive: true });
writeFileSync(file, `${frontmatter}\n`, 'utf8');

console.log(`✓ 月便签已创建: ${relative(process.cwd(), file)}`);
console.log(`  时间:   ${date}（归入 ${date.slice(0, 7)}）`);
console.log(`  标题:   ${title || '未设置（页面只显示日期时间）'}`);
console.log(`  标签:   ${tags.join(', ')}`);
console.log(`  尺寸:   ${size}${size === 'full' ? '（整行）' : '（半宽）'}`);
console.log(`  状态:   draft: ${draft}${draft ? '（创建时加 --publish 可直接发布；已创建则手动改 false）' : ''}`);
console.log('  下一步: 正文不要写 H1；图片放同文件夹，用 ![说明](./image.jpg) 引用');
