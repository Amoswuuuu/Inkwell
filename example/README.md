# Inkwell 2.0 示例站点

项目根目录的默认配置会展示四篇文章，包括中英文手册和排版示例。这里另备三篇短文，用于体验卡片首页、跨文章双链和数学公式。

## 本地预览

先在一个全新的 Inkwell 2.0 副本中操作。使用 Node.js 22.12.0 或更高版本，在项目根目录安装依赖。

```bash
npm ci
```

直接体验默认站点时，可以跳过下面两项。想看三篇短文时，在这个新副本中完成两项替换。

1. 将 `example/config.yml` 复制到根目录作为 `config.yml`。文件中的 `content.postsDir` 指向 `example/posts`，请清除当前终端中已有的 `INKWELL_POSTS_DIR` 覆盖值。
2. 将 `example/pages/about.md` 和 `example/pages/friends.md` 复制到 `src/content/pages/` 对应位置。

在项目根目录执行静态构建和预览。

```bash
npm run build -- --skip-ai --skip-webhook
npm run preview
```

打开 `http://localhost:4321/`。示例站应有三篇文章和两个分类。搜索“傅里叶变换”可以进入公式文章。在欢迎文章里点击“代码示例”，可以跳到另一篇文章的代码块。

## 用于自己的站点

将 `site.url` 改为实际域名根地址，设置作者资料，并将 `content.postsDir` 改为自己的公开文章目录。准备公开的资源放在 `public/`。重新构建后，静态文件位于 `dist/`。

使用 GitHub Pages 时需自行设置构建与发布流程。仓库自带的 GitHub Actions 工作流用于同步到 CNB。域名子路径托管、旧文章迁移、第三方服务和发布前检查见[中文手册](../README.zh-CN.md)。
