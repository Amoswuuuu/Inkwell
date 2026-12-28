import { postHref } from './posts';
import { getGroupedListings, getListing, groupHref, tagTitle, type GroupKind, type ListingPost } from './listing';
import { imageSet, imageUrl } from './reader';

function postLink(post: ListingPost) {
  return { title: post.title, href: postHref(post.slug) };
}

function groupHue(name: string) {
  let sum = 0;
  for (const character of name) sum += character.codePointAt(0)!;
  return sum % 5;
}

export async function getCollectionGroups(kind: GroupKind) {
  const listings = await getGroupedListings(kind);
  // An index can be empty even though the site has published, ungrouped articles.
  const postCount = listings[0]?.sidebar.postCount ?? (await getListing()).items.length;
  const items = listings.map(({ group: { name }, items: posts }) => ({
    name,
    title: kind === 'tags' ? tagTitle(name) : name,
    href: groupHref(kind, name),
    hue: groupHue(name),
    count: posts.length,
    latest: posts[0].date,
    previews: kind === 'categories' ? posts.slice(0, 2).map(postLink) : [],
  }));
  items.sort((a, b) => b.count - a.count);
  return { items, peak: items[0]?.count ?? 1, postCount };
}

function archiveEntry(post: ListingPost) {
  return {
    ...postLink(post),
    date: post.date,
    category: post.categories[0],
    search: [post.title, ...post.categories, post.date].join(' '),
    summary: post.description || '',
    cover: imageUrl(post.cover, 360),
    srcset: imageSet(post.cover, [360, 720]),
    minutes: post.minutes,
  };
}

interface ArchiveYear {
  year: string;
  months: number[];
  entries: ReturnType<typeof archiveEntry>[];
  minutes: number;
  topics: Map<string, { name: string; kind: GroupKind; count: number }>;
}

// Aggregate the same public listing used by the archive, without loading content again.
export function buildArchive(posts: ListingPost[]) {
  const byYear = new Map<string, ArchiveYear>();
  let peak = 1;
  let totalMinutes = 0;
  for (const post of [...posts].sort((a, b) => b.date.localeCompare(a.date))) {
    const date = post.date;
    const year = date.slice(0, 4);
    const month = Number(date.slice(5, 7)) - 1;
    let section = byYear.get(year);
    if (!section) {
      section = { year, months: Array(12).fill(0), entries: [], minutes: 0, topics: new Map() };
      byYear.set(year, section);
    }
    const entry = archiveEntry(post);
    section.entries.push(entry);
    section.months[month]++;
    section.minutes += entry.minutes;
    // Count each theme once per article, even when it is both a category and a tag.
    const names = new Set([...post.categories, ...post.tags]);
    for (const name of names) {
      if (!name || /^y?\d{4}$/.test(name) || name === '原创' || name === '转载') continue;
      const kind = post.categories.includes(name) ? 'categories' : 'tags';
      const topic = section.topics.get(name) ?? { name, kind, count: 0 };
      topic.count++;
      if (kind === 'categories') topic.kind = kind;
      section.topics.set(name, topic);
    }
    peak = Math.max(peak, section.months[month]);
    totalMinutes += entry.minutes;
  }
  const years = [...byYear.values()].map(section => ({
    ...section,
    activeMonths: section.months.filter(count => count > 0).length,
    topics: [...section.topics.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  }));
  return { years, totalMinutes, peak, postCount: posts.length };
}

export async function getArchive() {
  const { items } = await getListing();
  return buildArchive(items);
}
