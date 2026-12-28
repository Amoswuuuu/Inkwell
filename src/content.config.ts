import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { convertPathToPattern } from 'tinyglobby';
import { markdownFiles, publicPost, readSiteConfig, resolvePostsDir } from '../scripts/post-source.mjs';

// Exclude drafts and private files before Astro can render MDX, index text or emit assets.
// Escape each literal filename so a bracket or asterisk cannot broaden the allowlist.
const directory = resolvePostsDir(readSiteConfig());
const allowed: string[] = [];
for (const file of markdownFiles(directory)) {
  const post = publicPost(readFileSync(file, 'utf8'));
  if (post) allowed.push(convertPathToPattern(path.relative(directory, file)));
}

const posts = defineCollection({
  // Astro's glob loader returns early on zero matches, retaining articles from the last build.
  // An empty simple loader replaces the collection when the last public post is withdrawn.
  loader: allowed.length
    ? glob({ pattern: allowed, base: pathToFileURL(directory) })
    : async () => [],
  schema: z.object({
    title: z.string(),
    subtitle: z.string().nullish().transform(v => v ?? undefined),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    cover: z.string().nullish(),
    headimg: z.string().optional(), // Legacy Hexo field, fallback for cover
    // Array branch must come first; z.coerce.string() would coerce ["a","b"] → "a,b"
    categories: z.union([z.array(z.coerce.string()), z.coerce.string()]).optional(),
    tags: z.union([z.array(z.coerce.string()), z.coerce.string()]).optional(),
    description: z.string().optional(),
    ai_summary: z.array(z.string()).optional(),
    abbrlink: z.union([z.string(), z.number().int().transform(String)]).optional(), // Hexo permanent link
    draft: z.boolean().optional().default(false),
    published: z.boolean().optional().default(true),
    private: z.boolean().optional().default(false),
    featured: z.union([z.boolean(), z.stringbool()]).optional().default(false), // Pinned to homepage featured section
    // license accepts a preset key string (e.g. "MIT", "CC-BY-NC-SA")
    // or a custom object for one-off overrides
    license: z.union([
      z.string(),
      z.object({
        name: z.string(),
        url: z.url(),
        notice: z.string().optional(),
      }),
    ]).optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    icon: z.string().optional(),
    friendsData: z.string().optional(),
  }),
});

export const collections = { posts, pages };
