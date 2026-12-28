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
}

export async function getArchive() {
  const { items: posts } = await getListing();
  const byYear = new Map<string, ArchiveYear>();
  let peak = 1;
  let totalMinutes = 0;
  for (const post of posts) {
    const date = post.date;
    const year = date.slice(0, 4);
    const month = Number(date.slice(5, 7)) - 1;
    let section = byYear.get(year);
    if (!section) {
      section = { year, months: Array(12).fill(0), entries: [] };
      byYear.set(year, section);
    }
    const entry = archiveEntry(post);
    section.entries.push(entry);
    section.months[month]++;
    peak = Math.max(peak, section.months[month]);
    totalMinutes += entry.minutes;
  }
  return { years: [...byYear.values()], totalMinutes, peak, postCount: posts.length };
}
