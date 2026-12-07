import {
	Button,
	cn,
	SegmentedControl,
	TunerNumber,
	TunerSection,
	TunerToggle,
	toast,
} from "@pawkit/ui";
import { FileUp, Grid2x2, Plus, X } from "lucide-react";
import * as React from "react";
import {
	buildPackFromImages,
	PACK_POSES,
	type PackPoseKey,
	packFromSpriteSheet,
	parsePackFile,
} from "@/engine/pack";
import { applyPack, patchConfig, useConfig } from "./config";
import { type Key, useT } from "./i18n";

const POSE_LABEL: Record<PackPoseKey, Key> = {
	sit: "pose_sit",
	sitBlink: "packBlink",
	stand: "pose_stand",
	standWag: "packWag",
	run: "pose_run",
	sleep: "pose_sleep",
};

const SIZES = ["32", "64", "128", "256"] as const;
const SHEET_COUNTS = ["2", "4", "6"] as const;

function loadImage(file: File): Promise<HTMLImageElement> {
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

/** High-resolution PNG pack creator (32 / 64 / 128 / 256px) and `.pawpal.json` importer. */
export function PackMaker() {
	const t = useT();
	const c = useConfig();
	const pack = c.pack;

	const [frameSize, setFrameSize] = React.useState<"32" | "64" | "128" | "256">("64");
	const [pixelated, setPixelated] = React.useState(pack?.pixelated ?? true);
	const [displayWidth, setDisplayWidth] = React.useState(pack?.displayWidth ?? 64);
	const [sheetFrames, setSheetFrames] = React.useState<"2" | "4" | "6">("4");
	const [poseImages, setPoseImages] = React.useState<
		Partial<Record<PackPoseKey, { img: HTMLImageElement; thumb: string }>>
	>({});

	const jsonInput = React.useRef<HTMLInputElement>(null);
	const sheetInput = React.useRef<HTMLInputElement>(null);
	const poseInputs = React.useRef<Partial<Record<PackPoseKey, HTMLInputElement | null>>>({});

	const rebuild = React.useCallback(
		(
			nextImages: Partial<Record<PackPoseKey, { img: HTMLImageElement; thumb: string }>>,
			opts: { frameSize: number; displayWidth: number; pixelated: boolean },
		) => {
			const imgs: Partial<Record<PackPoseKey, HTMLImageElement>> = {};
			for (const k of PACK_POSES) {
				if (nextImages[k]) imgs[k] = nextImages[k].img;
			}
			const built = buildPackFromImages(imgs, opts);
			if (built) applyPack(built);
		},
		[],
	);

	const onPickPose = async (pose: PackPoseKey, file?: File) => {
		if (!file?.type.startsWith("image/")) {
			if (file) toast.error(t("photoBad"));
			return;
		}
		try {
			const img = await loadImage(file);
			const next = { ...poseImages, [pose]: { img, thumb: img.src } };
			// Also populate a crisp data URL thumb so preview survives revoke.
			const cv = Object.assign(document.createElement("canvas"), { width: 48, height: 48 });
			const ctx = cv.getContext("2d");
			if (ctx) {
				const s = Math.min(48 / img.naturalWidth, 48 / img.naturalHeight);
				const dw = Math.max(1, Math.round(img.naturalWidth * s));
				const dh = Math.max(1, Math.round(img.naturalHeight * s));
				ctx.imageSmoothingEnabled = !pixelated;
				ctx.drawImage(img, Math.round((48 - dw) / 2), 48 - dh, dw, dh);
				next[pose] = { img, thumb: cv.toDataURL("image/png") };
			}
			// If `sit` isn't set yet, use the first uploaded image as `sit` so the pet works immediately.
			if (!next.sit) next.sit = next[pose];
			setPoseImages(next);
			rebuild(next, { frameSize: Number(frameSize), displayWidth, pixelated });
		} catch {
			toast.error(t("photoBad"));
		}
	};

	const clearPose = (pose: PackPoseKey) => {
		const rest = { ...poseImages };
		delete rest[pose];
		setPoseImages(rest);
		if (rest.sit) {
			rebuild(rest, { frameSize: Number(frameSize), displayWidth, pixelated });
		}
	};

	const onPickJson = async (file?: File) => {
		if (!file) return;
		try {
			const parsed = parsePackFile(JSON.parse(await file.text()));
			if (!parsed) {
				toast.error(t("packBadJson"));
				return;
			}
			setPoseImages({});
			setPixelated(parsed.pack.pixelated);
			setDisplayWidth(parsed.pack.displayWidth);
			applyPack(parsed.pack, {
				name: parsed.name,
				bark: parsed.bark,
				follow: parsed.follow,
			});
			toast.success(t("packImported"));
		} catch {
			toast.error(t("packBadJson"));
		}
	};

	const onPickSheet = async (file?: File) => {
		if (!file?.type.startsWith("image/")) {
			if (file) toast.error(t("photoBad"));
			return;
		}
		try {
			const img = await loadImage(file);
			const built = packFromSpriteSheet(img, {
				frames: Number(sheetFrames),
				displayWidth,
				pixelated,
			});
			if (!built) {
				toast.error(t("photoBad"));
				return;
			}
			setPoseImages({});
			applyPack(built);
			toast.success(t("packImported"));
		} catch {
			toast.error(t("photoBad"));
		}
	};

	const updateOption = (next: {
		frameSize?: "32" | "64" | "128" | "256";
		pixelated?: boolean;
		displayWidth?: number;
	}) => {
		const fs = next.frameSize ?? frameSize;
		const px = next.pixelated ?? pixelated;
		const dw = next.displayWidth ?? displayWidth;
		if (next.frameSize !== undefined) setFrameSize(fs);
		if (next.pixelated !== undefined) setPixelated(px);
		if (next.displayWidth !== undefined) setDisplayWidth(dw);

		if (poseImages.sit) {
			rebuild(poseImages, { frameSize: Number(fs), displayWidth: dw, pixelated: px });
		} else if (pack) {
			patchConfig({ pack: { ...pack, pixelated: px, displayWidth: dw } });
		}
	};

	return (
		<div className="space-y-3 pt-1">
			<input
				ref={jsonInput}
				type="file"
				accept=".json,.pawpal.json,application/json"
				hidden
				onChange={(e) => {
					void onPickJson(e.target.files?.[0]);
					e.target.value = "";
				}}
			/>
			<input
				ref={sheetInput}
				type="file"
				accept="image/*"
				hidden
				onChange={(e) => {
					void onPickSheet(e.target.files?.[0]);
					e.target.value = "";
				}}
			/>

			<div className="flex gap-1.5">
				<Button variant="secondary" className="flex-1" onClick={() => jsonInput.current?.click()}>
					<FileUp /> {t("packImportJson")}
				</Button>
				<Button variant="secondary" className="flex-1" onClick={() => sheetInput.current?.click()}>
					<Grid2x2 /> {t("packImportSheet")}
				</Button>
			</div>

			<div className="flex items-center justify-between px-1 text-[11px] text-fg-3">
				<span>{t("packSheetFrames")}</span>
				<SegmentedControl
					size="sm"
					aria-label={t("packSheetFrames")}
					value={sheetFrames}
					onValueChange={setSheetFrames}
					options={SHEET_COUNTS.map((n) => ({ value: n, label: `${n}` }))}
				/>
			</div>

			<TunerSection title={t("packFrames")}>
				<div className="col-span-2 grid grid-cols-3 gap-1.5">
					{PACK_POSES.map((pose) => {
						const item = poseImages[pose];
						const required = pose === "sit";
						return (
							<div key={pose} className="relative">
								<input
									ref={(el) => {
										poseInputs.current[pose] = el;
									}}
									type="file"
									accept="image/*"
									hidden
									onChange={(e) => {
										void onPickPose(pose, e.target.files?.[0]);
										e.target.value = "";
									}}
								/>
								<button
									type="button"
									onClick={() => poseInputs.current[pose]?.click()}
									onDragOver={(e) => e.preventDefault()}
									onDrop={(e) => {
										e.preventDefault();
										void onPickPose(pose, e.dataTransfer.files[0]);
									}}
									className={cn(
										"flex h-[68px] w-full flex-col items-center justify-center gap-1 rounded-[10px] bg-fill px-1.5 text-[11px] text-fg-2 transition-colors hover:bg-fill-hover",
										item && "bg-surface shadow-card",
									)}
								>
									{item ? (
										<img
											src={item.thumb}
											alt=""
											className="size-9 object-contain"
											style={{ imageRendering: pixelated ? "pixelated" : "auto" }}
										/>
									) : (
										<Plus className="size-3.5 text-fg-3" />
									)}
									<span>
										{t(POSE_LABEL[pose])}
										{required && !item ? " *" : ""}
									</span>
								</button>
								{item && pose !== "sit" && (
									<button
										type="button"
										aria-label={t("delete")}
										onClick={() => clearPose(pose)}
										className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-raised text-fg-3 shadow-float hover:text-fg"
									>
										<X className="size-2.5" strokeWidth={2.5} />
									</button>
								)}
							</div>
						);
					})}
				</div>
				<p className="col-span-2 px-1 text-[11px] text-fg-3">{t("packFramesHint")}</p>
			</TunerSection>

			<TunerSection title={t("packResolution")}>
				<div className="col-span-2">
					<SegmentedControl
						size="sm"
						aria-label={t("packResolution")}
						className="w-full [&>button]:flex-1"
						value={frameSize}
						onValueChange={(v) => updateOption({ frameSize: v })}
						options={SIZES.map((s) => ({ value: s, label: `${s}` }))}
					/>
				</div>
				<TunerNumber
					label={t("packDisplay")}
					value={displayWidth}
					min={24}
					max={160}
					step={4}
					unit="px"
					onChange={(v) => updateOption({ displayWidth: Math.round(v) })}
				/>
				<TunerToggle
					label={t("packPixelated")}
					value={pixelated}
					onChange={(v) => updateOption({ pixelated: v })}
				/>
			</TunerSection>
		</div>
	);
}
