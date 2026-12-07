import { createStore, useStore } from "./store";

export type Lang = "zh" | "en";

const initial = (): Lang => {
	const saved = localStorage.getItem("pawpal-lang");
	if (saved === "zh" || saved === "en") return saved;
	return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
};

const lang = createStore<Lang>(initial());

function apply(l: Lang) {
	document.documentElement.lang = l === "zh" ? "zh-CN" : "en";
	document.title = l === "zh" ? "PawPal — 捏一只像素小宠物" : "PawPal — Tiny pixel pets";
}
apply(lang.get());

export function setLang(next: Lang) {
	localStorage.setItem("pawpal-lang", next);
	apply(next);
	lang.set(next);
}
export const getLang = lang.get;
export const useLang = () => useStore(lang);

const dict = {
	title: ["捏一只像素小宠物", "Make a pixel pet"],
	lede: [
		"放在自己网站的角落。点它、摸它、拖着甩出去都行。",
		"For the corner of your site. Click, stroke, or drag it around.",
	],
	namePlaceholder: ["起个名字", "Name"],
	stageHint: ["点一下试试", "Poke it"],
	stageTip: [
		"点它互动 · 来回摸摸冒爱心 · 右下角那只可以拖着甩出去",
		"Click to poke · Stroke for hearts · Drag or throw the corner pet",
	],
	poseAuto: ["自动", "Auto"],
	customize: ["外观", "Customize"],
	species: ["物种", "Species"],
	dog: ["小狗", "Dog"],
	cat: ["小猫", "Cat"],
	bunny: ["小兔", "Bunny"],
	custom: ["自定义", "Custom"],
	customMode: ["自定义方式", "Custom mode"],
	customPixel: ["像素画板", "Pixel editor"],
	customPack: ["高清图片", "Image pack"],
	showAll: ["全部", "All"],
	collapse: ["收起", "Less"],
	advanced: ["微调参数", "Fine-tune"],
	pixels: ["像素", "Pixels"],
	packEmptyTitle: ["导入 .pawpal.json 或透明 PNG", "Import .pawpal.json or PNG"],
	packEmptyHint: [
		"支持 32–256px 图片与 AI 生图，导出单个配置文件即可挂到自己网站。",
		"32–256px PNGs or AI sprites — export one config file to host on your site.",
	],
	packImportJson: ["导入其他 .pawpal.json", "Import another .pawpal.json"],
	packSheetFrames: ["横向帧数", "Frames"],
	packPhotoHint: [
		"本地处理、不上传。支持单张图或横向多帧雪碧图，会自动识别帧数并去纯色背景。",
		"Processed locally. Supports single images or horizontal sprite sheets with auto frame detection.",
	],
	packPhotoDrop: ["点击、拖入或 ⌘V 粘贴图片", "Click, drop, or paste (⌘V) an image"],
	packAiTitle: ["用 AI 生成 4 帧宠物", "Generate a 4-frame pet with AI"],
	packAiHint: [
		"复制提示词发给 ChatGPT / Gemini 等生图模型，把生成的 4 帧横图直接 ⌘V 粘贴回来。",
		"Copy the prompt into ChatGPT, Gemini, or any image model, then paste (⌘V) the 4-frame image back.",
	],
	packAiCopiedHint: [
		"发给生图 AI，再复制生成的图片回来 ⌘V 粘贴",
		"Send to your image AI, then copy & paste (⌘V) the result here",
	],
	packAiStyle: ["风格", "Style"],
	packStylePixel: ["像素风", "Pixel art"],
	packStyleOriginal: ["保留原图", "Original"],
	packStyleChibi: ["Q 版插画", "Chibi"],
	packAiPaste: ["粘贴或上传 AI 生成的图片", "Paste or upload the generated image"],
	packAiPasteSub: [
		"自动切 4 帧、去白底并底部对齐",
		"Auto-slices 4 frames, strips background & aligns feet",
	],
	packFrames: ["姿势帧", "Pose frames"],
	packReplaceHint: [
		"点击或拖入图片可单独替换某一帧。",
		"Click or drop an image on any slot to replace that frame.",
	],
	packBlink: ["眨眼", "Blink"],
	packWag: ["摇尾", "Wag"],
	packResolution: ["帧尺寸", "Frame size"],
	packDisplaySection: ["显示", "Display"],
	packDisplay: ["显示宽度", "Width"],
	packPixelated: ["像素锐利", "Pixelated"],
	packImported: ["配置已加载", "Pack loaded"],
	packBadJson: ["无法读取该 .pawpal.json 文件", "Invalid .pawpal.json file"],
	dropPackOverlay: ["松开即可导入 .pawpal.json", "Drop .pawpal.json to open"],
	downloadPack: ["下载 .pawpal.json", "Download .pawpal.json"],
	packStep1: [
		"下载配置文件放到你的网站目录（如 public/）",
		"Save the config file to your site (e.g. public/)",
	],
	packStep2: ["贴入页面 HTML", "Paste into your HTML"],
	packEmbedHint: [
		"右键宠物可随时收起，手机端可按需隐藏。",
		"Visitors can right-click to hide it, or disable on mobile above.",
	],
	packShareHint: [
		"直接发送文件给朋友，对方拖进本页即可打开试玩。",
		"Send the file to a friend — they can drop it right onto this page.",
	],
	packHostedToggle: ["已有托管链接？生成在线预览网址", "Already hosted? Make a preview link"],
	packHostedUrl: ["托管后的 .pawpal.json 链接", "Hosted .pawpal.json URL"],
	packDownloadSheet: ["下载雪碧图 PNG", "Download sheet PNG"],
	myPets: ["已保存", "Saved"],
	myPet: ["自定义宠物", "Custom pet"],
	newPet: ["新建", "New"],
	delete: ["删除", "Delete"],
	undoDelete: ["撤销删除", "Undo delete"],
	pose: ["姿势", "Pose"],
	pose_sit: ["坐", "Sit"],
	pose_stand: ["站", "Stand"],
	pose_run: ["跑", "Run"],
	pose_sleep: ["睡", "Sleep"],
	canvas: ["画布", "Canvas"],
	editHint: ["右键擦除 · Alt 取色", "Right-click to erase · Alt-click to pick"],
	derivedHint: ["由坐姿自动生成，动笔即单独编辑", "Auto-generated from Sit · draw to edit"],
	ownPose: ["已单独编辑", "Edited"],
	followSit: ["恢复自动", "Reset to auto"],
	eraser: ["橡皮", "Eraser"],
	color: ["颜色", "Color"],
	changeColor: ["再次点击改色", "Click again to edit color"],
	addColor: ["新增颜色", "Add color"],
	undo: ["撤销", "Undo"],
	isEye: ["设为眼睛", "Mark as eye"],
	width: ["宽", "Width"],
	height: ["高", "Height"],
	gallery: ["角色库", "Characters"],
	photoDraw: ["图片转像素", "From image"],
	photoHint: [
		"在浏览器本地转成像素图，不会上传。导入后可以在画板里微调。",
		"Converted locally in your browser — nothing is uploaded. Tweak pixels in the editor after.",
	],
	photoSub: ["支持 PNG、JPG、WebP", "PNG, JPG, WebP"],
	photoBad: ["请选择有效的图片文件", "Please choose a valid image file"],
	photoChange: ["点击更换", "Click to change"],
	photoGrid: ["尺寸", "Grid"],
	photoRemoveBg: ["自动去纯色背景", "Strip solid background"],
	aiDrawShort: ["AI 生成", "AI prompt"],
	aiDraw: ["用 AI 生成像素", "Generate with AI"],
	aiHint: [
		"复制提示词发给任意 AI，把返回的 JSON 贴回来，再在编辑器里微调像素。",
		"Copy the prompt into any AI, paste the JSON back, then tweak pixels in the editor.",
	],
	aiWho: ["想画什么", "What to draw"],
	aiWhoPlaceholder: ["戴耳机的小企鹅、橘猫…", "A penguin in headphones, orange cat…"],
	copyPrompt: ["复制提示词", "Copy prompt"],
	promptCopied: ["提示词已复制", "Prompt copied"],
	promptCopiedHint: ["发给 AI，把返回的 JSON 贴到下面", "Send to your AI and paste the JSON below"],
	aiPaste: ["粘贴返回的 JSON", "Paste JSON"],
	aiPastePlaceholder: [
		"直接整段粘贴，会自动提取里面的 JSON",
		"Paste the whole reply — the JSON is extracted automatically",
	],
	aiPreview: ["预览", "Preview"],
	aiBad: [
		"解析失败，需要包含 palette 和 sit 的完整 JSON",
		"Couldn't parse JSON (needs palette and sit)",
	],
	formatSpec: ["格式说明", "Format spec"],
	useIt: ["导入", "Import"],
	colors: ["配色", "Colors"],
	body: ["身体", "Body"],
	belly: ["肚子", "Belly"],
	ear: ["耳朵", "Ears"],
	eye: ["眼睛", "Eyes"],
	nose: ["鼻子", "Nose"],
	accessory: ["配饰", "Accessory"],
	none: ["无", "None"],
	hat: ["派对帽", "Party hat"],
	crown: ["王冠", "Crown"],
	bow: ["蝴蝶结", "Bow"],
	flower: ["小花", "Flower"],
	glasses: ["墨镜", "Shades"],
	behavior: ["行为", "Behavior"],
	bark: ["叫声", "Text"],
	size: ["大小", "Size"],
	follow: ["跟随鼠标", "Follow cursor"],
	random: ["随机", "Shuffle"],
	takeHome: ["放到你的网站", "Use it"],
	aiPromptTab: ["给 AI", "For AI"],
	aiPromptHint: [
		"复制整段发给 Cursor、Claude Code、Codex 等 AI 工具，会自动把脚本下到本地并按框架接好。右键宠物可收起。",
		"Paste into Cursor, Claude Code, or Codex — it downloads the script locally and wires it into your stack. Right-click pet to hide.",
	],
	aiPackStep1: [
		"先下载配置文件放到项目的 public/ 目录",
		"Download the config file into your project's public/ folder first",
	],
	manualHtmlToggle: ["不用 AI？查看手动 HTML 代码", "Not using AI? Show manual HTML snippet"],
	readme: ["README", "README"],
	share: ["分享", "Share"],
	embedHint: [
		"贴进 HTML 即可，效果和右下角这只一样。右键宠物可收起。",
		"Paste into any HTML page — same as the corner pet. Right-click to hide.",
	],
	corner: ["初始位置", "Corner"],
	cornerLeft: ["左下", "Left"],
	cornerRight: ["右下", "Right"],
	hideMobile: ["手机端隐藏", "Hide on mobile"],
	readmeHint: [
		"纯 SVG 动画，贴进 GitHub README 即可眨眼摇尾巴。",
		"Pure SVG animation — paste into a GitHub README to blink and wag.",
	],
	shareHint: [
		"配置都在链接里，打开即见，发到聊天里会带预览图。",
		"Everything is encoded in the URL, including the link preview card.",
	],
	copyLink: ["复制链接", "Copy link"],
	linkCopied: ["链接已复制", "Link copied"],
	copied: ["已复制", "Copied"],
	copyFailed: ["复制失败，请手动复制", "Couldn't copy — please copy manually"],
	copy: ["复制", "Copy"],
	exportHint: ["透明背景 PNG / SVG。", "Transparent PNG & SVG."],
	png: ["PNG 头像", "PNG avatar"],
	sheet: ["Sprite sheet", "Sprite sheet"],
	svg: ["复制 SVG", "Copy SVG"],
	reactFull: ["完整版 (embed.js)", "Full (embed.js)"],
	reactLite: ["轻量组件 (@pawkit/ui)", "Lite (@pawkit/ui)"],
	reactFullHint: [
		"保留当前宠物的全部外观、配饰、高清图片包与抛掷互动；StrictMode 下不会重复挂载。",
		"Keeps your exact pet, accessories, image packs, and throw physics. Safe in React StrictMode.",
	],
	reactLiteHint: [
		"PawKit 的 <PixelPup /> 是轻量原生 React 组件（仅支持基础小狗/小猫，不含配饰、自定义像素与抛掷物理）：",
		"PawKit's <PixelPup /> is a lightweight React component (basic dog/cat only — no accessories, custom sprites, or throw physics):",
	],
	reactLiteNote: [
		"只需轻量原生小狗/小猫组件？见",
		"Only need a lightweight dog/cat component? See",
	],
	footer: ["PawKit", "PawKit"],
	lang: ["English", "中文"],
	theme: ["切换主题", "Toggle theme"],
	makeYours: ["捏一只自己的", "Make your own"],
} as const;

export type Key = keyof typeof dict;

export function useT() {
	const l = useLang();
	return (k: Key) => dict[k][l === "zh" ? 0 : 1];
}
