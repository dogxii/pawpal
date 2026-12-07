import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
	DialogTrigger,
	Input,
	SegmentedControl,
	Slider,
	Switch,
	toast,
} from "@pawkit/ui";
import { ChevronRight, Copy, ImagePlus, WandSparkles } from "lucide-react";
import * as React from "react";
import { DEFAULT_CONFIG } from "@/engine/model";
import { type PetPack, processImageToPack } from "@/engine/pack";
import { applyPack } from "./config";
import { useT } from "./i18n";
import { aiImagePrompt } from "./prompt";
import { Sprite } from "./sprite";

export function readImageFile(file: File): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(url);
			resolve(img);
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error("bad image"));
		};
		img.src = url;
	});
}

function guessFrames(img: HTMLImageElement): "1" | "2" | "4" | "6" {
	const ratio = (img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);
	if (ratio >= 5.2) return "6";
	if (ratio >= 3.2) return "4";
	if (ratio >= 1.7) return "2";
	return "1";
}

function useImageInput(open: boolean, onLoaded?: (img: HTMLImageElement) => void) {
	const [img, setImg] = React.useState<HTMLImageElement | null>(null);
	const [fileName, setFileName] = React.useState("");
	const [error, setError] = React.useState(false);
	const cbRef = React.useRef(onLoaded);
	cbRef.current = onLoaded;

	const loadFile = React.useCallback(async (file?: File | null) => {
		if (!file?.type.startsWith("image/")) {
			if (file) setError(true);
			return;
		}
		setError(false);
		try {
			const loaded = await readImageFile(file);
			setImg(loaded);
			setFileName(file.name || "pasted-image.png");
			cbRef.current?.(loaded);
		} catch {
			setError(true);
		}
	}, []);

	React.useEffect(() => {
		if (!open) return;
		const onPaste = (e: ClipboardEvent) => {
			for (const item of e.clipboardData?.items ?? []) {
				if (item.type.startsWith("image/")) {
					e.preventDefault();
					void loadFile(item.getAsFile());
					return;
				}
			}
		};
		window.addEventListener("paste", onPaste);
		return () => window.removeEventListener("paste", onPaste);
	}, [open, loadFile]);

	return { img, fileName, error, loadFile };
}

function PackPreview({ pack }: { pack: PetPack }) {
	const look = { ...DEFAULT_CONFIG, pack };
	const poses =
		pack.frames <= 1
			? (["sit"] as const)
			: pack.frames === 2
				? (["sit", "stand"] as const)
				: (["sit", "stand", "run", "sleep"] as const);
	return (
		<div className="flex flex-wrap items-end justify-center gap-3">
			{poses.map((pose) => (
				<Sprite key={pose} config={look} pose={pose} scale={3.5} />
			))}
		</div>
	);
}

function ImageDropZone({
	pack,
	fileName,
	error,
	hint,
	onFile,
}: {
	pack: PetPack | null;
	fileName: string;
	error: boolean;
	hint: string;
	onFile: (file?: File | null) => void;
}) {
	const t = useT();
	const [over, setOver] = React.useState(false);
	const inputRef = React.useRef<HTMLInputElement>(null);

	return (
		<>
			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				hidden
				onChange={(e) => {
					onFile(e.target.files?.[0]);
					e.target.value = "";
				}}
			/>
			<button
				type="button"
				onClick={() => inputRef.current?.click()}
				onDragOver={(e) => {
					e.preventDefault();
					setOver(true);
				}}
				onDragLeave={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
				}}
				onDrop={(e) => {
					e.preventDefault();
					setOver(false);
					onFile(e.dataTransfer.files[0]);
				}}
				className={`flex min-h-[124px] w-full flex-col items-center justify-center gap-2 rounded-2xl px-4 py-4 text-center transition-colors ${
					over ? "bg-accent-soft" : "bg-stage hover:bg-fill/70"
				}`}
			>
				{pack ? (
					<>
						<PackPreview pack={pack} />
						<span className="max-w-full truncate text-[12px] text-fg-3">
							{fileName} · {t("photoChange")}
						</span>
					</>
				) : (
					<>
						<ImagePlus className="size-5 text-fg-3" />
						<span className="font-medium text-[13px] text-fg">{t("packPhotoDrop")}</span>
						<span className="text-[12px] text-fg-3">{error ? t("photoBad") : hint}</span>
					</>
				)}
			</button>
		</>
	);
}

