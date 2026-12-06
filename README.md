<div align="center">

<img src="./.github/assets/og.png" alt="PawPal" />

# PawPal

**[pet.dogxi.me](https://pet.dogxi.me)** · 捏一只像素小宠物，挂在网站角落。

Tiny pixel pets for the corner of your site.

</div>

## 功能 / Features

- 内置小狗、小猫、小兔（各 6 套姿势）、15 套配色、5 种配饰，颜色可全自定义
- 可点击、来回摸摸（冒爱心/翻肚皮）、拖拽记位置、甩飞弹跳再走回来，闲置会打盹
- 支持自定义像素角色（最大 20×20、8 色），内置像素画板，也支持把提示词发给任意 AI 后贴回 JSON
- 零框架嵌入脚本（gzip ~9 KB）、动态 SVG README 徽章、PNG 头像 / Sprite Sheet / SVG 导出、带独立预览图的分享链接

Built-in dog, cat, and bunny (6 poses each), 15 palettes, 5 accessories, plus a 20×20 pixel editor and an AI-prompt import flow. Ships as a ~9 KB gzipped standalone embed script, animated README SVG badge, PNG/SVG exporter, and URL-encoded share links with per-pet OG cards.

格式说明 / Format spec: [pet-format.md](./public/pet-format.md)

## 嵌入网站 / Embed

在 [pet.dogxi.me](https://pet.dogxi.me) 配好后复制这一行到任意网页：

```html
<script src="https://pet.dogxi.me/embed.js" data-pet="YOUR_CODE" defer></script>
```

| 属性 / Attribute | 说明 / Description |
| --- | --- |
| `data-pet` | 网站生成的宠物代码 / pet code from the site |
| `data-lang` | `zh` \| `en`，默认叫声和右键菜单语言 / default bark & menu language |
| `data-side` | `right`（默认）\| `left`，初始角落 / starting corner |
| `data-hide-mobile` | 手机端（≤640px）自动隐藏 / hide on mobile screens |
| `data-manual` | 不自动挂载，改用 `window.PawPal.mount(config)` 手动控制 / disable auto-mount |

React 项目可用 [PawKit](https://ui.dogxi.me/docs/pixel-pup) 的 `PixelPup` 组件。

### README 徽章 / README badge

纯 SVG + CSS 动画，可直接贴进 GitHub README（`scale` 默认 4）：

```md
[![PawPal](https://pet.dogxi.me/pet.svg?p=YOUR_CODE)](https://pet.dogxi.me/?p=YOUR_CODE)
```

## 开发 / Develop

```bash
bun install
bun dev
bun test
bun run build   # site → dist, embed → dist/embed.js
```

```
src/engine/   零依赖核心引擎：sprites、配饰、交互行为、分享码、embed
src/site/     定制页，基于 @pawkit/ui
api/          Vercel Edge：/pet.svg 动态徽章、/og 分享图
```

## License

MIT
