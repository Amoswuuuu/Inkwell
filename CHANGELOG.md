# Inkwell changelog

[中文更新记录](./CHANGELOG.zh-CN.md) · [English guide](./README.md)

## [v2.1.1](https://github.com/Amoswuuuu/Inkwell/releases/tag/v2.1.1) · 2026-12-28

- Fixed blank site statistics during Busuanzi outages. Set [`siteInfo.busuanziSnapshot`](./README.md#211-counter-patch) to include a verified PV and UV reading in the initial HTML for first-time visitors. Busuanzi remains off by default.
- The browser stores the latest valid PV and UV together and keeps each post’s views separate. Saved counts show their capture time until a valid response arrives. A late response updates the page without a second counting request.
- If neither the site nor the browser has a reading, a failed request shows **temporarily unavailable**. The fallback cannot count missed visits.

## [v2.1.0](https://github.com/Amoswuuuu/Inkwell/releases/tag/v2.1.0) · 2026-12-28

**Run an optics experiment inside a post.** In the [interactive lab](https://inkwell.max-mini.top/lab/), set the phase difference to 90° and watch the electric field trace a circle. Pause, switch to 3D and rotate the view to compare the field at different positions at one instant. The lab has its own URL and stays out of post totals.

### For authors

Paste the following fence into a Markdown or MDX post to embed the built-in experiment.

```inkwell-demo
src: inkwell:polarization
title: Polarization of light
alt: Try 0°, 45° and 90° to see a line, an ellipse and a circle.
```

- **Bring your own experiment.** Place `experiment/index.html` next to the post and change `src` to `./experiment/index.html`. Use one self-contained UTF-8 HTML file with inline styles and scripts. Call `await window.inkwell.three()` for 3D. Ordinary HTML and JavaScript fences still show source code.
- **Load on demand.** Each figure starts in an isolated iframe as it approaches the viewport. The sample fetches the local Three.js bundle on first use of 3D, pauses rendering offscreen and keeps its 2D controls when WebGL is unavailable. Captions remain readable without JavaScript and in RSS.
- **Import from Obsidian.** Preview with `npm run publish:obsidian -- "notes" --dry-run`. Only explicitly public notes bring along HTML attachments named in demo fences. The importer checks paths and conflicts before writing, copies each dependency once and writes it before its post.

### For readers

- **Choose a landscape.** The starter site opens on 043. Browse 56 local images with lazy thumbnails. A choice takes effect after the image decodes, persists in browser storage and can be reset to the site's configured cover.
- **Revisit a year.** Follow a year in the archive to explore its publication calendar, frequent topics, estimated reading time and monthly links. Expand the first twelve sidebar tags in place to see the full collection.
- **Check traffic.** Visitor, site and post counters now show loading, real counts or an unavailable state. A late valid response restores the figures. Browser tabs, shortcuts and installed apps share the ink-drop icon.

### Upgrading from 2.0

Keep your posts and configuration. Merge the updated source and lockfile, including `public/landscapes/` and `src/demos/`, then run `npm ci` and `npm run build`. Existing custom banners stay available. For the starter image, set `site.heroImage` to `/landscapes/043.webp`. Add `/lab/` to the footer to link the lab. The template keeps third-party counters opt-in through `siteInfo.showBusuanzi: true`.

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
