import type { APIContext } from 'astro';
import rss from '@astrojs/rss';
import { demoText } from '../../scripts/demos.mjs';
import { getCollection } from 'astro:content';
import { SITE } from '../config';
import { isPublic, postHref, normalizeCats } from '../utils/posts';

export async function GET(context: APIContext) {
  const allPosts = (await getCollection('posts', isPublic))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

  const items = allPosts.map((post) => {
    const title = post.data.title || 'Untitled';
    const description = post.data.description || (Array.isArray(post.data.ai_summary) ? post.data.ai_summary.join(' ') : '') || title;

    return {
      title,
      pubDate: post.data.date,
      description,
      link: postHref(post.data.abbrlink || post.id),
      categories: normalizeCats(post.data.categories),
      author: SITE.social.email || undefined,
      content: demoText(post.body ?? ''),
    };
  }).filter(item => item.title && item.description);

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items,
    customData: `<language>zh-cn</language>`,
  });
}
