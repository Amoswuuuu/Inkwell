# Inkwell changelog

[中文更新记录](./CHANGELOG.zh-CN.md) · [English guide](./README.md)

## [v2.0.0](https://github.com/Amoswuuuu/Inkwell/releases/tag/v2.0.0) · 2026-12-28

**Find a section from a phrase you remember.** In the starter site, press `Ctrl+K` or `⌘K` and paste `圆面积` (“area of a circle”). Open the result to land on the formula in the “数学与图表” section of the Markdown sample. Copy the current section link to take someone else to the same place.

### Browsing and reading

- **Browse the index.** Switch between list and grid, filter by category, year or the exact tag `原创`, and show 5, 10, 15, 20 or all posts. Filters and page numbers travel with the URL, so the Back button restores the previous list.
- **Explore the archive.** A year-by-month view shows when posts appeared. Pick a month, search by title or filter by category. Sort categories and tags by post count, most recent post or name.
- **Read from the cover.** The header sits over the home banner or article cover, gains a background over the text and becomes transparent again at the top. Titles sit below the image. Posts without a cover use a tinted header. Set `site.alternateHeroImage` to let readers switch between two home banners. Existing AI summaries open by default.
- **Resume a long post.** Return to the homepage in the same browser to pick up your last unfinished post. The outline tracks H2–H4 headings. Font changes and focus mode preserve your paragraph when possible. On mobile, the bottom bar offers the outline, **Aa** settings and a link to the current section.
- **Use a single scrollbar.** The sidebar shares the page scroll and shows up to six categories and twelve tags, with links to the full lists. A whole row opens its post, while category and tag links remain independent. Back to top stays within reach at the end of the page.

### Writing and search

- Markdown and MDX support KaTeX, Mermaid, footnotes, task lists, collapsible callouts and `==highlights==`. Code blocks can wrap or copy. If a diagram fails to render, its source stays visible.
- Wiki links resolve against public slugs or unique titles at build time. For example, `[[markdown-elements#数学与图表|View the formula]]` links to the section above. Missing targets and ambiguous titles stay as text.
- Built-in search loads `/chapters.json` on demand. The build extracts section text and anchors from rendered posts. If that file is unavailable, search falls back to titles in `/api/posts.json`. A full build also creates an independent Pagefind index. On static hosts, `/api/search.json` is a snapshot of up to ten recent posts. Use the chapter index for custom full-text search.
- Nested slugs work for posts and their JSON endpoints. For example, `guides/setup` maps to `/posts/guides/setup/` and `/api/posts/guides/setup.json`. Read `themeVersion` in `/api/status.json` to identify the theme release. The posts API retains its `1.0` schema version.

### Before upgrading from 1.x

**Review shortcuts that call `publish:obsidian`.** The 1.x command edited the site file and attempted to commit and push it. In 2.0 it copies explicitly public notes from a separate vault, preserving the source text and dates. Run your build, commit and publishing steps separately.

| Input | Publication rules in 2.0 |
| --- | --- |
| Obsidian notes | Each note must explicitly set the YAML boolean `published: true` in its own frontmatter. The importer skips a missing flag, a quoted `"true"` or malformed frontmatter. |
| Site posts directory | Existing 1.x posts may omit `published`. Keep only content intended for publication here. |
| Both | Omit `draft` and `private` or set each to boolean `false`. Setting `published: false` excludes a post. |

Run `npm run publish:obsidian -- "notes" --dry-run` with your source path in place of `notes`. The importer skips identical files. A different file at the destination or a local deletion recorded by Git stops the whole batch before any writes. Copy attachments separately. To withdraw a post, update or remove its site copy and rebuild. This release also fixes a stale collection that could regenerate the last withdrawn post.

1. Unpack 2.0 in a separate directory. Merge your domain, author, navigation and service settings into the new `config.yml`. Port any custom 1.x post cards, sidebar widgets or `src/styles/global.css` rules to the new components and `public/ui/`.
2. Replace the samples with your public posts and pages. Preserve filenames, subdirectories, dates, `abbrlink` and raw tag values. Point `content.postsDir` or the higher-priority `INKWELL_POSTS_DIR` at a dedicated site directory. Keep the vault separate.
3. To move from 20 to 10 posts per page, set both `legacyPageSize: 20` and `postsPerPage: 10` under `site`. Given the same posts in the same order, a bookmark for `/page/2/` still starts at post 21.

### Verify locally

Run these commands from the project root with Node.js 22.12.0 or later. The build skips AI preprocessing and webhooks.

```bash
npm ci
npm test
npm run check
npm run build -- --skip-ai --skip-webhook
npm run preview
```

Open `http://localhost:4321/`. The default starter has four posts. Try the search at the top of this page. When migrating, check `/api/posts.json`, RSS, old bookmarks and any withdrawals. Serve the full contents of `dist/` at the domain root. Subpath hosting requires additional routing and asset changes.

[Migration guide](./README.md#upgrading-from-1x) · [Alternative three-post starter](./example/README.md) · [Compare with the previous main branch](https://github.com/Amoswuuuu/Inkwell/compare/fa7858b66c2251226fc182e80728b1e6fe1e0ccc...v2.0.0)
