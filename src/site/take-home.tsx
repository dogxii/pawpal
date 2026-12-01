import { Button, cn, Tabs, TabsContent, TabsList, TabsTrigger, toast } from "@pawkit/ui";
import { ArrowUpRight, Check, Copy, Download, FileText, Grid3x3, Link2 } from "lucide-react";
import * as React from "react";
import { badgeSVG } from "@/engine/badge";
import { encodeConfig } from "@/engine/model";
import { POSES } from "@/engine/sprites";
import { shareUrl, useConfig } from "./config";
import { exportAvatar, exportSheet, svgString } from "./export";
import { useT } from "./i18n";
import { Sprite } from "./sprite";

export const ORIGIN = "https://pet.dogxi.me";

function useCopy() {
	const [copied, setCopied] = React.useState(false);
	return {
		copied,
		copy(text: string) {
			navigator.clipboard.writeText(text);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1400);
		},
	};
}

function Code({ children }: { children: string }) {
	const t = useT();
	const { copied, copy } = useCopy();
	return (
		<div className="group relative rounded-xl bg-fill">
			<pre className="whitespace-pre-wrap break-all py-3.5 pr-12 pl-4 font-mono text-[12.5px] text-fg leading-relaxed">
				<code>{children}</code>
			</pre>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={copied ? t("copied") : t("copy")}
				onClick={() => copy(children)}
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
	const c = useConfig();
	const code = encodeConfig(c);
	const embed = `<script src="${ORIGIN}/embed.js" data-pet="${code}" defer></script>`;
	const badge = `[![${c.name || "PawPal"}](${ORIGIN}/pet.svg?p=${code})](${ORIGIN}/?p=${code})`;
	const preview = React.useMemo(
		() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(badgeSVG(c, { scale: 4 }))}`,
		[c],
	);

	return (
		<section className="mx-auto w-full max-w-[720px]">
			<h2 className="mb-5 text-center font-semibold text-[22px] tracking-tight">{t("takeHome")}</h2>
			<Tabs defaultValue="embed" className="flex flex-col items-center gap-5">
				<TabsList variant="pill">
					<TabsTrigger value="embed">{t("embed")}</TabsTrigger>
					<TabsTrigger value="share">{t("share")}</TabsTrigger>
					<TabsTrigger value="export">{t("export")}</TabsTrigger>
					<TabsTrigger value="react">React</TabsTrigger>
				</TabsList>

				<TabsContent value="embed" className="w-full space-y-3">
					<Code>{embed}</Code>
					<p className="text-center text-[13px] text-fg-3">{t("embedHint")}</p>
				</TabsContent>

				<TabsContent value="share" className="flex w-full flex-col items-center gap-4">
					<p className="text-center text-[13px] text-fg-3">{t("shareHint")}</p>
					<div className="grid h-[120px] w-full max-w-[360px] place-items-center rounded-2xl bg-stage">
						<img
							src={preview}
							alt=""
							className="max-h-[88px]"
							style={{ imageRendering: "pixelated" }}
						/>
					</div>
					<div className="flex flex-wrap justify-center gap-2">
						<Button
							variant="primary"
							onClick={() => {
								navigator.clipboard.writeText(shareUrl(c));
								toast.success(t("linkCopied"));
							}}
						>
							<Link2 /> {t("copyLink")}
						</Button>
						<Button
							variant="surface"
							onClick={() => {
								navigator.clipboard.writeText(badge);
								toast.success(t("badgeCopied"), { description: t("badgeHint") });
							}}
						>
							<FileText /> {t("copyBadge")}
						</Button>
					</div>
				</TabsContent>

				<TabsContent value="export" className="flex w-full flex-col items-center gap-5">
					<div className="flex max-w-full items-end gap-3 overflow-x-auto rounded-2xl bg-stage px-5 py-4">
						{POSES.map((pose) => (
							<Sprite key={pose} config={c} pose={pose} scale={3} />
						))}
					</div>
					<div className="flex flex-wrap justify-center gap-2">
						<Button variant="surface" onClick={() => exportAvatar(c)}>
							<Download /> {t("png")}
						</Button>
						<Button variant="surface" onClick={() => exportSheet(c)}>
							<Grid3x3 /> {t("sheet")}
						</Button>
						<Button
							variant="surface"
							onClick={() => {
								navigator.clipboard.writeText(svgString(c));
								toast.success(t("copied"));
							}}
						>
							<Copy /> {t("svg")}
						</Button>
					</div>
				</TabsContent>

				<TabsContent value="react" className="w-full space-y-3">
					<Code>{`npm i @pawkit/ui\n\nimport { PixelPup } from "@pawkit/ui";\n<PixelPup species="cat" palette="midnight" />`}</Code>
					<p className="text-center text-[13px] text-fg-3">
						{t("reactHint")}{" "}
						<a
							href="https://ui.dogxi.me/docs/pixel-pup"
							className="inline-flex items-center text-fg-2 underline decoration-fg-3/50 underline-offset-4 hover:text-fg"
						>
							PawKit
							<ArrowUpRight className="size-3" />
						</a>
					</p>
				</TabsContent>
			</Tabs>
		</section>
	);
}
