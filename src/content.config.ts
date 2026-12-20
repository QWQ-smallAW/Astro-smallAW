import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  // 一篇文章一个文件夹：content/blog/<slug>/index.md，图片等资源放在同文件夹内
  loader: glob({ pattern: '**/index.md', base: './content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(), // 最新更新日期；距访客本地日期超 7 天时显示过时提示
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const notes = defineCollection({
  // 一条便签一个文件夹：content/notes/<slug>/index.md，图片放同文件夹
  loader: glob({ pattern: '**/index.md', base: './content/notes' }),
  schema: z
    .object({
      date: z.union([z.string(), z.date()]),
      title: z.string().optional(),
      tags: z.array(z.string()).default(['日常']),
      draft: z.boolean().default(false),
      size: z.enum(['half', 'full']).default('half'), // half=半宽，full=整行
      order: z.number().default(0), // 同一时间内的排序微调，越小越靠前
    })
    .transform((data, ctx) => {
      const raw = data.date;
      const date = raw instanceof Date ? raw : new Date(raw);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({
          code: 'custom',
          path: ['date'],
          message: `无法解析日期: ${String(raw)}`,
        });
        return z.NEVER;
      }
      return {
        ...data,
        date,
        // 老便签只有日期时保持只显示日期；新便签带时间时显示到秒
        hasTime:
          typeof raw === 'string'
            ? /[T ]\d{2}:\d{2}/.test(raw)
            : date.getUTCHours() !== 0 ||
              date.getUTCMinutes() !== 0 ||
              date.getUTCSeconds() !== 0 ||
              date.getUTCMilliseconds() !== 0,
      };
    }),
});

export const collections = { blog, notes };
