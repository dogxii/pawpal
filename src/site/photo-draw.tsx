import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
	DialogTrigger,
	Slider,
	Switch,
} from "@pawkit/ui";
import { ImagePlus } from "lucide-react";
import * as React from "react";
import type { CustomSprite } from "@/engine/custom";
import { pixelizeImage } from "@/engine/pixelize";
import { addCustom } from "./config";
import { useT } from "./i18n";
import { Sprite } from "./sprite";

/** Turn any local image into a tiny pixel pet right in the browser. */
export function PhotoDraw() {
	const t = useT();
	const [open, setOpen] = React.useState(false);
	const [img, setImg] = React.useState<HTMLImageElement | null>(null);
	const [fileName, setFileName] = React.useState("");
	const [size, setSize] = React.useState(16);
	const [colors, setColors] = React.useState(6);
	const [removeBg, setRemoveBg] = React.useState(true);
	const [over, setOver] = React.useState(false);
	const [error, setError] = React.useState(false);
	const inputRef = React.useRef<HTMLInputElement>(null);

	const loadFile = React.useCallback((file?: File | null) => {
		if (!file?.type.startsWith("image/")) {
			if (file) setError(true);
			return;
		}
		setError(false);
		const url = URL.createObjectURL(file);
		const image = new Image();
		image.onload = () => {
			URL.revokeObjectURL(url);
			setImg(image);
			setFileName(file.name || "pasted-image.png");
		};
		image.onerror = () => {
			URL.revokeObjectURL(url);
			setError(true);
		};
		image.src = url;
	}, []);

	React.useEffect(() => {
		if (!open) return;
		const onPaste = (e: ClipboardEvent) => {
			for (const item of e.clipboardData?.items ?? []) {
				if (item.type.startsWith("image/")) {
					e.preventDefault();
					loadFile(item.getAsFile());
					return;
				}
			}
		};
		window.addEventListener("paste", onPaste);
		return () => window.removeEventListener("paste", onPaste);
	}, [open, loadFile]);

	const sprite: CustomSprite | null = React.useMemo(
		() => (img ? pixelizeImage(img, { size, colors, removeBg }) : null),
		[img, size, colors, removeBg],
	);

	const look = sprite && {
		species: "dog" as const,
		palette: {} as never,
		accessory: "none" as const,
		custom: sprite,
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="secondary" className="flex-1">
					<ImagePlus /> {t("photoDraw")}
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-[440px]">
				<DialogTitle>{t("photoDraw")}</DialogTitle>
				<DialogDescription>{t("photoHint")}</DialogDescription>

				<input
					ref={inputRef}
					type="file"
					accept="image/*"
					hidden
					onChange={(e) => {
						loadFile(e.target.files?.[0]);
						e.target.value = "";
					}}
				/>

				<div className="mt-4 space-y-4">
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
							loadFile(e.dataTransfer.files[0]);
						}}
						className={`flex min-h-[148px] w-full flex-col items-center justify-center gap-2 rounded-2xl px-4 py-5 text-center transition-colors ${
							over ? "bg-accent-soft" : "bg-stage hover:bg-fill/70"
						}`}
					>
						{look ? (
							<>
								<Sprite config={look} pose="sit" scale={5} />
								<span className="max-w-full truncate text-[12px] text-fg-3">
									{fileName} · {t("photoChange")}
								</span>
							</>
						) : (
							<>
								<ImagePlus className="size-5 text-fg-3" />
								<span className="font-medium text-[13px] text-fg">{t("packPhotoDrop")}</span>
								<span className="text-[12px] text-fg-3">
									{error ? t("photoBad") : t("photoSub")}
								</span>
							</>
						)}
					</button>

					<div className="space-y-3 rounded-xl bg-fill/60 p-3 text-[13px]">
						<div className="flex items-center gap-3">
							<span className="w-14 shrink-0 text-fg-2">{t("photoGrid")}</span>
							<Slider
								min={10}
								max={24}
								step={1}
								value={[size]}
								onValueChange={([v]) => setSize(v)}
								aria-label={t("photoGrid")}
							/>
							<span className="w-10 text-right font-mono text-[12px] text-fg-2 tabular-nums">
								{size}px
							</span>
						</div>
						<div className="flex items-center gap-3">
							<span className="w-14 shrink-0 text-fg-2">{t("colors")}</span>
							<Slider
								min={2}
								max={12}
								step={1}
								value={[colors]}
								onValueChange={([v]) => setColors(v)}
								aria-label={t("colors")}
							/>
							<span className="w-10 text-right font-mono text-[12px] text-fg-2 tabular-nums">
								{colors}
							</span>
						</div>
						<div className="flex items-center justify-between pt-0.5">
							<span className="text-fg-2">{t("photoRemoveBg")}</span>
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
						disabled={!sprite}
						onClick={() => {
							if (!sprite) return;
							addCustom(sprite);
							setOpen(false);
						}}
					>
						{t("useIt")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