/** Local photo or sprite-sheet converter with smart aspect-ratio frame detection. */
export function PackPhotoDialog({ onImported }: { onImported?: () => void }) {
	const t = useT();
	const [open, setOpen] = React.useState(false);
	const [frames, setFrames] = React.useState<"1" | "2" | "4" | "6">("1");
	const [frameSize, setFrameSize] = React.useState<"32" | "64" | "128">("64");
	const [style, setStyle] = React.useState<"pixel" | "original">("pixel");
	const [colors, setColors] = React.useState(12);
	const [removeBg, setRemoveBg] = React.useState(true);
	const { img, fileName, error, loadFile } = useImageInput(open, (loaded) => {
		setFrames(guessFrames(loaded));
	});

	const pixelize = style === "pixel";
	const pack = React.useMemo(
		() =>
			img
				? processImageToPack(img, {
						frames: Number(frames),
						frameSize: Number(frameSize),
						displayWidth: 64,
						removeBg,
						pixelize,
						colors,
						pixelated: pixelize,
					})
				: null,
		[img, frames, frameSize, removeBg, pixelize, colors],
	);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="secondary" className="flex-1">
					<ImagePlus /> {t("photoDraw")}
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-[440px]">
				<DialogTitle>{t("photoDraw")}</DialogTitle>
				<DialogDescription>{t("packPhotoHint")}</DialogDescription>

				<div className="mt-4 space-y-3">
					<ImageDropZone
						pack={pack}
						fileName={fileName}
						error={error}
						hint={t("photoSub")}
						onFile={(f) => void loadFile(f)}
					/>

					<div className="space-y-3 rounded-xl bg-fill/60 p-3 text-[13px]">
						<div className="flex items-center justify-between gap-2">
							<span className="text-fg-2">{t("packAiStyle")}</span>
							<SegmentedControl
								size="sm"
								aria-label={t("packAiStyle")}
								value={style}
								onValueChange={setStyle}
								options={[
									{ value: "pixel", label: t("packStylePixel") },
									{ value: "original", label: t("packStyleOriginal") },
								]}
							/>
						</div>
						<div className="flex items-center justify-between">
							<span className="text-fg-2">{t("photoRemoveBg")}</span>
							<Switch
								checked={removeBg}
								onCheckedChange={setRemoveBg}
								aria-label={t("photoRemoveBg")}
							/>
						</div>
					</div>

					<details className="group/adv rounded-xl bg-fill/40 px-3 py-2 text-[12.5px]">
						<summary className="flex cursor-pointer list-none items-center gap-1 text-fg-2 hover:text-fg">
							<ChevronRight className="size-3.5 transition-transform group-open/adv:rotate-90" />
							<span>{t("advanced")}</span>
							<span className="ml-auto font-mono text-[11px] text-fg-3">
								{frames}× · {frameSize}px{pixelize ? ` · ${colors}` : ""}
							</span>
						</summary>
						<div className="mt-3 space-y-2.5 pb-1">
							<div className="flex items-center justify-between gap-2">
								<span className="text-fg-2">{t("packSheetFrames")}</span>
								<SegmentedControl
									size="sm"
									aria-label={t("packSheetFrames")}
									value={frames}
									onValueChange={setFrames}
									options={[
										{ value: "1", label: "1" },
										{ value: "2", label: "2" },
										{ value: "4", label: "4" },
										{ value: "6", label: "6" },
									]}
								/>
							</div>
							<div className="flex items-center justify-between gap-2">
								<span className="text-fg-2">{t("packResolution")}</span>
								<SegmentedControl
									size="sm"
									aria-label={t("packResolution")}
									value={frameSize}
									onValueChange={setFrameSize}
									options={[
										{ value: "32", label: "32" },
										{ value: "64", label: "64" },
										{ value: "128", label: "128" },
									]}
								/>
							</div>
							{pixelize && (
								<div className="flex items-center gap-3">
									<span className="w-12 shrink-0 text-fg-2">{t("colors")}</span>
									<Slider
										min={4}
										max={24}
										step={1}
										value={[colors]}
										onValueChange={([v]) => setColors(v)}
										aria-label={t("colors")}
									/>
									<span className="w-8 text-right font-mono text-[12px] text-fg-2 tabular-nums">
										{colors}
									</span>
								</div>
							)}
						</div>
					</details>
				</div>

				<DialogFooter className="mt-5">
					<Button
						variant="primary"
						disabled={!pack}
						onClick={() => {
							if (!pack) return;
							applyPack(pack);
							onImported?.();
							setOpen(false);
							toast.success(t("packImported"));
						}}
					>
						{t("useIt")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/** AI image-generation workflow: describe → copy prompt → paste (⌘V) the 4-frame image back. */
export function PackAiDialog({ onImported }: { onImported?: () => void }) {
	const t = useT();
	const [open, setOpen] = React.useState(false);
	const [who, setWho] = React.useState("");
	const [style, setStyle] = React.useState<"pixel" | "chibi">("pixel");
	const [removeBg, setRemoveBg] = React.useState(true);
	const { img, fileName, error, loadFile } = useImageInput(open);

	const pack = React.useMemo(
		() =>
			img
				? processImageToPack(img, {
						frames: 4,
						frameSize: 64,
						displayWidth: 64,
						removeBg,
						pixelize: style === "pixel",
						colors: 16,
						pixelated: style === "pixel",
					})
				: null,
		[img, removeBg, style],
	);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="secondary" className="flex-1">
					<WandSparkles /> {t("aiDrawShort")}
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-[440px]">
				<DialogTitle>{t("packAiTitle")}</DialogTitle>
				<DialogDescription>{t("packAiHint")}</DialogDescription>

				<div className="mt-4 space-y-4">
					<div className="space-y-2.5">
						<div className="flex items-center justify-between">
							<p className="font-medium text-[13px] text-fg">1 · {t("aiWho")}</p>
							<SegmentedControl
								size="sm"
								aria-label={t("packAiStyle")}
								value={style}
								onValueChange={setStyle}
								options={[
									{ value: "pixel", label: t("packStylePixel") },
									{ value: "chibi", label: t("packStyleChibi") },
								]}
							/>
						</div>
						<div className="flex gap-2">
							<Input
								value={who}
								onChange={(e) => setWho(e.target.value)}
								placeholder={t("aiWhoPlaceholder")}
								maxLength={120}
							/>
							<Button
								variant="primary"
								className="shrink-0"
								onClick={async () => {
									try {
										await navigator.clipboard.writeText(aiImagePrompt(who, { size: 64, style }));
										toast.success(t("promptCopied"), { description: t("packAiCopiedHint") });
									} catch {
										toast.error(t("copyFailed"));
									}
								}}
							>
								<Copy /> {t("copyPrompt")}
							</Button>
						</div>
					</div>

					<div className="space-y-2">
						<p className="font-medium text-[13px] text-fg">2 · {t("packAiPaste")}</p>
						<ImageDropZone
							pack={pack}
							fileName={fileName}
							error={error}
							hint={t("packAiPasteSub")}
							onFile={(f) => void loadFile(f)}
						/>
						<div className="flex items-center justify-between px-1 pt-0.5 text-[12px] text-fg-2">
							<span>{t("photoRemoveBg")}</span>
							<Switch
								checked={removeBg}
								onCheckedChange={setRemoveBg}
								aria-label={t("photoRemoveBg")}
							/>
						</div>
					</div>
				</div>

				<DialogFooter className="mt-5">
					<Button
						variant="primary"
						disabled={!pack}
						onClick={() => {
							if (!pack) return;
							applyPack(pack);
							onImported?.();
							setOpen(false);
							toast.success(t("packImported"));
						}}
					>
						{t("useIt")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
