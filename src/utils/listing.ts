import { getCollection } from 'astro:content';
import { SITE } from '../config';
import { isPublic, buildSidebarData, normalizeCats, normalizeTags } from './posts';
import { coverFor, dateKey } from './reader';
import { displayTag } from './tag';

export type GroupKind = 'categories' | 'tags';

export const pageSize = SITE.postsPerPage;
// /page/N/ bookmarks retain the page boundaries used when those URLs were published.
export const legacyPageSize = SITE.legacyPageSize ?? pageSize;

export function groupHref(kind: GroupKind, name: string) {
  return `/${kind}/${encodeURIComponent(name)}/`;
}

// Decode older escaped labels for display only. Routes keep the original front matter value.
export function tagTitle(name: string) {
  try {
    return displayTag(decodeURIComponent(name));
  } catch {
    return displayTag(name);
  }
}

export async function getListing() {
  const posts = (await getCollection('posts', isPublic))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .map(post => ({
      ...post,
      data: {
        ...post.data,
        // Each article contributes at most once to a given sidebar count and detail page.
        categories: [...new Set(normalizeCats(post.data.categories).filter(Boolean))],
        tags: [...new Set(normalizeTags(post.data.tags))],
      },
    }));

  // Pass only the fields used on the list to static routes, never the article bodies.
  const items = posts.map(post => ({
    slug: post.data.abbrlink || post.id,
    title: post.data.title,
    date: dateKey(post.data.date),
    description: post.data.description,
    cover: coverFor(post),
    categories: post.data.categories,
    tags: post.data.tags,
    minutes: Math.max(1, Math.round((post.body ?? '').length / 400)),
    featured: post.data.featured === true,
  }));

  const sidebar = {
    ...buildSidebarData(posts),
    postCount: posts.length,
    lastPostDate: items[0]?.date,
  };
  return { items, sidebar };
}

export type ListingData = Awaited<ReturnType<typeof getListing>>;
export type ListingPost = ListingData['items'][number];

export async function getGroupedListings(kind: GroupKind) {
  const { items, sidebar } = await getListing();
  const groups = new Map<string, ListingPost[]>();
  for (const item of items) {
    for (const name of item[kind]) {
      const group = groups.get(name);
      if (group) group.push(item);
      else groups.set(name, [item]);
    }
  }

  return Array.from(groups, ([name, items]) => ({
    items,
    sidebar,
    group: { kind, name },
  }));
}
