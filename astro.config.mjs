// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { rehypeHeadingIds } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import rehypePrettyCode from 'rehype-pretty-code';
import { readSiteConfig } from './scripts/post-source.mjs';
import { remarkInkwell, rehypeInkwell } from './scripts/markdown.mjs';
import { loadMedia, mediaFile, rehypeMedia } from './scripts/markdown-media.mjs';
import { copyMathAssets, serveMathAssets } from './scripts/markdown-assets.mjs';
import { writeChapters } from './scripts/chapters.mjs';

const config = /** @type {import('./src/config').AppConfig} */ (readSiteConfig());
const math = config.post?.math !== false;

export default defineConfig({
  site: config.site.url,
  output: 'static',
  integrations: [
    mdx(),
    sitemap({
      filter: page => !['/404/', '/404.html', '/offline/'].includes(new URL(page).pathname),
    }),
    {
      name: 'inkwell-markdown',
      hooks: {
        'astro:config:setup': ({ addWatchFile }) => addWatchFile(mediaFile),
        'astro:server:setup': serveMathAssets,
        'astro:build:done': async ({ dir }) => {
          await copyMathAssets(dir);
          await writeChapters(dir);
        },
      },
    },
  ],
  markdown: {
    syntaxHighlight: false,
    gfm: true,
    remarkPlugins: [...(math ? [remarkMath] : []), remarkInkwell],
    remarkRehype: {
      footnoteLabel: '脚注',
      footnoteLabelTagName: 'span',
      footnoteBackLabel: '返回正文',
    },
    rehypePlugins: [
      [rehypePrettyCode, {
        theme: {
          light: 'github-light',
          dark: 'catppuccin-mocha',
        },
        keepBackground: false,
        bypassInlineCode: true,
        defaultLang: 'plaintext',
        grid: false,
      }],
      [rehypeInkwell, { showLineNumbers: config.post.lineNumber, highlight: config.post.codeHighlight }],
      // Parse authored HTML only after the highlighter has consumed fence metadata.
      rehypeRaw,
      // Collect IDs before KaTeX expands an expression into visual and accessible copies.
      rehypeHeadingIds,
      ...(math ? [rehypeKatex] : []),
      [rehypeMedia, { media: loadMedia() }],
    ],
  },
  vite: {
    build: {
      rollupOptions: {
        onwarn(warning, warn) {
          // Silence confusing warning from Astro's internal asset processing
          if (warning.code === 'UNUSED_EXTERNAL_IMPORT' && 
              warning.message.includes('@astrojs/internal-helpers/remote')) {
            return;
          }
          warn(warning);
        },
      },
    },
  },
});
