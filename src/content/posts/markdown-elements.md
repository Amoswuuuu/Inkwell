---
title: Markdown 排版与特性测试
date: 2024-05-20
cover: https://cdn.jsdelivr.net/gh/volantis-x/cdn-wallpaper-minimalist/2020/007.jpg
categories:
  - 测试
tags:
  - markdown
  - typography
description: 这里汇总了 Markdown 的基础和进阶元素，以检查主题的最终渲染效果。
draft: false
published: true
---

为了保证阅读时的视觉体验，这篇页面展示了标准的 Markdown 排版效果。

## 文本与段落

这是一段普通的正文文本。在正文中，你可以使用**加粗文字**，或者*斜体文字*，甚至是~~删除线~~。如果你想强调某些词，还可以加上高亮或者标注。对于行内代码，比如 `System.out.println("Hello");` 也能正常显示。

> 这是一段引用文本（Blockquote）。
> 引用文本通常用于转述他人的言论，或是特别摘录的句子。左侧通常会有一个边缘修饰。

## 列表

### 无序列表

* 苹果 (Apple)
* 香蕉 (Banana)
  * 香蕉皮
  * 香蕉肉
* 葡萄 (Grape)

### 有序列表

1. 准备代码。
2. 配置好 `config.yml` 文件。
3. 运行 `npm run build`，本地预览生成的页面。

### 任务清单

- [x] 核对文章标题和日期
- [ ] 阅读 [[hello-inkwell|主题入门]]，试一试代码换行与复制

## 表格

在 Inkwell 中表格也会进行响应式和滚动条处理。

| 项目 | 版本 | 描述 |
| --- | --- | --- |
| Node.js | >= 22.12.0 | Astro 6.x 要求的运行环境 |
| Astro | 6.x | 驱动整个网站的底层框架 |
| Pagefind | 1.x | 构建可供静态站点使用的全文索引 |

## 提示与注意

> [!TIP] 章节链接
> 把鼠标移到小标题上，可以复制指向这一节的链接。也可以从搜索框直接跳到对应段落。

> [!NOTE]- 展开阅读批注
> 输入两对等号可以为文本加上==高亮==，也可以插入脚注。[^notes]

## 数学与图表

比较正方形与圆的面积时，半径为 $r$ 的圆面积是 $\pi r^2$。把它放进边长为 $2r$ 的正方形中，可得

$$
\frac{S_{\text{circle}}}{S_{\text{square}}}
=\frac{\pi r^2}{(2r)^2}=\frac{\pi}{4}
$$

```mermaid
flowchart LR
  A[写作] --> B[本地预览]
  B --> C{检查通过}
  C -->|是| D[发布]
  C -->|否| A
```

## 交互实验

先选 0°，再将相位差拖到 90°，观察白点的轨迹。切换到三维，拖动图像查看同一时刻不同位置的电场。

```inkwell-demo
src: inkwell:polarization
title: 光的偏振
alt: 两个同频、等幅、相互垂直的电场分量叠加时，相差 0° 得到直线，相差 45° 得到椭圆，相差 90° 得到圆。
```

[^notes]: 阅读时，点击脚注序号可以定位到相应注释。

这里是标准的分割线：

---

最后，点击页面任何图片也会触发默认的 **Lightbox** 画廊模式。你能在各种终端体验这套清爽的主题。
