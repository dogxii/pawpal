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
	document.title = l === "zh" ? "PawPal — 捏一只像素小宠物" : "PawPal — Make a tiny pixel pet";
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
	title: ["捏一只像素小宠物", "Make a tiny pixel pet"],
	lede: [
		"它会住在你网站的角落：眨眼，看你的鼠标，靠近就摇尾巴。摸摸它会眯眼，甩出去会晕，然后自己走回来。",
		"It lives in the corner of your site. It blinks, watches your cursor and wags when you come close. Stroke it and it squints; throw it and it gets dizzy, then trots back.",
	],
	namePlaceholder: ["给它起个名字", "Name it"],
	stageHint: ["摸摸它", "Pet it"],
	customize: ["定制", "Customize"],
	species: ["物种", "Species"],
	dog: ["小狗", "Dog"],
	cat: ["小猫", "Cat"],
	bunny: ["小兔", "Bunny"],
	colors: ["颜色", "Colors"],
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
	bark: ["叫声", "Says"],
	size: ["大小", "Size"],
	follow: ["跟着鼠标", "Follow cursor"],
	random: ["随机", "Shuffle"],
	takeHome: ["带它回家", "Take it home"],
	embed: ["嵌入", "Embed"],
	share: ["分享", "Share"],
	export: ["导出", "Export"],
	embedHint: [
		"放进任何网页。右下角那只就是放进去之后的样子。",
		"Drop it into any page. The one in the corner is exactly what you'll get.",
	],
	shareHint: [
		"地址栏就是它的家。复制链接，别人打开就能见到它。",
		"The URL is its home. Anyone who opens the link meets this exact pet.",
	],
	copyLink: ["复制链接", "Copy link"],
	linkCopied: ["链接已复制", "Link copied"],
	copied: ["已复制", "Copied"],
	copy: ["复制", "Copy"],
	exportHint: ["透明背景，像素清晰。", "Transparent, crisp pixels."],
	png: ["PNG 头像", "PNG avatar"],
	sheet: ["Sprite sheet", "Sprite sheet"],
	svg: ["复制 SVG", "Copy SVG"],
	reactHint: [
		"用 React？PawKit 里有组件版的小狗和小猫。",
		"Using React? PawKit ships a component version of the dog and cat.",
	],
	footer: ["用 PawKit 做的", "Built with PawKit"],
	lang: ["English", "中文"],
	theme: ["切换主题", "Toggle theme"],
	meet: ["来见见", "Meet"],
	makeYours: ["捏一只你自己的", "Make your own"],
} as const;

export type Key = keyof typeof dict;

export function useT() {
	const l = useLang();
	return (k: Key) => dict[k][l === "zh" ? 0 : 1];
}
