import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Post } from './posts';
import { SITE } from '../config';

interface LocalImage {
  src?: string;
  width?: number;
  height?: number;
  sizes?: Record<string, string>;
  missing?: boolean;
}

// An optional build-time map keeps legacy article URLs stable while serving local images.
const file = resolve('media.json');
const images: Record<string, LocalImage> = existsSync(file)
  ? JSON.parse(readFileSync(file, 'utf8'))
  : {};

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: SITE.timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function dateKey(date: Date): string {
  return dateFormatter.format(date);
}

export function imageUrl(url: string | null | undefined, width?: number): string {
  if (!url) return '';
  const entry = images[url];
  if (entry?.missing) return '';
  if (width && entry?.sizes) {
    const available = Object.keys(entry.sizes).find(size => Number(size) >= width);
    if (available) return entry.sizes[available];
  }
  return entry?.src ?? url;
}

export function imageSize(url: string | null | undefined) {
  const entry = url && images[url];
  if (entry && entry.width && entry.height) return { width: entry.width, height: entry.height };
}

export function imageSet(url: string | null | undefined, widths: number[]): string | undefined {
  if (!url) return;
  const entry = images[url];
  if (!entry?.src || !entry.width || !entry.sizes) return;
  const variants = widths.filter(w => entry.sizes?.[w]).map(w => entry.sizes![w] + ' ' + w + 'w');
  if (entry.width <= Math.max(...widths)) variants.push(entry.src + ' ' + entry.width + 'w');
  return variants.join(', ') || undefined;
}

export function coverFor(post: Post): string {
  const explicit = post.data.cover || post.data.headimg;
  if (explicit && imageUrl(explicit)) return explicit;
  const matches = (post.body ?? '').matchAll(/!\[[^\]]*\]\(<?([^\s>)]+)>?(?:\s+[^)]*)?\)/g);
  for (const [, src] of matches) {
    if (/^(?:https?:\/\/|\/)/.test(src) && imageUrl(src)) return src;
  }
  return '';
}
