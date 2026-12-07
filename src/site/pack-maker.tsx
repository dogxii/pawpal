import { Button, cn, TunerNumber, TunerSection, TunerToggle, toast } from "@pawkit/ui";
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
import { PackAiDialog, PackPhotoDialog, readImageFile } from "./pack-dialogs";

const POSE_LABEL: Record<PackPoseKey, Key> = {
	sit: "pose_sit",
	sitBlink: "packBlink",
	stand: "pose_stand",
	standWag: "packWag",
	run: "pose_run",
	sleep: "pose_sleep",
};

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

/** High-resolution PNG pack creator (32–256px) and `.pawpal.json` importer. */
export function PackMaker() {
	const t = useT();
	const c = useConfig();
	const pack = c.pack;

	const [poseImages, setPoseImages] = React.useState<PoseMap>({});
	const jsonInput = React.useRef<HTMLInputElement>(null);
	const poseInputs = React.useRef<Partial<Record<PackPoseKey, HTMLInputElement | null>>>({});

	const rebuild = React.useCallback((nextImages: PoseMap, current: PetPack | null) => {
		const imgs: Partial<Record<PackPoseKey, FrameSource>> = {};
		for (const k of PACK_POSES) {
			if (nextImages[k]) imgs[k] = nextImages[k].img;
		}
		const built = buildPackFromImages(imgs, {
			frameSize: current?.frameWidth ?? 64,
			displayWidth: current?.displayWidth ?? 64,
			pixelated: current?.pixelated ?? true,
		});
		if (built) applyPack(built);
	}, []);

	const onPickPose = async (pose: PackPoseKey, file?: File) => {
		if (!file?.type.startsWith("image/")) {
			if (file) toast.error(t("photoBad"));
			return;
		}
		try {
			const img = await readImageFile(file);
			const base: PoseMap =
				!poseImages.sit && pack
					? await slicePackPoses(pack).catch((): PoseMap => ({}))
					: poseImages;
			const pixelated = pack?.pixelated ?? true;
			const next: PoseMap = { ...base, [pose]: { img, thumb: makeThumb(img, pixelated) } };
			if (!next.sit) next.sit = next[pose];
			setPoseImages(next);
			rebuild(next, pack ?? null);
		} catch {
			toast.error(t("photoBad"));
		}
	};

	const clearPose = (pose: PackPoseKey) => {
		const rest = { ...poseImages };
		delete rest[pose];
		setPoseImages(rest);
		if (rest.sit) rebuild(rest, pack ?? null);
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

			{!pack ? (
				<button
					type="button"
					onClick={() => jsonInput.current?.click()}
					onDragOver={(e) => e.preventDefault()}
					onDrop={(e) => {
						e.preventDefault();
						const file = e.dataTransfer.files[0];
						if (!file) return;
						if (file.name.toLowerCase().endsWith(".json")) void onPickJson(file);
						else if (file.type.startsWith("image/")) void onPickPose("sit", file);
					}}
					className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl bg-fill px-4 py-6 text-center transition-colors hover:bg-fill-hover"
				>
					<FileUp className="size-4 text-fg-3" />
					<span className="font-medium text-[13px] text-fg">{t("packEmptyTitle")}</span>
					<span className="text-[11.5px] text-fg-3 leading-relaxed">{t("packEmptyHint")}</span>
				</button>
			) : (
				<>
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
								const sheetIndex = !manual ? pack.poses[pose] : undefined;
								const hasThumb = Boolean(manual || sheetIndex !== undefined);
								const previewW = 36;
								const previewH = Math.min(36, packDisplayHeight(pack, previewW));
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
													style={{ imageRendering: pack.pixelated ? "pixelated" : "auto" }}
												/>
											) : sheetIndex !== undefined ? (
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
											<span>{t(POSE_LABEL[pose])}</span>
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
						<p className="col-span-2 px-1 text-[11px] text-fg-3">{t("packReplaceHint")}</p>
					</TunerSection>

					<TunerSection title={t("packDisplaySection")}>
						<TunerNumber
							label={t("packDisplay")}
							value={pack.displayWidth}
							min={24}
							max={160}
							step={4}
							unit="px"
							onChange={(v) => patchConfig({ pack: { ...pack, displayWidth: Math.round(v) } })}
						/>
						<TunerToggle
							label={t("packPixelated")}
							value={pack.pixelated}
							onChange={(v) => patchConfig({ pack: { ...pack, pixelated: v } })}
						/>
					</TunerSection>
				</>
			)}
		</div>
	);
}
