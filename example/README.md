# Inkwell 2.1.1 示例站点

项目根目录的默认配置会展示四篇文章，包括中英文手册和排版示例。这里另备三篇短文，用于体验卡片首页、跨文章双链和数学公式。

## 本地预览

先在一个全新的 Inkwell 2.1.1 副本中操作。使用 Node.js 22.12.0 或更高版本，在项目根目录安装依赖。

```bash
npm ci
```

直接体验默认站点时，可以跳过下面两项。想看三篇短文时，在这个新副本中完成两项替换。

1. 将 `example/config.yml` 复制到根目录作为 `config.yml`。文件中的 `content.postsDir` 指向 `example/posts`，请清除当前终端中已有的 `INKWELL_POSTS_DIR` 覆盖值。
2. 将 `example/pages/about.md` 和 `example/pages/friends.md` 复制到 `src/content/pages/` 对应位置。

在项目根目录执行静态构建和预览。

```bash
node scripts/inkwell.mjs generate --skip-ai --skip-webhook
npm run preview
```

打开 `http://localhost:4321/`。示例站应有三篇文章和两个分类。搜索“傅里叶变换”可以进入公式文章。在欢迎文章里点击“代码示例”，可以跳到另一篇文章的代码块。

## 用于自己的站点

将 `site.url` 改为实际域名根地址，设置作者资料，并将 `content.postsDir` 改为自己的公开文章目录。准备公开的资源放在 `public/`。重新构建后，静态文件位于 `dist/`。

使用 GitHub Pages 时需自行设置构建与发布流程。仓库自带的 GitHub Actions 工作流用于同步到 CNB。域名子路径托管、旧文章迁移、第三方服务和发布前检查见[中文手册](../README.zh-CN.md)。

## 2.1.1 示例验收／Example checks

默认背景为 `/landscapes/043.webp`，本地图库含 `/landscapes/001.webp` 至 `/landscapes/056.webp` 共５６张图。`site.heroImage` 和 `site.alternateHeroImage` 可配置自定义图片。打开选图器，选择图片后刷新，检查记忆与“恢复默认”。侧栏先列１２个标签，其余可原位展开，“全部”进入标签页。构建按公开文章年份生成 `/archives/年份/`。浏览器、Apple、PWA、Feed 和导航统一使用蓝色墨滴图形。

The default background is 043 in a 56-image local gallery. Custom `site.heroImage` and `site.alternateHeroImage` are supported. Check selection persistence and reset, the 12-tag sidebar with in-place expansion and All, generated `/archives/{year}/` pages, and matching blue ink-drop branding.

`siteInfo.showBusuanzi` 默认 false。开启后，核对每页只发起一次统计请求；有效结果会自动保存站点 PV、UV 和按路径隔离的本篇阅读量。报错、超时或无效响应时应显示带采集时间的有效历史结果，迟到的有效结果应恢复；既无有效历史、也无有效配置快照，且未收到有效响应时显示“暂不可用”。分别检查 `siteInfo.statStyle: block`、`text`。Busuanzi is off by default. When enabled, check one request per page, saved site PV/UV and path-specific post views, timestamped valid history after errors, timeouts or invalid responses, recovery on a late valid response, and the unavailable state with neither valid history nor a configured snapshot. Check both block and text styles.

站长可选填 `siteInfo.busuanziSnapshot` 的 `sitePv`、`siteUv` 和 `capturedAt`，只用本域名同一次真实读数。PV、UV 须为非负安全整数且 PV ≥ UV；带时区的 ISO 8601 采集时间要加引号。核对构建后的站点卡片首次访问即显示配置快照，并与浏览器历史择新。历史数据不会补记访问。An optional snapshot uses one genuine, same-time reading for this domain. Verify quoted timezone-aware `capturedAt`, non-negative safe integers with PV ≥ UV, first-visit site-card output and selection of the newer valid site snapshot or browser history. Historical counts do not retroactively record visits.

### 演示教程／Demo tutorial

`/lab/` 展示光的偏振，三维第一次点击才本地按需加载 Three.js r180。将 `src/demos/polarization/index.html` 复制到文章相邻的 `polarization/index.html`，保存为自包含 UTF-8 HTML，再把下例内部围栏复制进 Markdown 或 MDX 正文。

`/lab/` demonstrates light polarization and loads local Three.js r180 on the first 3D click. Copy the bundled source to `polarization/index.html` beside an article, then paste the inner fence into its Markdown or MDX body.

````markdown
```inkwell-demo
src: ./polarization/index.html
title: 光的偏振／Light polarization
alt: 调节相位差，观察轨迹变化。Change the phase difference and observe the trajectory.
```
````

直接引用内置演示可用下例。Use the following to embed the bundled experiment directly.

````markdown
```inkwell-demo
src: inkwell:polarization
title: 光的偏振／Light polarization
alt: 调整参数并按需打开三维视图。Adjust parameters and optionally open the 3D view.
```
````

HTML 内可调用本地桥接接口。Use the local bridge inside the HTML.

```html
<script type="module">
  const THREE = await window.inkwell.three();
  // Create your scene here; call this from a 3D button for click-to-load behavior.
</script>
```

沙箱仅授予 `allow-scripts`。CSS、JS 内联，图片用 data URL，禁止外部网络，三维失败降级由作品自行实现，参考内置源码。普通 html/js 围栏继续展示代码。四反引号保护本教程中的示例围栏。

The sandbox grants only `allow-scripts`. Inline CSS and JS, use data URLs for images and implement your own 3D fallback. External network requests are blocked. Ordinary html/js fences display code; four outer backticks keep these tutorial fences inert.

Obsidian 只复制明确公开文章（`published: true`，`draft`、`private` 缺省或 false）明确引用的演示 HTML，其他普通附件另行复制，冲突保护沿用旧逻辑。RSS 发送标题与说明图注，代码保存在仅供沙箱读取的独立静态 JSON，文章 API 保留原 Markdown／MDX。

Obsidian copies demo HTML only when explicitly referenced by an explicitly public article. Copy other attachments separately; existing conflict protection applies. RSS carries captions, executable HTML stays in sandbox-only static JSON, and article APIs retain the original Markdown or MDX.

从２．０迁移时保留配置、文章和自定义 `public/logo.svg`、`public/logo.png`，同步本地图库后核对以上入口。图标 URL 版本参数随发布刷新，已安装 PWA 的图标需客户端更新。For a 2.0 upgrade, preserve configuration, articles and custom logo files, include the local gallery, and verify these entry points. Release-versioned icon URLs refresh cache keys; installed PWA icons depend on client refresh.
