<div align="center">

<img src="./.github/assets/og.png" alt="PawPal" />

# PawPal

**[pet.dogxi.me](https://pet.dogxi.me)** · 捏一只像素小宠物，让它住进你的网站。

Make a tiny pixel pet that lives in the corner of your site.

</div>

它会眨眼，看你的鼠标，靠近就摇尾巴，没人理就睡着。点它会叫；鼠标在它身上来回摸摸，它会眯眼冒爱心，摸久了翻肚皮。可以拖到任何地方，位置会记住；用力一甩，它会飞出去、撞墙弹回、晕一下，再自己走回你的鼠标旁边。

It blinks, watches your cursor, wags when you come close and naps when you leave. Click to pet; stroke it (move the cursor back and forth) and it squints with little hearts, then rolls over for a belly rub. Drag to move; it remembers the spot. Throw it and it flies, bounces off the edges, gets dizzy, then trots back to your cursor.

## 任何角色 / Any character

不只是小狗小猫小兔。选「自定义」，在像素编辑器里画（可以从模板开始），或者点「让 AI 画一只」：描述它，把提示词发给你常用的 AI，再把回答贴回来。最多 20×20 像素、8 种颜色，只有「坐」是必须的，其他姿势会自动推导。标出眼睛的颜色，它就会眨眼、被摸时眯眼。画好的像素也存进分享码里，网址依然是它的家。

Not just dogs, cats and bunnies. Pick "Custom" and draw it in the pixel editor (start from a template), or "Let AI draw it": describe it, send the prompt to your own AI, paste the answer back. Up to 20×20 pixels and 8 colors; only "sit" is required, the other poses are derived. Mark the eye color and it blinks and squints like the others. The pixels live in the share code, so the URL is still its home.

格式说明（也给 agent 看）/ Format spec, also for agents: [pet-format.md](./public/pet-format.md)

## 带回家 / Use it

在 [pet.dogxi.me](https://pet.dogxi.me) 捏好以后，把这一行放进任何网页。不依赖任何框架，gzip 后约 9 KB。

Make yours on the site, then paste one line into any page. No framework, ~9 KB gzipped.

```html
<script src="https://pet.dogxi.me/embed.js" data-pet="YOUR_CODE" defer></script>
```

| 属性 / Attribute | |
| --- | --- |
| `data-pet` | 宠物代码，网站上生成 / pet code from the site |
| `data-lang` | `zh` \| `en`，默认叫声的语言 / language of the default bark |
| `data-manual` | 不自动挂载，用 `window.PawPal.mount(config)` 手动挂 / don't auto-mount |

也可以导出 PNG 头像、sprite sheet（6 个姿势）或 SVG。

You can also export a PNG avatar, a 6-pose sprite sheet, or an SVG.

用 React？[PawKit](https://ui.dogxi.me/docs/pixel-pup) 里有组件版。

Using React? There's a component version in [PawKit](https://ui.dogxi.me/docs/pixel-pup).

### README 徽章 / README badge

它也能住进 README，在里面眨眼、摇尾巴。网站「分享」里一键复制。

It can live in a README too, blinking and wagging. Copy it from Share on the site.

```md
[![PawPal](https://pet.dogxi.me/pet.svg?p=YOUR_CODE)](https://pet.dogxi.me/?p=YOUR_CODE)
```

`scale` 调大小（默认 4）/ `&scale=6` for a bigger one. 分享链接发到聊天和社交平台时，预览卡片就是这只宠物。Shared links unfurl as a card of that pet.

## 有什么 / What's inside

- 小狗、小猫、小兔，每只 6 个姿势 / dog, cat, bunny with 6 poses each
- 15 套毛色，或者自己调 5 个颜色 / 15 coats, or pick all 5 colors yourself
- 派对帽、王冠、蝴蝶结、小花、墨镜 / party hat, crown, bow, flower, shades
- 名字、叫声、大小、跟着鼠标 / name, bark, size, follow cursor
- 分享链接：设定都在 URL 里 / share links: the whole pet lives in the URL

## 开发 / Develop

```bash
bun install
bun dev
bun run build   # site → dist, embed → dist/embed.js
```

```
src/engine/   零依赖的引擎：sprites、配饰、行为、分享码、embed
              zero-dependency engine: sprites, accessories, behavior, share codes, embed
src/site/     网站，用 PawKit（npm 包 @pawkit/ui）搭的 / the site, built with @pawkit/ui
```

## License

MIT
