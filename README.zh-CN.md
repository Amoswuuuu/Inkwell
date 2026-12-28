# ✒️ Inkwell 2.0.0

[English](./README.md) | **中文文档** · [更新记录](./CHANGELOG.zh-CN.md) · [从 1.x 升级](#从-1x-升级)

**人可读，机可解。**

Inkwell 2.0.0 是基于 Astro 6 的 Markdown、MDX 博客主题。读者可以从搜索结果直达章节，也可以从首页接着读。工具可以通过静态索引读取同一批公开文章。

<p align="center">
  <img src="docs/screenshots/home_light.png" width="49%" alt="Inkwell 浅色主页" />
  <img src="docs/screenshots/home_dark.png" width="49%" alt="Inkwell 深色主页" />
</p>

---

## ✨ 功能特性

| 入口 | 用法 |
|---|---|
| 首页 | 可切换列表和卡片，调整每页篇数，按分类或年份筛选。“只看原创”匹配 `原创` 标签。精选区最多展示最近的三篇 `featured: true` 文章。 |
| 归档、分类和标签 | 归档可按标题、年份或分类查找。分类和标签可按文章数、最近更新或名称排序。 |
| 阅读页 | 目录列出二至四级标题。可调字号、复制章节链接，按 Esc 退出专注阅读。在同一浏览器回到首页，可继续阅读上一篇未读完的文章。 |
| 移动端 | 底栏可打开目录、复制链接。点 **Aa** 可调字号或进入专注阅读。点封面或未带链接的正文图片可放大查看。 |
| 主题 | 可选跟随系统、浅色、深色。浏览器允许本地存储时会记住选择。 |
| 分享 | 可复制文章链接、分享到 X，设备支持时还可调起系统分享。 |

### 站内搜索

按 **Ctrl+K** 或 **Cmd+K** 打开搜索框。多个关键词用空格隔开，用上下方向键选择结果，按回车打开。命中正文时可直接跳到相应章节。

1. 搜索框按需读取 `/chapters.json`。构建时从公开文章的渲染结果提取正文和二至四级标题锚点，搜索范围还包括标题、描述、分类和标签。
2. 章节索引加载失败时，搜索框回退到 `/api/posts.json`，**只搜索文章标题**。开发模式下通常走这条路径。
3. 完整构建还在 `/pagefind/` 生成独立的 Pagefind 索引，供自定义搜索使用。内置搜索框使用上述两个 JSON 文件。

---

## 🤖 AI 入口

文章页包含 `Article` 类型的 JSON-LD。可先读 `/llms.txt` 了解入口，再按需读取以下静态文件。

| 路径 | 内容 |
|---|---|
| `/api/posts.json` | 全部公开文章的索引。按条件筛选时，在本地处理 `posts` 数组。 |
| `/api/posts/{slug}.json` | 单篇文章的元数据、可选摘要和 `body` 中的 Markdown 或 MDX 原文。 |
| `/chapters.json` | 文章数组，每篇的 `sections` 包含章节 `id`、`title` 和 `text`。 |
| `/api/search.json` | 构建时生成的最新文章快照，最多十篇。静态托管下，改变 `q`、`category`、`tag`、`limit` 参数仍会读到同一份文件。 |
| `/api/status.json` | 构建时的统计和主题版本 `themeVersion`。文章 API 单独使用 `1.0` 版数据格式。 |
| `/feed.json` 和 `/rss.xml` | JSON Feed 提供元数据、摘要和链接，RSS 含文章原文。 |

---

## 🛠️ 技术栈

| 层级 | 选择 |
|---|---|
| 框架 | Astro 6 |
| 语言 | TypeScript |
| 样式 | CSS 自定义属性与按页面加载的样式表 |
| 内容 | Astro Content Collections（glob loader） |
| 搜索 | 章节与标题索引、独立的 Pagefind 索引 |
| 评论 | Giscus |
| 配置 | js-yaml |
| 代码高亮 | rehype-pretty-code + Shiki |
| AI | OpenAI / Anthropic / Gemini API（Provider 可配置） |

---

## 📋 环境要求

- **Node.js >= 22.12.0**
- npm，安装时包含开发依赖

---

## 🚀 快速开始

在 [Inkwell 源码仓库](https://github.com/Amoswuuuu/Inkwell) 的本地副本中，确认 `package.json` 的版本为 `2.0.0`，再从项目根目录运行以下命令。

```bash
npm ci
npm run dev
```

打开 `http://localhost:4321`。

预览前先停止占用同一端口的开发服务。以下命令用于本地审核，构建时跳过 AI 预处理和 Webhook 通知。

```bash
npm test
npm run check
npm run build -- --skip-ai --skip-webhook
npm run preview
```

---

## 从 1.x 升级

1. 备份原站的 `config.yml`、文章、单页和资源，在独立目录准备 2.0 源码。以新配置为底本，逐项合入原站域名、作者、导航、页脚、许可预设和文章设置。迁入第三方服务配置前，逐项确认开关和标识。
2. 只复制已公开文章及其资源，保留文件名、子目录、日期、`abbrlink` 和标签原值。普通网站的旧文章可省略 `published`。原始 Obsidian 笔记库须与站点文章目录分开。
3. 沿用原分区和单页入口 `/`、`/archives/`、`/categories/`、`/tags/`、`/friends/`、`/about/`。分别合入关于页和友链页的内容。友链按 `## 分组名` 分组，每行写成 `- 名称 | 头像 | 网址 | 描述`。
4. 用 `site.postsPerPage` 设置新列表的默认篇数。若旧站每页 20 篇、新站每页 10 篇，设置 `site.legacyPageSize: 20`。文章及排序相同时，旧书签 `/page/2/` 仍从第 21 篇开始。省略该项时沿用 `postsPerPage`。旧路径 `/page/N/` 从第 2 页生成到最后一个有文章的页码。启用 JavaScript 后，上例地址会转为 `/?page=2&size=20#latest`。
5. 本地预览时抽查旧文章、标签、两个单页和旧分页链接。核对 `/api/posts.json` 的文章总数，再用一段只在正文出现的文字测试章节跳转。核对完成前保留原站副本。

---

## 📁 项目结构

```text
Inkwell/
├── config.yml                 # 站点、作者、文章和可选服务
├── astro.config.mjs           # 静态输出、Markdown 插件和构建钩子
├── public/ui/                 # 主题、阅读、列表和浏览器搜索
├── scripts/
│   ├── inkwell.mjs            # 命令行和构建流程
│   ├── post-source.mjs        # 内容目录和公开条件
│   ├── obsidian-publish.mjs   # 复制明确公开的笔记
│   ├── ai-preprocess.mjs      # 可选摘要生成
│   ├── chapters.mjs           # 章节索引和双链解析
│   └── markdown.mjs           # Remark 和 rehype 扩展
└── src/
    ├── components/            # 文章列表、阅读工具、搜索及第三方服务
    ├── content/
    │   ├── posts/             # 公开 Markdown 和 MDX 文章
    │   └── pages/             # about.md 和 friends.md
    ├── layouts/               # BaseLayout 和 BlogLayout
    ├── pages/                 # 页面路由、订阅和静态 API
    ├── config.ts              # 配置校验及 SITE 导出
    └── content.config.ts      # 内容集合与字段校验
```

---

## 📦 命令

> 💡 在项目目录运行 `npm link` 后，即可使用全局 `inkwell` 命令。也可以使用 `node scripts/inkwell.mjs` 或下方列出的 npm script。

### Inkwell CLI

| 命令 | 别名 | 说明 |
|---|---|---|
| `inkwell generate` | `g` | 构建静态站点、章节索引和 Pagefind 索引 |
| `inkwell build` | `b` | generate 的别名 |
| `inkwell server` | `s` | 启动 dev 服务器（热重载） |
| `inkwell preview` | `p` | 本地预览生产构建 |
| `inkwell clean` | `c` | 删除 dist/ 和 .astro/ 缓存 |
| `inkwell deploy` | `d` | 构建并尝试用 `npx gh-pages` 推送 `dist/` |
| `inkwell ai` | `a` | 运行 AI 摘要生成 |
| `inkwell lint` | `l` | 检查 Markdown 格式，追加 `--fix` 可修复部分问题 |
| `inkwell export` | `e` | 输出公开 `.md` 文章的元数据，默认 JSON，传入 `--csv` 切换为 CSV |
| `inkwell status` | `st` | 检查 `dist/` 是否存在，统计公开 `.md` 文件数 |

### NPM Scripts

| 命令 | 说明 |
|---|---|
| `npm run dev` | 在 `localhost:4321` 启动 dev 服务器 |
| `npm run build` | 依次检查 Markdown、按配置生成 AI 摘要、构建 Astro 站点和章节索引、生成 Pagefind 索引，最后按配置触发 deploy 事件的 Webhook。 |
| `npm run build:astro` | 单独执行 Astro 构建，包含章节索引钩子。生成 Pagefind 索引需执行完整构建。 |
| `npm run preview` | 通过 `npx serve` 在 4321 端口预览已有的 `dist/`。 |
| `npm run lint:md` | 检查公开 Markdown 文件。追加 `-- --fix` 会修改源文件。 |
| `npm run ai:preprocess -- --dry-run` | 启用 AI 后，列出准备处理的文章。 |
| `npm run publish:obsidian -- "notes" --dry-run` | 预览笔记目录的复制计划。 |
| `npm test` | 运行 Node 发布隔离测试和 Vitest 测试。 |
| `npm run check` | 执行 `astro check`。 |

---

## ⚙️ 配置

请在随附的 `config.yml` 里修改对应项。下方仅摘录常用字段，许可预设、日期格式等其余必填项请保留。

`site.heroImage` 指定主横幅。可选的 `site.alternateHeroImage` 填入另一张图片后才显示切换按钮。省略、留空或填入同一张图片时只显示主横幅。

```yaml
site:
  title: "我的博客"
  subtitle: '我的 tagline'
  description: 我的博客描述
  url: https://example.com
  startDate: '2024-01-01'
  timezone: Asia/Shanghai
  heroImage: https://example.com/hero.jpg
  alternateHeroImage: ''
  postsPerPage: 10
  # legacyPageSize: 20          # 旧站每页篇数不同时填写
  travellings: ''

author:
  name: 你的名字
  bio: |
    个人简介。
    两行也可以。
  avatar: /avatar.jpg            # 把头像放到 public/avatar.jpg
  language: zh-CN

social:
  github: your-github-username
  twitter: ""
  email: you@example.com

# 站点统计（Umami — 隐私友好，可自建）
# 配置指南：https://umami.is/docs/getting-started
stats:
  umami:
    enabled: false
    src: ''                      # 你的 Umami 脚本 URL
    websiteId: ''                # Umami 仪表盘中的 Website ID

siteInfo:
  showBusuanzi: false

adsense:
  enabled: false
  clientId: ''

post:
  listStyle: horizontal          # "horizontal"（左图右文）| "card"（网格，上图下文）
  math: true
  codeHighlight: true
  lineNumber: true

giscus:
  repo: ''
  repoId: ""                     # 从 giscus.app 获取
  category: Announcements
  categoryId: ""                 # 从 giscus.app 获取
  lang: zh-CN

navLinks:
  - href: /
    label: 首页
  - href: /archives
    label: 归档
  - href: /categories
    label: 分类
  - href: /tags
    label: 标签
  - href: /friends
    label: 友链
  - href: /about
    label: 关于

license:
  default: CC-BY-SA              # 文章默认协议

ai:
  enabled: false
  provider: openai               # "openai" | "anthropic" | "gemini"
  summary:
    prompt: "请将文章要点概括为一个 JSON 字符串数组。"
  description:
    autoGenerate: true           # 是否从摘要自动生成 SEO 描述
  providers:
    openai:
      apiKey: ${OPENAI_API_KEY}  # 从 .env 或环境变量读取
      model: gpt-4o-mini
      endpoint: https://api.openai.com/v1   # 或任意 OpenAI 兼容 API（DeepSeek、Ollama 等）
```

模板默认关闭第三方统计、广告和 Giscus。按需在 `stats` 下将对应服务的 `enabled` 设为 `true`。`umami` 需要 `src` 和 `websiteId`，`google`、`baidu` 需要 `id`，`cloudflare` 需要 `token`。不蒜子计数由 `siteInfo.showBusuanzi` 控制。加载 AdSense 需要同时设置 `adsense.enabled: true` 和 `adsense.clientId`。

### 💬 配置 Giscus

1. 在 GitHub 仓库开启 **Discussions**
2. 安装 [Giscus GitHub App](https://github.com/apps/giscus) 到仓库
3. 访问 [giscus.app](https://giscus.app)，填写仓库信息，复制 `repoId` 和 `categoryId`
4. 填写 `giscus.repo`（`owner/repo`）、`repoId`、`category`、`categoryId`。标识留空时评论关闭，启用后按页面路径关联讨论。

---

## ✍️ 撰写文章

在独立的站点文章目录编写 Markdown 或 MDX，默认目录为 `src/content/posts/`。`content.postsDir` 可填相对项目根目录的路径或绝对路径，环境变量 `INKWELL_POSTS_DIR` 优先。两者都只能指向整理好的站点文章目录，不能指向原始 Obsidian 笔记库或库内子目录。

每篇文章都需要 `title` 和 `date`。普通网站旧文章可省略 `published`，填写时须为 YAML 布尔值 `true` 才能公开。`draft` 和 `private` 可省略，填写时均须为布尔值 `false`。加载器在渲染前排除草稿、私密文章和标为 `published: false` 的文章。

### Frontmatter 参考

```yaml
---
title: 文章标题
date: 2024-06-01
updated: 2024-06-15           # 可选：最后更新日期
cover: https://example.com/cover.jpg
categories:
  - 教程                    # 多个分类必须用数组形式
tags:
  - astro
  - typescript
description: 一段简短的描述，用于 SEO 和社交分享。
ai_summary:                   # 由 inkwell ai 自动生成；也可手动填写
  - 核心要点一
  - 核心要点二
  - 核心要点三
draft: false
private: false
published: true
license: CC-BY-SA             # 使用 config.yml 中定义的预设；留空则用默认
abbrlink: abc123              # 可选：自定义 URL slug
---
```

### 文章路径和标签

- 文章路径为 `/posts/{slug}/`。优先取非空的 `abbrlink`，否则使用 Astro 内容条目 ID。多级 slug 如 `guides/setup` 对应 `/posts/guides/setup/` 和 `/api/posts/guides/setup.json`。请保持 slug 唯一，生成链接时逐段编码。
- 多个分类和标签建议使用 YAML 列表。旧写法 `tags: astro, writing` 按英文逗号拆分，字符串形式的分类仍作为一个值处理。
- `/categories/{name}/` 和 `/tags/{tag}/` 使用经过 URL 编码的原值。例如 `y2026` 显示为 `2026`，链接仍为 `/tags/y2026/`。迁移时保留原标签值。

### Markdown 插件

支持 GFM 表格、脚注、任务列表、KaTeX 公式、Shiki 高亮和 Mermaid 图表。`post.math`、`post.codeHighlight`、`post.lineNumber` 分别控制公式、高亮和行号。代码块可换行、复制。标为 `mermaid` 的代码块可渲染为图表并展开查看源码，渲染失败时保留源码。

```markdown
> [!NOTE]- 阅读提示
> 这个提示框默认折叠。

::: details 示例
用 ==高亮== 标记重点。
:::

[[guides/setup#安装|安装指南]]
```

构建时，双链按公开文章的 slug 或唯一标题匹配，还可指定二至四级标题或其 ID。重名文章请用 slug。找不到目标时保留文字。跨文章链接请在构建后预览核对。

### 📜 协议字段

`license` 字段支持：

- **预设键**（字符串）：如 `CC-BY-SA`、`MIT`、`CC0` — 解析为 `config.yml` 的 `license.presets`
- **别名**（字符串）：如 `DEFAULT`、`CC`、`GPL` — 解析为 `config.yml` 的 `license.aliases`
- **自定义对象**：
  ```yaml
  license:
    name: 我的自定义协议
    url: https://example.com/license
    notice: 自定义复用声明
  ```

---

## 🤖 AI 摘要

Inkwell 支持三种 AI Provider 生成文章摘要：

| Provider | 配置键 | 兼容 API 示例 |
|---|---|---|
| **OpenAI** | `openai` | GPT-4o-mini、DeepSeek、Ollama、任意 OpenAI 兼容端点 |
| **Anthropic** | `anthropic` | Claude 3 Haiku、任意 Anthropic 兼容端点 |
| **Gemini** | `gemini` | Google Gemini 2.0 Flash |

### 使用方法

AI 预处理默认关闭。将 `ai.enabled` 设为 `true`，选择 `ai.provider`，在环境变量或本地 `.env` 中按需配置 `OPENAI_API_KEY`、`ANTHROPIC_API_KEY` 或 `GEMINI_API_KEY`。

```bash
npm run ai:preprocess -- --dry-run
npm run ai:preprocess
```

第一条命令仅列出候选文章，跳过模型调用和文件写入。第二条命令把符合条件的公开文章发给所选服务，将摘要写回 `ai_summary`。需要保留原有描述时，设置 `ai.description.autoGenerate: false`。已有非空摘要数组的文章默认跳过，追加 `-- --force` 可重新生成。关闭生成后，阅读页仍会展示已有摘要。

---

## 📝 Obsidian 集成

原始笔记库与站点文章目录须彼此独立。`publish:obsidian` 可从单个 Markdown、MDX 文件或整个目录复制笔记。**仅复制在自身 frontmatter 中明确写有 `published: true` 的笔记**，且 `draft`、`private` 均须省略或为布尔值 `false`。带引号的字符串 `"true"`、缺少公开标记或头部解析失败的笔记都会跳过。

将 `"notes"` 替换为源文件或目录。先运行第一条命令预演，核对清单后再运行第二条。

```bash
npm run publish:obsidian -- "notes" --dry-run
npm run publish:obsidian -- "notes"
```

脚本原样复制符合条件的文件。按目录导入时保留子目录结构。内容相同的目标文件会跳过。目标文件内容不同或 Git 记录了本地删除时，预检会中止整批导入，预演也会报告冲突。

文章日期和公开标记沿用原文。公开附件需另行整理，撤回笔记时也要检查站点已有副本。导入仅在本地创建副本，构建、提交、推送和发布须另行操作。

---

## 🌍 部署

构建产物位于 `dist/`。将 `site.url` 设为实际站点地址，把 `dist/` 内的文件放在域名根路径。使用托管平台构建时，可将构建命令设为 `npm run build -- --skip-ai --skip-webhook`，输出目录设为 `dist`。构建环境须能读取公开文章和资源。

### GitHub Pages

需自行配置 Pages 发布来源或工作流。随附的 GitHub 工作流用于同步仓库到 CNB，仅推送到 `main` 不会配置 Pages。单独执行 `npm run deploy` 会尝试通过 `npx gh-pages` 写入远端。本地审核使用 `npm run preview`。

### Cloudflare Pages

按上文设置构建命令和输出目录，选择 Node.js 22.12.0 或更高版本。检查域名根路径下的 `/ui/` 静态资源、`/chapters.json` 和 `/api/posts.json` 是否可读取。

---

## ⚠️ 已知限制

- 站内链接、资源和搜索请求使用根路径。托管到项目子路径时还需适配路由和资源地址。
- 搜索、续读和交互控件依赖浏览器 JavaScript。搜索索引和静态 API 反映最近一次构建的内容。
- AI 预处理或 Webhook 失败时，命令行仍可能完成构建。启用这些服务后须单独核对日志。

---

## 🤝 贡献

欢迎提交 Bug 修复和 Pull Request。请到 [Issues](https://github.com/Amoswuuuu/Inkwell/issues) 页面提交问题或功能请求。

---

## 📄 许可证

MIT — 详见 [LICENSE](LICENSE)。

Copyright © 2018–2026 Amoswu · [Amoswuuuu/Inkwell](https://github.com/Amoswuuuu/Inkwell)
