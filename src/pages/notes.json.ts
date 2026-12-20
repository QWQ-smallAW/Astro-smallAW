import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { groupNotesByMonth } from '../notes';
import { withBase } from '../utils';

// 构建期生成月份摘要索引,供首页按访客本地时间选择"本月"入口。
export const GET: APIRoute = async () => {
  const months = groupNotesByMonth(await getCollection('notes'));
  const list = months.map((month) => ({
    key: month.key,
    count: month.count,
    excerpt: month.excerpt,
    href: withBase(`/notes/${month.key}/`),
  }));
  return new Response(JSON.stringify(list), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
