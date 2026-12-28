import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

const blocks = new Set([
  'p', 'div', 'aside', 'blockquote', 'li', 'dt', 'dd', 'tr', 'td', 'th', 'br', 'hr',
  'pre', 'figure', 'figcaption', 'summary', 'details', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
]);
const controls = new Set(['button', 'input', 'script', 'style', 'template', 'noscript', 'svg']);
const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
const hasClass = (node, name) => attr(node, 'class')?.split(/\s+/).includes(name);
const clean = value => value.replace(/\s+/g, ' ').trim();

function find(node, test) {
  if (test(node)) return node;
  for (const child of node.childNodes ?? []) {
    const match = find(child, test);
    if (match) return match;
  }
}

function ignored(node) {
  return controls.has(node.tagName) || attr(node, 'aria-hidden') === 'true'
    || attr(node, 'hidden') != null || attr(node, 'data-pagefind-ignore') != null
    || attr(node, 'data-footnote-backref') != null || attr(node, 'data-footnote-ref') != null
    || hasClass(node, 'code-toolbar') || hasClass(node, 'heading-anchor')
    || hasClass(node, 'footnote-backref') || hasClass(node, 'sr-only');
}

// Inspect final HTML, so MDX components, repeated titles and custom IDs match the reader.
export function readArticle(html) {
  const document = parse(html, { sourceCodeLocationInfo: html.includes('data-wiki') });
  const article = find(document, node => node.tagName === 'article');
  const prose = find(article ?? document, node => hasClass(node, 'prose'));
  if (!prose) throw new Error('Published article is missing its .prose container.');

  const sections = [{ id: '', title: '', text: '' }];
  const links = [];
  let buffer = '';

  function walk(node) {
    if (node.nodeName === '#text') {
      buffer += node.value;
      return;
    }
    if (ignored(node)) return;
    if (hasClass(node, 'katex')) {
      // Use the original expression once, not both the MathML and visual glyphs.
      const tex = find(node, child => attr(child, 'encoding') === 'application/x-tex');
      if (tex) {
        buffer += tex.childNodes.map(child => child.value).join('');
        return;
      }
    }
    const target = attr(node, 'data-wiki');
    if (target && node.tagName === 'span' && hasClass(node, 'wikilink')) {
      const location = node.sourceCodeLocation;
      if (location?.startTag && location.endTag) links.push({ target, location });
    }
    const id = attr(node, 'id');
    const heading = id && /^h[234]$/.test(node.tagName);
    if (heading) {
      sections.at(-1).text = clean(buffer);
      buffer = '';
    }
    const block = blocks.has(node.tagName);
    if (block) buffer += '\n';
    for (const child of node.childNodes ?? []) walk(child);
    if (block) buffer += '\n';
    if (heading) {
      sections.push({ id, title: clean(buffer), text: '' });
      buffer = '';
    }
  }
  walk(prose);
  sections.at(-1).text = clean(buffer);
  return { sections, links };
}

function decoded(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const encodePath = slug => slug.split('/').map(encodeURIComponent).join('/');

function linkResolver(posts) {
  const bySlug = new Map();
  const byTitle = new Map();
  for (const post of posts) {
    bySlug.set(post.slug, post);
    // Ambiguous titles require a slug instead of silently choosing a different article.
    byTitle.set(post.title, byTitle.has(post.title) ? null : post);
  }
  return (target, current) => {
    const separator = target.indexOf('#');
    const reference = separator < 0 ? target : target.slice(0, separator);
    const name = decoded(reference.trim()).replace(/\.mdx?$/i, '');
    const post = name ? bySlug.get(name) ?? byTitle.get(name) : current;
    if (!post) return;
    const path = name ? '/posts/' + encodePath(post.slug) + '/' : '';
    if (separator < 0) return path;
    const fragment = decoded(target.slice(separator + 1).trim());
    if (!fragment) return;
    const section = post.sections.find(item => item.id === fragment)
      ?? post.sections.find(item => item.title === fragment);
    if (section?.id) return path + '#' + encodeURIComponent(section.id);
  };
}

function resolveWikiLinks(html, links, current, resolve) {
  // Patch only our own markers. Reserializing an entire page can change MDX and inline scripts.
  const parts = [];
  let cursor = 0;
  for (const { target, location } of links) {
    const href = resolve(target, current);
    const { startTag, endTag } = location;
    parts.push(html.slice(cursor, startTag.startOffset));
    parts.push(href ? '<a class="wikilink" href="' + href + '">' : '<span class="wikilink wikilink-missing">');
    parts.push(html.slice(startTag.endOffset, endTag.startOffset), href ? '</a>' : '</span>');
    cursor = endTag.endOffset;
  }
  parts.push(html.slice(cursor));
  return parts.join('');
}

async function readPage(root, slug) {
  // Validate each path segment before resolving nested or percent-encoded slugs.
  const parts = slug.split('/');
  if (parts.some(part => !part || /[\\:\0]/.test(part) || part === '.' || part === '..')) {
    throw new Error('Invalid post slug in api/posts.json.');
  }
  const names = new Set([slug, encodePath(slug)]);
  for (const name of names) {
    const path = join(root, 'posts', name, 'index.html');
    try {
      return { path, html: await readFile(path, 'utf8') };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new Error('Missing rendered page for /posts/' + encodePath(slug) + '/');
}

export async function writeChapters(dir) {
  const root = fileURLToPath(dir);
  const payload = JSON.parse(await readFile(join(root, 'api', 'posts.json'), 'utf8'));
  const posts = [];
  const pending = [];
  // The public API is the allowlist. Never enumerate Markdown files or stale output directories.
  for (const entry of payload.posts ?? payload) {
    if (entry.draft || entry.published === false) continue;
    const { title, description = '', categories = [], tags = [], date } = entry;
    if (typeof entry.slug !== 'string') throw new TypeError('Missing slug in api/posts.json.');
    const slug = decoded(entry.slug);
    const { path, html } = await readPage(root, slug);
    const { sections, links } = readArticle(html);
    const post = { slug, title, description, categories, tags, date, sections };
    posts.push(post);
    if (links.length) pending.push({ path, links, post });
  }

  const resolve = linkResolver(posts);
  for (const { path, links, post } of pending) {
    const html = await readFile(path, 'utf8');
    await writeFile(path, resolveWikiLinks(html, links, post, resolve), 'utf8');
  }
  await writeFile(join(root, 'chapters.json'), JSON.stringify(posts), 'utf8');
}
