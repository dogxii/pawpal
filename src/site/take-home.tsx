import {
	Button,
	cn,
	Input,
	SegmentedControl,
	Switch,
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
	toast,
} from "@pawkit/ui";
import { ArrowUpRight, Check, ChevronRight, Copy, Download, Link2 } from "lucide-react";
import * as React from "react";
import { badgeSVG } from "@/engine/badge";
import { encodeConfig, type Palette, type PetConfig, PRESETS } from "@/engine/model";
import { shareUrl, useConfig } from "./config";
import { exportPackJson, slugName } from "./export";
import { useLang, useT } from "./i18n";
import { Sprite } from "./sprite";

export const ORIGIN = "https://pet.dogxi.me";

async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}

function useCopy() {
	const [copied, setCopied] = React.useState(false);
	const timer = React.useRef(0);
	React.useEffect(() => () => clearTimeout(timer.current), []);
	return {
		copied,
		async copy(text: string) {
			if (!(await copyText(text))) return false;
			setCopied(true);
			clearTimeout(timer.current);
			timer.current = window.setTimeout(() => setCopied(false), 1400);
			return true;
		},
	};
}

const samePalette = (a: Palette, b: Palette) =>
	a.body === b.body &&
	a.belly === b.belly &&
	a.ear === b.ear &&
	a.eye === b.eye &&
	a.nose === b.nose;

const PAWKIT_PALETTES = new Set(["shiba", "cream", "cocoa", "husky", "midnight", "ginger"]);

/** True only when the pet can be represented faithfully by PawKit's lightweight <PixelPup />. */
function supportsPawKitLite(c: PetConfig) {
	return (
		!c.pack && !c.custom && (c.species === "dog" || c.species === "cat") && c.accessory === "none"
	);
}

/** Build a ready-to-paste lightweight <PixelPup /> snippet for basic dog/cat configs. */
function pawkitLiteSnippet(c: PetConfig) {
	const species = c.species === "cat" ? "cat" : "dog";
	const props: string[] = [];
	if (species === "cat") props.push('species="cat"');
	const preset = Object.entries(PRESETS[species]).find(([, p]) => samePalette(p, c.palette))?.[0];
	const defaultPreset = species === "cat" ? "ginger" : "shiba";
	if (preset && PAWKIT_PALETTES.has(preset)) {
		if (preset !== defaultPreset) props.push(`palette="${preset}"`);
	} else {
		const p = c.palette;
		props.push(
			`palette={{ body: "${p.body}", belly: "${p.belly}", ear: "${p.ear}", eye: "${p.eye}", nose: "${p.nose}" }}`,
		);
	}
	if (c.bark) props.push(`bark=${JSON.stringify(c.bark)}`);
	if (c.size !== 3) props.push(`size={${c.size}}`);
	if (c.follow) props.push("follow");
	const jsx = props.length ? `<PixelPup ${props.join(" ")} />` : "<PixelPup />";
	return `npm i @pawkit/ui\n\nimport { PixelPup } from "@pawkit/ui";\n${jsx}`;
}

/** Build a StrictMode-safe React component that loads the full PawPal embed script. */
function reactEmbedSnippet(opts: {
	isPack: boolean;
	code: string;
	packFile: string;
	side: "left" | "right";
	hideMobile: boolean;
}) {
	const lines = [
		'import { useEffect } from "react";',
		"",
		"export function PawPal() {",
		"  useEffect(() => {",
		'    if (document.getElementById("pawpal-embed")) return;',
		'    const s = document.createElement("script");',
		'    s.id = "pawpal-embed";',
		`    s.src = "${ORIGIN}/embed.js";`,
		opts.isPack ? `    s.dataset.src = "${opts.packFile}";` : `    s.dataset.pet = "${opts.code}";`,
		...(opts.side === "left" ? ['    s.dataset.side = "left";'] : []),
		...(opts.hideMobile ? ['    s.dataset.hideMobile = "";'] : []),
		"    s.defer = true;",
		"    document.body.appendChild(s);",
		"  }, []);",
		"  return null;",
		"}",
	];
	return lines.join("\n");
}

