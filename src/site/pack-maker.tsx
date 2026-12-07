import {
	Button,
	cn,
	SegmentedControl,
	TunerNumber,
	TunerSection,
	TunerToggle,
	toast,
} from "@pawkit/ui";
import { FileUp, Plus, X } from "lucide-react";
import * as React from "react";
import {
	buildPackFromImages,
	type FrameSource,
	PACK_POSES,
	type PackPoseKey,
	type PetPack,
	packDisplayHeight,
	parsePackFile,
} from "@/engine/pack";
import { applyPack, patchConfig, useConfig } from "./config";
import { type Key, useT } from "./i18n";
import { PackAiDialog, PackPhotoDialog } from "./pack-dialogs";

const POSE_LABEL: Record<PackPoseKey, Key> = {
	sit: "pose_sit",
	sitBlink: "packBlink",
	stand: "pose_stand",
	standWag: "packWag",
	run: "pose_run",
	sleep: "pose_sleep",
};

const SIZES = ["32", "64", "128", "256"] as const;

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

function loadUrl(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error("bad image"));
		img.src = src;
	});
}

function makeThumb(src: FrameSource, pixelated: boolean): string {
	const nw = src instanceof HTMLImageElement ? src.naturalWidth || src.width : src.width;
	const nh = src instanceof HTMLImageElement ? src.naturalHeight || src.height : src.height;
	const cv = Object.assign(document.createElement("canvas"), { width: 48, height: 48 });
	const ctx = cv.getContext("2d");
	if (ctx && nw && nh) {
		const s = Math.min(48 / nw, 48 / nh);
		const dw = Math.max(1, Math.round(nw * s));
		const dh = Math.max(1, Math.round(nh * s));
		ctx.imageSmoothingEnabled = !pixelated;
		ctx.drawImage(src, Math.round((48 - dw) / 2), 48 - dh, dw, dh);
	}
	return cv.toDataURL("image/png");
}

type PoseMap = Partial<Record<PackPoseKey, { img: FrameSource; thumb: string }>>;

/** Slice an existing pack's sprite sheet into per-pose canvases so a single pose can be replaced. */
async function slicePackPoses(pack: PetPack): Promise<PoseMap> {
	const sheet = await loadUrl(pack.sheet);
	const out: PoseMap = {};
	for (const k of PACK_POSES) {
		const idx = pack.poses[k];
		if (idx === undefined) continue;
		const cv = Object.assign(document.createElement("canvas"), {
			width: pack.frameWidth,
			height: pack.frameHeight,
		});
		const ctx = cv.getContext("2d");
		if (!ctx) continue;
		ctx.drawImage(
			sheet,
			idx * pack.frameWidth,
			0,
			pack.frameWidth,
			pack.frameHeight,
			0,
			0,
			pack.frameWidth,
			pack.frameHeight,
		);
		out[k] = { img: cv, thumb: makeThumb(cv, pack.pixelated) };
	}
	return out;
}

/** High-resolution PNG pack creator (32 / 64 / 128 / 256px) and `.pawpal.json` importer. */
export function PackMaker() {
	const t = useT();
	const c = useConfig();
	const pack = c.pack;

	const [frameSize, setFrameSize] = React.useState<"32" | "64" | "128" | "256">("64");
	const [pixelated, setPixelated] = React.useState(pack?.pixelated ?? true);
	const [displayWidth, setDisplayWidth] = React.useState(pack?.displayWidth ?? 64);
	const [poseImages, setPoseImages] = React.useState<PoseMap>({});

	const jsonInput = React.useRef<HTMLInputElement>(null);
	const poseInputs = React.useRef<Partial<Record<PackPoseKey, HTMLInputElement | null>>>({});

	// Keep local option controls aligned whenever a pack is loaded externally (JSON drop / AI / photo).
	React.useEffect(() => {
		if (!pack) return;
		setPixelated(pack.pixelated);
		setDisplayWidth(pack.displayWidth);
		if (SIZES.includes(String(pack.frameWidth) as (typeof SIZES)[number])) {
			setFrameSize(String(pack.frameWidth) as (typeof SIZES)[number]);
		}
	}, [pack]);

	const rebuild = React.useCallback(
		(
			nextImages: PoseMap,
			opts: { frameSize: number; displayWidth: number; pixelated: boolean },
		) => {
			const imgs: Partial<Record<PackPoseKey, FrameSource>> = {};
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
			const base: PoseMap =
				!poseImages.sit && pack
					? await slicePackPoses(pack).catch((): PoseMap => ({}))
					: poseImages;
			const next: PoseMap = { ...base, [pose]: { img, thumb: makeThumb(img, pixelated) } };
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

			<div className="flex gap-1.5">
				<PackPhotoDialog onImported={() => setPoseImages({})} />
				<PackAiDialog onImported={() => setPoseImages({})} />
			</div>

			<Button
				variant="ghost"
				size="sm"
				className="w-full text-fg-2"
				onClick={() => jsonInput.current?.click()}
			>
				<FileUp /> {t("packImportJson")}
			</Button>

			<TunerSection title={t("packFrames")}>
				<div className="col-span-2 grid grid-cols-3 gap-1.5">
					{PACK_POSES.map((pose) => {
						const manual = poseImages[pose];
						const sheetIndex = !manual && pack ? pack.poses[pose] : undefined;
						const hasThumb = Boolean(manual || sheetIndex !== undefined);
						const required = pose === "sit";
						const previewW = 36;
						const previewH = pack ? Math.min(36, packDisplayHeight(pack, previewW)) : 36;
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
										hasThumb && "bg-surface shadow-card",
									)}
								>
									{manual ? (
										<img
											src={manual.thumb}
											alt=""
											className="size-9 object-contain"
											style={{ imageRendering: pixelated ? "pixelated" : "auto" }}
										/>
									) : pack && sheetIndex !== undefined ? (
										<span
											aria-hidden
											className="block overflow-hidden"
											style={{ width: previewW, height: previewH }}
										>
											<img
												src={pack.sheet}
												alt=""
												draggable={false}
												style={{
													display: "block",
													width: previewW * pack.frames,
													height: previewH,
													maxWidth: "none",
													imageRendering: pack.pixelated ? "pixelated" : "auto",
													translate: `${-sheetIndex * previewW}px 0`,
												}}
											/>
										</span>
									) : (
										<Plus className="size-3.5 text-fg-3" />
									)}
									<span>
										{t(POSE_LABEL[pose])}
										{required && !hasThumb ? " *" : ""}
									</span>
								</button>
								{manual && pose !== "sit" && (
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
