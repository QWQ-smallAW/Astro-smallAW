import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { formatDate } from "../utils";

// 构建期生成文章索引（slug / 标题 / 日期 / 标签），供终端 tree 与 Tab 补全使用
export const GET: APIRoute = async () => {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  const list = posts
    .map((p) => ({
      slug: p.id,
      title: p.data.title,
      date: formatDate(p.data.date),
      tags: p.data.tags,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  return new Response(JSON.stringify(list), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
};