/** Build a self-contained self-hosted prompt for coding agents (Cursor, Claude Code, Codex, etc.). */
function llmPrompt(opts: {
	lang: "zh" | "en";
	isPack: boolean;
	localEmbed: string;
	packFile: string;
}) {
	if (opts.lang === "zh") {
		const step1 = opts.isPack
			? `1. 下载运行脚本到本地静态目录（如 \`public/pawpal.js\`），并将我下载的 \`${opts.packFile.slice(1)}\` 放到 \`public${opts.packFile}\`：\n   \`curl -fsSL ${ORIGIN}/embed.js -o public/pawpal.js\``
			: `1. 下载运行脚本到本地静态目录（如 \`public/pawpal.js\`）：\n   \`curl -fsSL ${ORIGIN}/embed.js -o public/pawpal.js\``;
		return [
			"帮我在当前网站项目里接入一只 PawPal 角落像素宠物（本地自托管，不依赖外部 CDN）：",
			"",
			step1,
			"2. 在网站全局入口中引入：",
			"",
			"```html",
			opts.localEmbed,
			"```",
			"",
			"接入要求：",
			'- 根据当前项目框架放到对应静态目录与全局 HTML 入口（Vite / Astro / 纯 HTML 放根模板；Next.js App Router 用 `next/script` 的 `strategy="afterInteractive"` 放在 `app/layout.tsx`；React / Vue SPA 挂载一次并加防重复判断，避免 StrictMode 或切页重复挂载）。',
			"- 保留全部 `data-*` 属性完整，不影响现有页面样式与布局。",
		].join("\n");
	}
	const step1 = opts.isPack
		? `1. Download the runtime script into the site's static public folder (e.g. \`public/pawpal.js\`) and place my downloaded \`${opts.packFile.slice(1)}\` at \`public${opts.packFile}\`:\n   \`curl -fsSL ${ORIGIN}/embed.js -o public/pawpal.js\``
		: `1. Download the runtime script into the site's static public folder (e.g. \`public/pawpal.js\`):\n   \`curl -fsSL ${ORIGIN}/embed.js -o public/pawpal.js\``;
	return [
		"Add a self-hosted PawPal corner pixel pet to this website (zero external runtime dependency):",
		"",
		step1,
		"2. Include it in the site's global HTML entry:",
		"",
		"```html",
		opts.localEmbed,
		"```",
		"",
		"Requirements:",
		'- Use the right static directory and global entry for this framework (root HTML for Vite / Astro / static sites; `next/script` with `strategy="afterInteractive"` in `app/layout.tsx` for Next.js App Router; a single guarded mount in React / Vue SPAs so StrictMode or route changes never mount duplicates).',
		"- Keep all `data-*` attributes intact and avoid affecting existing layout or styles.",
	].join("\n");
}

function Code({ children }: { children: string }) {
	const t = useT();
	const { copied, copy } = useCopy();
	return (
		<div className="relative rounded-xl bg-fill">
			<pre className="whitespace-pre-wrap break-all py-3.5 pr-12 pl-4 font-mono text-[12.5px] text-fg leading-relaxed">
				<code>{children}</code>
			</pre>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={copied ? t("copied") : t("copy")}
				onClick={async () => {
					if (!(await copy(children))) toast.error(t("copyFailed"));
				}}
				className="absolute top-2.5 right-2.5"
			>
				<span className="relative size-3.5">
					<Copy
						className={cn(
							"absolute inset-0 transition-[opacity,scale] duration-200",
							copied && "scale-50 opacity-0",
						)}
					/>
					<Check
						className={cn(
							"absolute inset-0 text-success transition-[opacity,scale] duration-200 ease-spring",
							!copied && "scale-50 opacity-0",
						)}
					/>
				</span>
			</Button>
		</div>
	);
}

