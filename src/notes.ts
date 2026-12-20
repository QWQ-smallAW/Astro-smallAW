import type { CollectionEntry } from 'astro:content';
import { getZonedDateParts } from './utils';

export type NoteEntry = CollectionEntry<'notes'>;

export interface MonthGroup {
  key: string; // YYYY-MM
  label: string;
  notes: NoteEntry[];
  count: number;
  latest?: NoteEntry;
  excerpt: string;
  tags: { name: string; count: number }[];
}

/** 日期所属月份（站内时区 Asia/Shanghai） */
export function monthKey(date: Date): string {
  const { year, month } = getZonedDateParts(date);
  return `${year}-${month}`;
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-');
  return `${year} 年 ${Number(month)} 月`;
}

/** 已发布便签：日期倒序；同一天用 order 微调 */
export function sortNotes(notes: NoteEntry[]): NoteEntry[] {
  return notes
    .filter((note) => !note.data.draft)
    .sort(
      (a, b) =>
        b.data.date.valueOf() - a.data.date.valueOf() ||
        a.data.order - b.data.order ||
        a.id.localeCompare(b.id)
    );
}

/** Markdown 正文压成一行摘要 */
export function noteText(note: NoteEntry, max = 110): string {
  const plain = (note.body ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[\[bilibili:[^\]]+\]\]/gi, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[*_~>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const chars = [...plain];
  return chars.length > max ? `${chars.slice(0, max).join('')}…` : plain;
}

function buildMonth(key: string, notes: NoteEntry[]): MonthGroup {
  const tagCounts = new Map<string, number>();
  for (const note of notes) {
    for (const tag of note.data.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  return {
    key,
    label: monthLabel(key),
    notes,
    count: notes.length,
    latest: notes[0],
    excerpt: notes[0] ? noteText(notes[0]) || '一条带图片的便签。' : '',
    tags: [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count })),
  };
}

/** 按月份聚合，月份倒序；每月内便签日期倒序 */
export function groupNotesByMonth(notes: NoteEntry[]): MonthGroup[] {
  const buckets = new Map<string, NoteEntry[]>();
  for (const note of sortNotes(notes)) {
    const key = monthKey(note.data.date);
    const list = buckets.get(key);
    if (list) list.push(note);
    else buckets.set(key, [note]);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, list]) => buildMonth(key, list));
}
