import {
	cn,
	Input,
	SegmentedControl,
	Tuner,
	TunerColor,
	TunerNumber,
	TunerSection,
	TunerToggle,
} from "@pawkit/ui";
import * as React from "react";
import { customFrom } from "@/engine/custom";
import {
	ACCESSORIES,
	DEFAULT_CONFIG,
	defaultBark,
	headroom,
	type Palette,
	PRESETS,
} from "@/engine/model";
import type { Species } from "@/engine/sprites";
import { AiDraw } from "./ai-draw";
import { addCustom, getSavedPack, patchConfig, resumeCustom, setConfig, useConfig } from "./config";
import { Editor } from "./editor";
import { GALLERY } from "./gallery";
import { useLang, useT } from "./i18n";
import { PackMaker } from "./pack-maker";
import { PhotoDraw } from "./photo-draw";
import { Shelf } from "./shelf";
import { Sprite } from "./sprite";

const tile =
	"grid place-items-center rounded-[10px] bg-fill transition-[box-shadow,scale,background-color] duration-200 ease-spring hover:bg-fill-hover active:scale-90";
const ring = "shadow-[0_0_0_2px_var(--pk-accent)]";

const same = (a: Palette, b: Palette) =>
	a.body === b.body &&
	a.belly === b.belly &&
	a.ear === b.ear &&
	a.eye === b.eye &&
	a.nose === b.nose;

type Mode = Species | "custom";