export function TakeHome() {
	const t = useT();
	const lang = useLang();
	const c = useConfig();
	const isPack = Boolean(c.pack);
	const canUseLite = supportsPawKitLite(c);
	const [tab, setTab] = React.useState("ai");
	const [reactMode, setReactMode] = React.useState<"full" | "lite">("full");
	const [side, setSide] = React.useState<"right" | "left">("right");
	const [hideMobile, setHideMobile] = React.useState(false);
	const [badgeScale, setBadgeScale] = React.useState<"3" | "4" | "6">("4");
	const [hostedUrl, setHostedUrl] = React.useState("");

	const activeTab = isPack && tab === "readme" ? "ai" : tab;
	const effectiveReactMode = canUseLite ? reactMode : "full";

	const code = isPack ? "" : encodeConfig(c);
	const packFile = `/${slugName(c)}.pawpal.json`;
	const buildEmbed = (src: string) =>
		`<script ${[
			`src="${src}"`,
			isPack ? `data-src="${packFile}"` : `data-pet="${code}"`,
			side === "left" ? 'data-side="left"' : "",
			hideMobile ? "data-hide-mobile" : "",
			"defer",
		]
			.filter(Boolean)
			.join(" ")}></script>`;
	const localEmbed = buildEmbed("/pawpal.js");
	const cdnEmbed = buildEmbed(`${ORIGIN}/embed.js`);

	const scaleParam = badgeScale === "4" ? "" : `&scale=${badgeScale}`;
	const badge = `[![${c.name || "PawPal"}](${ORIGIN}/pet.svg?p=${code}${scaleParam})](${ORIGIN}/?p=${code})`;
	const preview = React.useMemo(
		() =>
			isPack
				? ""
				: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
						badgeSVG(c, { scale: Number(badgeScale) }),
					)}`,
		[c, badgeScale, isPack],
	);

	const hostedShare =
		hostedUrl.trim() && /^https?:\/\//i.test(hostedUrl.trim())
			? `${ORIGIN}/?src=${encodeURIComponent(hostedUrl.trim())}`
			: "";

	return (
		<section className="mx-auto w-full max-w-[720px]">
			<h2 className="mb-5 text-center font-semibold text-[22px] tracking-tight">{t("takeHome")}</h2>
			<Tabs value={activeTab} onValueChange={setTab} className="flex flex-col items-center gap-5">
				<TabsList variant="pill">
					<TabsTrigger value="ai">{t("aiPromptTab")}</TabsTrigger>
					{!isPack && <TabsTrigger value="readme">{t("readme")}</TabsTrigger>}
					<TabsTrigger value="share">{t("share")}</TabsTrigger>
					<TabsTrigger value="react">React</TabsTrigger>
				</TabsList>

				<TabsContent value="ai" className="w-full space-y-3">
					{isPack && (
						<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-fill/60 px-4 py-3 text-[13px]">
							<span className="text-fg-2">{t("aiPackStep1")}</span>
							<Button variant="primary" size="sm" onClick={() => exportPackJson(c)}>
								<Download /> {t("downloadPack")}
							</Button>
						</div>
					)}
					<Code>{llmPrompt({ lang, isPack, localEmbed, packFile })}</Code>
					<div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-[13px] text-fg-2">
						<div className="flex items-center gap-2">
							<span>{t("corner")}</span>
							<SegmentedControl
								size="sm"
								aria-label={t("corner")}
								value={side}
								onValueChange={setSide}
								options={[
									{ value: "left", label: t("cornerLeft") },
									{ value: "right", label: t("cornerRight") },
								]}
							/>
						</div>
						<div className="flex items-center gap-2">
							<label htmlFor="pawpal-hide-mobile" className="cursor-pointer">
								{t("hideMobile")}
							</label>
							<Switch
								id="pawpal-hide-mobile"
								checked={hideMobile}
								onCheckedChange={setHideMobile}
							/>
						</div>
					</div>
					<p className="text-center text-[13px] text-fg-3">{t("aiPromptHint")}</p>
					<details className="group/manual w-full rounded-xl bg-fill/45 px-3.5 py-2.5 text-[12.5px]">
						<summary className="flex cursor-pointer list-none items-center gap-1 text-fg-2 hover:text-fg">
							<ChevronRight className="size-3.5 transition-transform group-open/manual:rotate-90" />
							<span>{t("manualHtmlToggle")}</span>
						</summary>
						<div className="mt-2.5">
							<Code>{cdnEmbed}</Code>
						</div>
					</details>
				</TabsContent>

				{!isPack && (
					<TabsContent value="readme" className="flex w-full flex-col items-center gap-4">
						<div className="grid h-[128px] w-full max-w-[360px] place-items-center rounded-2xl bg-stage">
							<img
								src={preview}
								alt=""
								className="max-h-[104px]"
								style={{ imageRendering: "pixelated" }}
							/>
						</div>
						<div className="flex items-center gap-2 text-[13px] text-fg-2">
							<span>{t("size")}</span>
							<SegmentedControl
								size="sm"
								aria-label={t("size")}
								value={badgeScale}
								onValueChange={setBadgeScale}
								options={[
									{ value: "3", label: "3×" },
									{ value: "4", label: "4×" },
									{ value: "6", label: "6×" },
								]}
							/>
						</div>
						<div className="w-full">
							<Code>{badge}</Code>
						</div>
						<p className="text-center text-[13px] text-fg-3">{t("readmeHint")}</p>
					</TabsContent>
				)}

				<TabsContent value="share" className="flex w-full flex-col items-center gap-4">
					<div className="grid h-[120px] w-full max-w-[360px] place-items-center rounded-2xl bg-stage">
						<Sprite config={c} pose="sit" scale={5} />
					</div>
					{isPack ? (
						<div className="flex w-full max-w-[460px] flex-col items-center gap-3">
							<Button variant="primary" onClick={() => exportPackJson(c)}>
								<Download /> {t("downloadPack")}
							</Button>
							<p className="text-center text-[13px] text-fg-3">{t("packShareHint")}</p>
							<details className="group/host w-full rounded-xl bg-fill/50 px-3.5 py-2.5 text-[12.5px]">
								<summary className="flex cursor-pointer list-none items-center gap-1 text-fg-2 hover:text-fg">
									<ChevronRight className="size-3.5 transition-transform group-open/host:rotate-90" />
									<span>{t("packHostedToggle")}</span>
								</summary>
								<div className="mt-2.5 flex gap-2">
									<Input
										value={hostedUrl}
										onChange={(e) => setHostedUrl(e.target.value)}
										placeholder="https://raw.githubusercontent.com/…/pet.pawpal.json"
										aria-label={t("packHostedUrl")}
									/>
									<Button
										variant="surface"
										disabled={!hostedShare}
										className="shrink-0"
										onClick={async () => {
											if (hostedShare && (await copyText(hostedShare)))
												toast.success(t("linkCopied"));
											else toast.error(t("copyFailed"));
										}}
									>
										<Link2 /> {t("copyLink")}
									</Button>
								</div>
							</details>
						</div>
					) : (
						<>
							<Button
								variant="primary"
								onClick={async () => {
									if (await copyText(shareUrl(c))) toast.success(t("linkCopied"));
									else toast.error(t("copyFailed"));
								}}
							>
								<Link2 /> {t("copyLink")}
							</Button>
							<p className="text-center text-[13px] text-fg-3">{t("shareHint")}</p>
						</>
					)}
				</TabsContent>

				<TabsContent value="react" className="w-full space-y-3">
					{canUseLite && (
						<div className="flex justify-center">
							<SegmentedControl
								size="sm"
								aria-label="React mode"
								value={effectiveReactMode}
								onValueChange={setReactMode}
								options={[
									{ value: "full", label: t("reactFull") },
									{ value: "lite", label: t("reactLite") },
								]}
							/>
						</div>
					)}
					{isPack && (
						<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-fill/60 px-4 py-3 text-[13px]">
							<span className="text-fg-2">1 · {t("packStep1")}</span>
							<Button variant="primary" size="sm" onClick={() => exportPackJson(c)}>
								<Download /> {t("downloadPack")}
							</Button>
						</div>
					)}
					<Code>
						{effectiveReactMode === "lite"
							? pawkitLiteSnippet(c)
							: reactEmbedSnippet({ isPack, code, packFile, side, hideMobile })}
					</Code>
					<p className="text-center text-[13px] text-fg-3">
						{effectiveReactMode === "lite" ? (
							<>
								{t("reactLiteHint")}{" "}
								<a
									href="https://ui.dogxi.me/docs/pixel-pup"
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center text-fg-2 underline decoration-fg-3/50 underline-offset-4 hover:text-fg"
								>
									PawKit
									<ArrowUpRight className="size-3" />
								</a>
							</>
						) : (
							<>
								{t("reactFullHint")}{" "}
								<a
									href="https://ui.dogxi.me/docs/pixel-pup"
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center text-fg-2 underline decoration-fg-3/50 underline-offset-4 hover:text-fg"
								>
									{t("reactLiteNote")} PawKit
									<ArrowUpRight className="size-3" />
								</a>
							</>
						)}
					</p>
				</TabsContent>
			</Tabs>
		</section>
	);
}
