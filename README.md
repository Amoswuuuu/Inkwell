# ✒️ Inkwell 2.1.1

[**中文文档**](./README.zh-CN.md) | English · [Changelog](./CHANGELOG.md) · [Upgrading from 1.x](#upgrading-from-1x)

**Readable by humans. Resolvable by machines.**

Inkwell 2.1.1 is an Astro 6 theme for Markdown and MDX blogs. Readers can jump to a matching section or resume a long post. Tools can read the same public posts as structured data.

<p align="center">
  <img src="docs/screenshots/home_light.png" width="49%" alt="Inkwell Light Homepage" />
  <img src="docs/screenshots/home_dark.png" width="49%" alt="Inkwell Dark Homepage" />
</p>

---

## 2.1.1 counter patch

Enable `siteInfo.showBusuanzi` to count each page once. The browser saves page views (PV) and unique visitors (UV) as a pair in local storage. It stores post views separately by path. If the service times out, fails or sends an invalid response, readers see the last valid counts with their capture time. A valid response replaces them, even after a timeout. A failed request shows **temporarily unavailable** only when no prior reading exists.

To show site totals on first visits during an outage, add one verified reading from your own site to `siteInfo.busuanziSnapshot` in `config.yml`. Use non-negative safe integers with `sitePv` ≥ `siteUv` and quote the ISO 8601 capture time with its time zone. Rebuild to update the counts in the HTML. The browser uses its local copy when it is newer. Saved counts cannot recover missed visits.

With a snapshot configured, only the host in `site.url` requests live counts. Previews on other hosts keep the site snapshot so a preview address cannot replace your site’s totals.

```yaml
siteInfo:
  showBusuanzi: false
  # Optional: replace these comments with one genuine reading from this domain.
  # busuanziSnapshot:
  #   sitePv: <actual site PV>
  #   siteUv: <actual site UV>
  #   capturedAt: "YYYY-MM-DDTHH:mm:ss+08:00"
```

## What changes in 2.1.0

- The homepage starts with `/landscapes/043.webp`. The background picker includes 56 local images, `/landscapes/001.webp` through `/landscapes/056.webp`, plus custom `site.heroImage` and `site.alternateHeroImage` entries. The browser remembers the selection when local storage is available. **Restore default** returns to the site's configured main image, with 043 as the bundled default.
- The sidebar initially shows 12 tags. Expand the remaining tags in place or follow **All** to `/tags/`. Builds generate `/archives/{year}/` from the years represented by public articles.
- Browser, Apple and PWA icons use the original blue ink drop, matching navigation and Feed branding. Keep your custom `public/logo.svg` and `public/logo.png` when migrating, and review custom favicon files too. Versioned icon and manifest URLs refresh release cache keys; installed applications may need time to refresh their icons.
- Busuanzi is off by default. Once enabled, `siteInfo.statStyle: block` displays cards and `text` displays text rows.
- `/lab/` contains the light polarization demonstration. Its 3D view loads the locally bundled Three.js r180 only on the first 3D click.

Merge these keys into the existing sections of `config.yml`; keep your other settings.

```yaml
site:
  heroImage: /landscapes/043.webp
  alternateHeroImage: /landscapes/006.webp
siteInfo:
  showBusuanzi: false
  statStyle: block
```

### Embed an interactive HTML demonstration

1. Save one self-contained UTF-8 HTML file beside your article, for example `posts/my-article.md` and `posts/polarization/index.html`. Markdown and MDX both support this extension. To start with a working experiment, copy `src/demos/polarization/index.html` to that adjacent `polarization/index.html` and edit the copy.
2. Copy the inner three-backtick block below into the article body. Its language must be `inkwell-demo`; the content is YAML. `src` is relative to the article file. Provide a short `title` and an `alt` description that explains the experiment and its result.

````markdown
```inkwell-demo
src: ./polarization/index.html
title: Light polarization
alt: Change the phase difference from 0° to 90° and watch a line become a circle.
```
````

To embed the bundled experiment directly, use this block instead. No adjacent HTML copy is needed.

````markdown
```inkwell-demo
src: inkwell:polarization
title: Light polarization
alt: Compare the polarization controls and open the optional 3D view.
```
````

Keep CSS and JavaScript inline and encode images as data URLs. The iframe sandbox grants only `allow-scripts`; external network requests are blocked. Use the supplied local Three.js bridge inside your HTML when 3D is needed.

```html
<script type="module">
  const THREE = await window.inkwell.three();
  // Create your renderer and scene here, or call this inside a 3D button handler.
</script>
```

For click-to-load behavior, call `window.inkwell.three()` from your 3D control's first activation. Implement a fallback in your own work if WebGL or 3D loading fails; see `src/demos/polarization/index.html`. Ordinary `html` and `js` fences continue to display code. In this manual, four outer backticks protect the example fences from being executed as demonstrations.

Obsidian import copies these HTML files only when explicitly referenced by an `inkwell-demo` block in an explicitly public article (`published: true`, with `draft` and `private` absent or false). Copy other ordinary attachments separately. Existing destination conflict protections still apply. Start with the existing `publish:obsidian --dry-run` workflow and review the copy plan.

RSS replaces a demonstration block with its title and descriptive caption. Executable HTML stays in a separate static JSON resource for the sandbox reader. The article API retains the original Markdown or MDX body, including the fence.

### Upgrade from 2.0

Preserve your configuration, public content and custom brand assets, then merge the 2.1.1 changes. Copy the bundled `public/landscapes/` directory when updating an existing installation. Keep custom hero image paths and choose whether to enable Busuanzi. Check the background picker and reset action, tag expansion, an existing year's archive, icons and a demonstration in the integrated preview. Existing article URLs and content remain usable. Continue to use the 1.x migration procedure below when upgrading from 1.x.

---

## ✨ Features

| Where | What readers can do |
|---|---|
| Home | Switch between list and grid, change page size and filter by category, year or the exact tag `原创`. Up to three recent posts marked `featured: true` appear above the list. |
| Archives, categories and tags | Find posts by title, year or category in the archive. Sort categories and tags by count, latest post or name. |
| Reading | Follow the H2–H4 outline, adjust text size, copy a section link or press Esc to leave focus mode. The homepage offers to resume the last unfinished post on this browser. |
| Mobile | Use the bottom bar to open the outline, change text size or enter focus mode via **Aa**, and copy a link. Tap a cover or an unlinked article image to enlarge it. |
| Themes | Choose system, light or dark mode. The browser remembers the selection when local storage is available. |
| Sharing | Copy the article URL, share to X or use the system share sheet on supported devices. |

### Search

Press **Ctrl+K** or **Cmd+K**. Enter words separated by spaces, choose a result with ↑ or ↓ and press Enter. A match in the body can open the relevant section.

1. The built-in dialog loads `/chapters.json` on demand. The build extracts text and H2–H4 anchors from the rendered public articles. Search also covers titles, descriptions, categories and tags.
2. If the chapter index cannot be loaded, the dialog reads `/api/posts.json` and searches **titles only**. This is the usual development fallback.
3. The full build also generates a separate Pagefind index under `/pagefind/` for custom integrations. The dialog uses the two JSON files above.

---

## 🤖 AI Entry Point

Article pages include JSON-LD of type `Article`. Start with `/llms.txt` for an overview and use the following static files for data.

| Resource | Contents |
|---|---|
| `/api/posts.json` | Complete public post index. Read the `posts` array and filter it locally. |
| `/api/posts/{slug}.json` | One post’s metadata, optional summary and raw Markdown or MDX in `body`. |
| `/chapters.json` | Array of posts, each with `sections` containing `id`, `title` and `text`. |
| `/api/search.json` | Snapshot of up to ten recent posts. A static host serves the same file for all values of `q`, `category`, `tag` and `limit`. |
| `/api/status.json` | Build-time statistics and `themeVersion`. The posts API has its own schema version, `1.0`. |
| `/feed.json` and `/rss.xml` | JSON Feed contains metadata, summaries and links. RSS includes the post body with interactive demonstrations replaced by captions. |

---

## 🛠️ Tech Stack

| Layer | Choice |
|---|---|
| Framework | Astro 6 |
| Language | TypeScript |
| Styling | CSS custom properties and page-specific stylesheets |
| Content | Astro Content Collections (glob loader) |
| Search | Chapter and title indexes, plus a separate Pagefind index |
| Comments | Giscus |
| Config | js-yaml |
| Code highlighting | rehype-pretty-code + Shiki |
| AI | OpenAI / Anthropic / Gemini API (configurable provider) |

---

## 📋 Requirements

- **Node.js >= 22.12.0**
- npm with development dependencies enabled

---

## 🚀 Quick Start

Use a local copy of [Inkwell](https://github.com/Amoswuuuu/Inkwell) with version `2.1.1` in `package.json`. Run these commands in the project root.

```bash
npm ci
npm run dev
```

Open `http://localhost:4321`.

Stop the development server before previewing on the same port. Use the following commands to review a local build with AI preprocessing and webhook delivery disabled.

```bash
npm test
npm run check
node scripts/inkwell.mjs generate --skip-ai --skip-webhook
npm run preview
```

---

## Upgrading from 1.x

1. Keep a copy of the 1.x site, including `config.yml`, posts, pages and assets. Start in a separate 2.1.1 checkout. Merge your site URL, author, navigation, footer, license presets and post settings into the supplied configuration. Review third-party settings before carrying them over.
2. Copy only public posts and their assets. Preserve filenames, subdirectories, dates, `abbrlink` values and original tag names. Existing site posts may omit `published`. Import Obsidian notes from a separate vault using the opt-in workflow below.
3. Keep the original sections and standalone pages at `/`, `/archives/`, `/categories/`, `/tags/`, `/friends/` and `/about/`. Merge your About and Friends pages separately. Friends uses a `## Group` heading followed by lines in the form `- Name | Avatar | URL | Description`.
4. Set `site.postsPerPage` to the new default. If 1.x showed 20 posts per page and 2.0 shows 10, set `site.legacyPageSize: 20`. Then `/page/2/` starts at post 21 for the same sorted list. Without this key, both sizes use `postsPerPage`. The build emits `/page/N/` from page 2 through the last populated page. With JavaScript enabled, the example opens as `/?page=2&size=20#latest`.
5. Preview a bookmarked article, a tag, both standalone pages and an old pagination link. Check the article count in `/api/posts.json` and search for a phrase unique to a section. Keep the previous site available until the checks pass.

---

## 📁 Project Structure

```text
Inkwell/
├── config.yml                 # Site, author, posts and optional services
├── astro.config.mjs           # Static output, Markdown plugins and build hooks
├── public/ui/                 # Themes, reading, lists and browser search
├── scripts/
│   ├── inkwell.mjs            # CLI and build pipeline
│   ├── post-source.mjs        # Source directory and visibility rules
│   ├── obsidian-publish.mjs   # Copy explicitly public notes
│   ├── ai-preprocess.mjs      # Optional summary generation
│   ├── chapters.mjs           # Chapter index and wiki links
│   └── markdown.mjs           # Remark and rehype extensions
└── src/
    ├── components/            # Listing, reader, search and integrations
    ├── content/
    │   ├── posts/             # Public Markdown and MDX
    │   └── pages/             # about.md and friends.md
    ├── layouts/               # BaseLayout and BlogLayout
    ├── pages/                 # Routes, feeds and static API
    ├── config.ts              # Configuration validation and SITE
    └── content.config.ts      # Content collections and schemas
```

---

## 📦 Commands

> 💡 After running `npm link` in the project directory, you can use the global `inkwell` command. Alternatively, use `node scripts/inkwell.mjs` or the npm scripts listed below.

### Inkwell CLI

| Command | Alias | Description |
|---|---|---|
| `inkwell generate` | `g` | Build the static site, chapter index and Pagefind index |
| `inkwell build` | `b` | Alias for generate |
| `inkwell server` | `s` | Start dev server (hot-reload) |
| `inkwell preview` | `p` | Preview the production build locally |
| `inkwell clean` | `c` | Remove dist/ and .astro/ cache |
| `inkwell deploy` | `d` | Build and attempt to push `dist/` with `npx gh-pages` |
| `inkwell ai` | `a` | Run AI summary generation |
| `inkwell lint` | `l` | Check Markdown formatting and optionally apply fixes with `--fix` |
| `inkwell export` | `e` | Print public `.md` metadata as JSON by default or CSV with `--csv` |
| `inkwell status` | `st` | Check for `dist/` and count public `.md` files |

### NPM Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start local dev server at `localhost:4321` |
| `npm run build` | Run the Markdown check, optional AI step, Astro build with chapters, Pagefind, then the optional deploy webhook. |
| `npm run build:astro` | Run Astro alone, including its chapter hook. Use the full build for Pagefind. |
| `npm run preview` | Serve the existing `dist/` on port 4321 with `npx serve`. |
| `npm run lint:md` | Check public Markdown files. Add `-- --fix` to edit them. |
| `npm run ai:preprocess -- --dry-run` | List eligible articles when AI is enabled. |
| `npm run publish:obsidian -- "notes" --dry-run` | Preview the copy plan for a notes folder. |
| `npm test` | Run the Node publication isolation tests and the Vitest suite. |
| `npm run check` | Run `astro check`. |

---

## ⚙️ Configuration

Edit the matching keys in the supplied `config.yml`. The example below is an excerpt. Keep the other required sections, including license presets and date formats.

`site.heroImage` supplies the default banner. The picker includes all 56 local landscapes and any distinct custom `site.heroImage` / `site.alternateHeroImage` entries. Readers can save a selection or restore the configured default.

```yaml
site:
  title: "My Blog"
  subtitle: 'Your tagline here.'
  description: Your site description.
  url: https://example.com
  startDate: '2024-01-01'
  timezone: Asia/Shanghai
  heroImage: https://example.com/hero.jpg
  alternateHeroImage: ''
  postsPerPage: 10
  # legacyPageSize: 20          # Previous page size, if different
  travellings: ''

author:
  name: Your Name
  bio: |
    A short bio.
    Two lines are fine.
  avatar: /avatar.jpg            # Place your avatar at public/avatar.jpg
  language: zh-CN

social:
  github: your-github-username
  twitter: ""
  email: you@example.com

# Site statistics (Umami — privacy-friendly, self-hosted)
# Setup guide: https://umami.is/docs/getting-started
stats:
  umami:
    enabled: false
    src: ''                      # Your Umami script URL
    websiteId: ''                # Website ID from your Umami dashboard

siteInfo:
  showBusuanzi: false

adsense:
  enabled: false
  clientId: ''

post:
  listStyle: horizontal          # "horizontal" (left-image right-text) | "card" (grid, top-image)
  math: true
  codeHighlight: true
  lineNumber: true

giscus:
  repo: ''
  repoId: ""                     # Get from giscus.app
  category: Announcements
  categoryId: ""                 # Get from giscus.app
  lang: zh-CN

navLinks:
  - href: /
    label: Home
  - href: /archives
    label: Archives
  - href: /categories
    label: Categories
  - href: /tags
    label: Tags
  - href: /friends
    label: Friends
  - href: /about
    label: About

license:
  default: CC-BY-SA              # Default license key for articles

ai:
  enabled: false
  provider: openai               # "openai" | "anthropic" | "gemini"
  summary:
    prompt: "Summarize the post as a JSON array of short points."
  description:
    autoGenerate: true           # Auto-generate SEO description from summary
  providers:
    openai:
      apiKey: ${OPENAI_API_KEY}  # Read from .env or environment
      model: gpt-4o-mini
      endpoint: https://api.openai.com/v1   # Or any OpenAI-compatible endpoint (DeepSeek, Ollama, etc.)
```

Third-party analytics, advertising and Giscus are off by default in the template. For analytics, set `enabled: true` under the relevant `stats` provider. `umami` needs `src` and `websiteId`, `google` and `baidu` need `id`, and `cloudflare` needs `token`. The Busuanzi counter uses `siteInfo.showBusuanzi`. Loading AdSense requires both `adsense.enabled: true` and `adsense.clientId`.

### 💬 Setting Up Giscus

1. Enable **Discussions** on your GitHub repository
2. Install the [Giscus GitHub App](https://github.com/apps/giscus) on the repo
3. Visit [giscus.app](https://giscus.app), fill in your repo details, copy `repoId` and `categoryId`
4. Fill in `giscus.repo` (`owner/repo`), `repoId`, `category` and `categoryId`. Leave the identifiers blank to keep comments off. Discussions are matched by pathname.

---

## ✍️ Writing Articles

Write Markdown or MDX in a dedicated site directory, `src/content/posts/` by default. Set `content.postsDir` to a project-relative or absolute path. `INKWELL_POSTS_DIR` takes precedence. Use a directory containing only prepared site posts. Never point either at a raw Obsidian vault or its subfolders.

Each article needs `title` and `date`. Existing site articles may omit `published`. If present, it must be the YAML boolean `true`. Omit `draft` and `private` or set each to boolean `false`. The loader excludes drafts, private posts and posts marked `published: false` before rendering.

### Frontmatter Reference

```yaml
---
title: Article Title
date: 2024-06-01
updated: 2024-06-15           # Optional: last updated date
cover: https://example.com/cover.jpg
categories:
  - Tutorial                  # Array form is required for multiple categories
tags:
  - astro
  - typescript
description: A short description for SEO and social sharing.
ai_summary:                   # Auto-generated by inkwell ai; or write manually
  - Key point one
  - Key point two
  - Key point three
draft: false
private: false
published: true
license: CC-BY-SA             # Uses presets defined in config.yml; omit to use default
abbrlink: abc123              # Optional: custom URL slug
---
```

### Paths and tags

- The article path is `/posts/{slug}/`. A nonempty `abbrlink` takes precedence over the Astro entry ID. A nested slug such as `guides/setup` maps to `/posts/guides/setup/` and `/api/posts/guides/setup.json`. Keep slugs unique and encode each URL segment separately.
- Use YAML lists for multiple categories or tags. A legacy string like `tags: astro, writing` splits at commas. A category string stays a single value.
- `/categories/{name}/` and `/tags/{tag}/` use the URL-encoded original value. For example, `y2026` displays as `2026` and links to `/tags/y2026/`. Preserve the stored value when migrating.

### Markdown plugins

GFM tables, footnotes and task lists work alongside KaTeX, Shiki and Mermaid. Use `post.math`, `post.codeHighlight` and `post.lineNumber` for math, syntax highlighting and line numbers. Code blocks support wrapping and copying. A `mermaid` fence renders a diagram with expandable source. If rendering fails, the source remains visible.

```markdown
> [!NOTE]- Reading notes
> This callout starts collapsed.

::: details Example
Use ==highlighting== for a key phrase.
:::

[[guides/setup#Installation|Installation guide]]
```

The build resolves wiki links against published slugs or unique article titles, with an optional H2–H4 heading or ID. Use a slug for duplicate titles. Unresolved targets remain text. Check the built preview for links across posts.

### 📜 License Field

The `license` field supports:

- **Preset key** (string): e.g. `CC-BY-SA`, `MIT`, `CC0` — resolved from `config.yml`'s `license.presets`
- **Alias** (string): e.g. `DEFAULT`, `CC`, `GPL` — resolved from `config.yml`'s `license.aliases`
- **Custom object**:
  ```yaml
  license:
    name: My Custom License
    url: https://example.com/license
    notice: Custom reuse notice.
  ```

---

## 🤖 AI Summaries

Inkwell supports three AI providers for generating article summaries:

| Provider | Config key | Compatible APIs |
|---|---|---|
| **OpenAI** | `openai` | GPT-4o-mini, DeepSeek, Ollama, any OpenAI-compatible endpoint |
| **Anthropic** | `anthropic` | Claude 3 Haiku, any Anthropic-compatible endpoint |
| **Gemini** | `gemini` | Google Gemini 2.0 Flash |

### Usage

AI preprocessing is off by default. Set `ai.enabled: true`, choose `ai.provider` and supply the corresponding key through the environment or a local `.env` file. Use `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY`.

```bash
npm run ai:preprocess -- --dry-run
npm run ai:preprocess
```

The first command lists candidates without calling a provider or editing posts. The second sends eligible public articles to the selected provider and writes `ai_summary` into their frontmatter. Set `ai.description.autoGenerate: false` to preserve existing descriptions. A nonempty summary array is skipped unless you add `-- --force`. The reader displays existing summary points even with generation disabled.

---

## 📝 Obsidian Integration

Keep the vault and the site posts directory separate. Use `publish:obsidian` to copy a single Markdown or MDX file or a directory. A note must explicitly set `published: true` in its own frontmatter. Both `draft` and `private` must be absent or boolean `false`. Quoted values like `"true"`, missing opt-in and malformed frontmatter are skipped.

Replace `"notes"` with your source file or directory. Review the dry run before running the second command.

```bash
npm run publish:obsidian -- "notes" --dry-run
npm run publish:obsidian -- "notes"
```

The importer copies eligible files byte for byte and preserves subdirectories for a directory import. Identical files are skipped. A different file at the same destination or a local Git deletion stops the batch during preflight, including a dry run.

Dates and flags come from the source. Manage public attachments separately and review existing copies if you later withdraw a note. Import only creates local copies. Building, committing, pushing and publishing are separate operations.

---

## 🌍 Deployment

The build writes a static site to `dist/`. Set `site.url` to your public origin and serve the contents of `dist/` at its root. For a hosted build, use `node scripts/inkwell.mjs generate --skip-ai --skip-webhook` and configure `dist` as the output directory. The build environment must have the public posts and assets.

### GitHub Pages

Configure your own Pages publishing source or workflow. The bundled GitHub workflow synchronizes a repository to CNB. A push to `main` alone does not set up Pages. The separate `npm run deploy` command attempts a remote write via `npx gh-pages`. For local review use `npm run preview`.

### Cloudflare Pages

Set the build command and output directory above, choose Node.js 22.12.0 or later and check that the host serves `/ui/`, `/chapters.json` and `/api/posts.json` at the domain root.

---

## ⚠️ Known Limitations

- Links, assets and search requests use root-relative URLs. Hosting under a project subpath requires additional routing and asset changes.
- Search, saved reading progress and interactive controls rely on browser JavaScript. Search data and API responses reflect the most recent build.
- Review the build log for optional services. The CLI can finish even if the AI step or webhook fails.

---

## 🤝 Contributing

Bug reports and pull requests are welcome. Please open an [Issue](https://github.com/Amoswuuuu/Inkwell/issues) for bugs or feature requests.

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.

Copyright © 2018–2026 Amoswu · [Amoswuuuu/Inkwell](https://github.com/Amoswuuuu/Inkwell)