export function Maker() {
	const t = useT();
	const lang = useLang();
	const c = useConfig();
	const [customKind, setCustomKind] = React.useState<"pixel" | "pack">(c.pack ? "pack" : "pixel");
	const [showAllGallery, setShowAllGallery] = React.useState(false);

	// Follow external pack loads (e.g. drag-and-drop .pawpal.json or /?src=…).
	React.useEffect(() => {
		if (c.pack) setCustomKind("pack");
	}, [c.pack]);

	const inCustom = Boolean(c.custom || c.pack || customKind === "pack");
	const mode: Mode = inCustom ? "custom" : c.species;
	const showPack = inCustom && (Boolean(c.pack) || customKind === "pack");

	const setColor = (k: keyof Palette) => (v: string) =>
		patchConfig({ palette: { ...c.palette, [k]: v } });
	const presets = Object.entries(PRESETS[c.species]);
	const visibleGallery = showAllGallery ? GALLERY : GALLERY.slice(0, 5);

	return (
		<Tuner
			title={t("customize")}
			onReset={() => {
				setCustomKind("pixel");
				setConfig({ ...DEFAULT_CONFIG, species: c.species, palette: presets[0][1] });
			}}
			className="w-full shrink-0 lg:w-[316px]"
		>
			<SegmentedControl
				aria-label={t("species")}
				size="sm"
				className="w-full [&>button]:flex-1"
				value={mode}
				onValueChange={(v: Mode) => {
					if (v === "custom") {
						if (customKind === "pack") {
							const saved = getSavedPack();
							if (saved) patchConfig({ pack: saved, custom: null });
							return;
						}
						resumeCustom(() => customFrom(c.species, c.palette));
						return;
					}
					setCustomKind("pixel");
					patchConfig({
						species: v,
						palette: Object.values(PRESETS[v])[0],
						custom: null,
						pack: null,
					});
				}}
				options={[
					{ value: "dog", label: t("dog") },
					{ value: "cat", label: t("cat") },
					{ value: "bunny", label: t("bunny") },
					{ value: "custom", label: t("custom") },
				]}
			/>
			{inCustom ? (
				<>
					<SegmentedControl
						aria-label={t("customMode")}
						size="sm"
						className="mt-1.5 w-full [&>button]:flex-1"
						value={showPack ? "pack" : "pixel"}
						onValueChange={(v: "pixel" | "pack") => {
							setCustomKind(v);
							if (v === "pack") {
								const saved = getSavedPack();
								if (saved && !c.pack) patchConfig({ pack: saved, custom: null });
							} else {
								resumeCustom(() => customFrom(c.species, c.palette));
							}
						}}
						options={[
							{ value: "pixel", label: t("customPixel") },
							{ value: "pack", label: t("customPack") },
						]}
					/>
					{showPack ? (
						<PackMaker />
					) : c.custom ? (
						<>
							<Shelf />
							<div className="flex gap-1.5">
								<PhotoDraw />
								<AiDraw />
							</div>
							<div className="space-y-1.5">
								<div className="flex items-center justify-between px-1.5 text-[11px] text-fg-3">
									<span>{t("gallery")}</span>
									{GALLERY.length > 5 && (
										<button
											type="button"
											onClick={() => setShowAllGallery((v) => !v)}
											className="text-fg-2 transition-colors hover:text-fg"
										>
											{showAllGallery ? t("collapse") : `${t("showAll")} (${GALLERY.length})`}
										</button>
									)}
								</div>
								<div className="grid grid-cols-5 gap-1.5">
									{visibleGallery.map((item) => {
										const label = item.name[lang === "zh" ? 0 : 1];
										const rows = item.sprite.poses.sit;
										const scale = 32 / Math.max(rows[0].length, rows.length, 16);
										return (
											<button
												key={item.id}
												type="button"
												aria-label={label}
												title={label}
												onClick={() =>
													addCustom(item.sprite, { bark: item.bark[lang === "zh" ? 0 : 1] })
												}
												className={cn(tile, "aspect-square")}
											>
												<Sprite
													config={{
														species: "dog",
														palette: DEFAULT_CONFIG.palette,
														accessory: "none",
														custom: item.sprite,
													}}
													pose="sit"
													scale={scale}
												/>
											</button>
										);
									})}
								</div>
							</div>
							<TunerSection title={t("pixels")}>
								<Editor cs={c.custom} />
							</TunerSection>
						</>
					) : null}
				</>
			) : (
				<>
					<div className="grid grid-cols-5 gap-1.5 pt-1.5">
						{presets.map(([name, p]) => (
							<button
								key={name}
								type="button"
								aria-label={name}
								title={name}
								onClick={() => patchConfig({ palette: p })}
								className={cn(tile, "aspect-square", same(p, c.palette) && ring)}
							>
								<span
									className="size-[18px] rounded-full shadow-[inset_0_0_0_0.5px_rgb(0_0_0/.12)]"
									style={{ background: `linear-gradient(135deg, ${p.body} 55%, ${p.belly} 55%)` }}
								/>
							</button>
						))}
					</div>

					<TunerSection title={t("colors")}>
						<TunerColor label={t("body")} value={c.palette.body} onChange={setColor("body")} />
						<TunerColor label={t("belly")} value={c.palette.belly} onChange={setColor("belly")} />
						<TunerColor label={t("ear")} value={c.palette.ear} onChange={setColor("ear")} />
						<TunerColor label={t("eye")} value={c.palette.eye} onChange={setColor("eye")} />
						<TunerColor label={t("nose")} value={c.palette.nose} onChange={setColor("nose")} wide />
					</TunerSection>

					<TunerSection title={t("accessory")}>
						<div className="col-span-2 grid grid-cols-3 gap-1.5">
							{ACCESSORIES.map((a) => (
								<button
									key={a}
									type="button"
									aria-label={t(a)}
									title={t(a)}
									aria-pressed={c.accessory === a}
									onClick={() => patchConfig({ accessory: a })}
									className={cn(tile, "h-[52px] overflow-hidden", c.accessory === a && ring)}
								>
									<Accessory accessory={a} />
								</button>
							))}
						</div>
					</TunerSection>
				</>
			)}

			{(!showPack || c.pack) && (
				<TunerSection title={t("behavior")}>
					<div className="col-span-2 flex h-[52px] flex-col justify-between rounded-[10px] bg-fill px-2.5 py-2">
						<label htmlFor="pawpal-bark" className="text-fg-3">
							{t("bark")}
						</label>
						<Input
							id="pawpal-bark"
							value={c.bark}
							maxLength={12}
							placeholder={defaultBark(c, lang)}
							onChange={(e) => patchConfig({ bark: e.target.value })}
							className="h-auto rounded-none bg-transparent p-0 font-medium text-[13px] hover:bg-transparent focus-visible:bg-transparent focus-visible:shadow-none"
						/>
					</div>
					{!c.pack && (
						<TunerNumber
							label={t("size")}
							value={c.size}
							min={2}
							max={6}
							unit="×"
							onChange={(size) => patchConfig({ size: Math.round(size) })}
						/>
					)}
					<TunerToggle
						label={t("follow")}
						value={c.follow}
						wide={Boolean(c.pack)}
						onChange={(follow) => patchConfig({ follow })}
					/>
				</TunerSection>
			)}
		</Tuner>
	);
}

/** Head and shoulders of the current pet wearing the accessory. */
function Accessory({ accessory }: { accessory: (typeof ACCESSORIES)[number] }) {
	const c = useConfig();
	const s = 4;
	// Line every tile up on the sprite's row 0, whatever headroom the hat needs.
	const top = (4 - headroom({ species: c.species, accessory })) * s - 6;
	return (
		<span className="relative block h-[52px] w-[44px]">
			<span className="absolute right-[-4px]" style={{ top }}>
				<Sprite config={{ ...c, accessory }} pose="sit" scale={s} />
			</span>
		</span>
	);
}
