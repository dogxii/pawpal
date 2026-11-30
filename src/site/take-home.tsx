import { ArrowUpRight, Check, Copy, Download, Grid3x3, Link2 } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { encodeConfig } from "@/engine/model";
import { POSES } from "@/engine/sprites";
import { cn } from "@/lib/utils";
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
					<Button
						variant="primary"
						onClick={() => {
							navigator.clipboard.writeText(shareUrl(c));
							toast.success(t("linkCopied"));
						}}
					>
						<Link2 /> {t("copyLink")}
					</Button>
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
					<Code>npx shadcn@latest add https://ui.dogxi.me/r/pixel-pup.json</Code>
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
