import type { CollectionEntry } from 'astro:content';

/** 拼接 base 路径（GitHub Pages 子路径部署时自动生效） */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 站内日期展示/归月统一按北京时间，避免 CI 在 UTC 下把凌晨便签分错月 */
export const SITE_TIME_ZONE = 'Asia/Shanghai';

const zonedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: SITE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export interface ZonedDateParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
}

export function getZonedDateParts(d: Date): ZonedDateParts {
  const parts = Object.fromEntries(
    zonedDateFormatter.formatToParts(d).map((part) => [part.type, part.value])
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

function formatUtcDate(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** 老便签（只有日期）返回 YYYY-MM-DD；新便签返回 YYYY-MM-DD HH:mm:ss */
export function formatNoteDate(d: Date, hasTime = false): string {
  if (!hasTime) return formatUtcDate(d);
  const p = getZonedDateParts(d);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/** `<time datetime>` 属性值：老便签用日期，新便签用完整 ISO 时间 */
export function noteDateAttr(d: Date, hasTime = false): string {
  return hasTime ? d.toISOString() : formatUtcDate(d);
}

export function sortPosts(posts: CollectionEntry<'blog'>[]): CollectionEntry<'blog'>[] {
  return posts
    .filter((p) => !p.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function readingTime(text: string): string {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const words = text
    .replace(/[\u4e00-\u9fff]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.round((cjk / 400 + words / 200)));
  return `${minutes} min`;
}

/** 聚合所有标签 -> { tag: 文章数 }，按数量降序 */
export function collectTags(entries: { data: { tags: string[] } }[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const p of entries) {
    for (const t of p.data.tags) {
      map.set(t, (map.get(t) ?? 0) + 1);
    }
  }
  return new Map([...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

/** 合并多组标签计数（文章 + 便签），按数量降序 */
export function mergeTagCounts(...maps: Map<string, number>[]): Map<string, number> {
  const merged = new Map<string, number>();
  for (const map of maps) {
    for (const [tag, count] of map) {
      merged.set(tag, (merged.get(tag) ?? 0) + count);
    }
  }
  return new Map([...merged.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

/** 标签 slug 化：中文保留，空格转连字符 */
export function tagSlug(tag: string): string {
  return tag.trim().replace(/\s+/g, '-');
}
