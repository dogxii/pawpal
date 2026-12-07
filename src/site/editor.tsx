import { cn, SegmentedControl, TunerNumber } from "@pawkit/ui";
import { Eraser, Eye, Plus, Undo2 } from "lucide-react";
import * as React from "react";
import {
	CUSTOM_COLORS,
	CUSTOM_MAX,
	type CustomSprite,
	customFrom,
	customRows,
} from "@/engine/custom";
import { PRESETS } from "@/engine/model";
import { type Pose, SPECIES } from "@/engine/sprites";
import { getConfig, patchConfig, useSlot } from "./config";
import { useT } from "./i18n";

const LETTERS = "abcdefghijkl";
const EDIT_POSES = ["sit", "stand", "run", "sleep"] as const;
type EditPose = (typeof EDIT_POSES)[number];
const BOARD = 276;

const swatch =
	"relative grid size-7 shrink-0 place-items-center rounded-full transition-[box-shadow,scale] duration-200 ease-spring active:scale-90";
const tool =
	"grid h-8 flex-1 place-items-center gap-1 rounded-[10px] bg-fill text-fg-2 transition-[background-color,color,scale] duration-150 hover:bg-fill-hover hover:text-fg active:scale-95 disabled:pointer-events-none disabled:opacity-40";

function cellsOf(rows: readonly string[], palette: string[]) {
	const byColor = new Map<string, string>();
	rows.forEach((row, y) => {
		[...row].forEach((ch, x) => {
			if (ch === ".") return;
			const fill = palette[LETTERS.indexOf(ch)];
			byColor.set(fill, `${byColor.get(fill) ?? ""}M${x} ${y}h1v1h-1z`);
		});
	});
	return [...byColor].map(([fill, d]) => <path key={fill} fill={fill} d={d} />);
}

/** Pad or crop: height at the top (feet stay put), width on the right. */
function resize(cs: CustomSprite, w: number, h: number): CustomSprite {
	const poses: CustomSprite["poses"] = { ...cs.poses };
	for (const k of Object.keys(poses) as Pose[]) {
		let rows = (poses[k] as string[]).map((r) => r.padEnd(w, ".").slice(0, w));
		rows =
			rows.length < h
				? [...Array(h - rows.length).fill(".".repeat(w)), ...rows]
				: rows.slice(rows.length - h);
		poses[k] = rows;
	}
	return { ...cs, poses };
}

const openPicker = (el: HTMLInputElement | null) => {
	if (!el) return;
	try {
		if (typeof el.showPicker === "function") el.showPicker();
		else el.click();
	} catch {
		el.click();
	}
};

/** Draw a pet pixel by pixel. Everything is undoable; right click erases, Alt click picks a color. */
export function Editor({ cs }: { cs: CustomSprite }) {
	const t = useT();
	const [pose, setPose] = React.useState<EditPose>("sit");
	const [ink, setInk] = React.useState(0); // palette index, -1 = eraser
	const [hover, setHover] = React.useState<[number, number] | null>(null);
	const history = React.useRef<CustomSprite[]>([]);
	const [canUndo, setCanUndo] = React.useState(false);
	const stroke = React.useRef<{ last: [number, number]; ch: string; saved: boolean } | null>(null);
	const pickers = React.useRef<(HTMLInputElement | null)[]>([]);

	// Switching to another saved pet: its own history, a color it has.
	const slot = useSlot();
	const lastSlot = React.useRef(slot);
	React.useEffect(() => {
		if (lastSlot.current && lastSlot.current !== slot) {
			history.current = [];
			setCanUndo(false);
		}
		lastSlot.current = slot;
	}, [slot]);
	React.useEffect(() => {
		if (ink >= cs.palette.length) setInk(0);
	}, [ink, cs.palette.length]);

	const rows = customRows(cs, pose);
	const w = rows[0].length;
	const h = rows.length;
	const cell = Math.floor(BOARD / Math.max(w, h, 12));
	const derived = pose !== "sit" && !cs.poses[pose];

	const set = (next: CustomSprite) => patchConfig({ custom: next });
	const snapshot = () => {
		history.current = [...history.current.slice(-49), getConfig().custom as CustomSprite];
		setCanUndo(true);
	};
	const undo = React.useCallback(() => {
		const prev = history.current.pop();
		if (prev) patchConfig({ custom: prev });
		setCanUndo(history.current.length > 0);
	}, []);

	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const el = e.target as HTMLElement;
			if (el.closest("input, textarea, [contenteditable]")) return;
			if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
				e.preventDefault();
				undo();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [undo]);

	const paint = (points: [number, number][], ch: string) => {
		const cur = getConfig().custom;
		if (!cur) return;
		const grid = customRows(cur, pose).map((r) => [...r]);
		let changed = false;
		for (const [x, y] of points) {
			if (grid[y]?.[x] === undefined || grid[y][x] === ch) continue;
			grid[y][x] = ch;
			changed = true;
		}
		if (changed) {
			if (stroke.current && !stroke.current.saved) {
				snapshot();
				stroke.current.saved = true;
			}
			set({ ...cur, poses: { ...cur.poses, [pose]: grid.map((r) => r.join("")) } });
		}
	};

	const at = (e: React.PointerEvent): [number, number] => {
		const r = e.currentTarget.getBoundingClientRect();
		return [
			Math.floor(((e.clientX - r.left) / r.width) * w),
			Math.floor(((e.clientY - r.top) / r.height) * h),
		];
	};

	/** Every cell between two points, so a fast drag leaves no gaps. */
	const line = ([x0, y0]: [number, number], [x1, y1]: [number, number]) => {
		const out: [number, number][] = [];
		const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
		for (let i = 0; i <= n; i++)
			out.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]);
		return out;
	};

	const setColor = (i: number, hex: string) => {
		const palette = [...cs.palette];
		palette[i] = hex;
		set({ ...cs, palette });
	};

	const addColor = () => {
		if (cs.palette.length >= CUSTOM_COLORS) return;
		snapshot();
		const i = cs.palette.length;
		set({ ...cs, palette: [...cs.palette, "#9aa0a6"] });
		setInk(i);
		requestAnimationFrame(() => openPicker(pickers.current[i]));
	};

	const template = (species: (typeof SPECIES)[number]) => {
		snapshot();
		set(customFrom(species, Object.values(PRESETS[species])[0]));
		setInk(0);
	};

	return (
		<>
			<div className="col-span-2 space-y-2">
				<SegmentedControl
					size="sm"
					aria-label={t("pose")}
					className="w-full [&>button]:flex-1"
					value={pose}
					onValueChange={setPose}
					options={EDIT_POSES.map((p) => ({ value: p, label: t(`pose_${p}`) }))}
				/>

				<div className="grid place-items-center rounded-[10px] bg-fill p-1.5">
					<svg
						viewBox={`0 0 ${w} ${h}`}
						width={w * cell}
						height={h * cell}
						shapeRendering="crispEdges"
						role="img"
						aria-label={t("canvas")}
						className="cursor-crosshair touch-none rounded-[4px] bg-surface"
						style={{
							backgroundImage:
								"linear-gradient(45deg, var(--checker) 25%, transparent 25%, transparent 75%, var(--checker) 75%), linear-gradient(45deg, var(--checker) 25%, transparent 25%, transparent 75%, var(--checker) 75%)",
							["--checker" as string]: "color-mix(in srgb, var(--pk-fill) 55%, transparent)",
							backgroundSize: `${cell * 2}px ${cell * 2}px`,
							backgroundPosition: `0 0, ${cell}px ${cell}px`,
						}}
						onContextMenu={(e) => e.preventDefault()}
						onPointerDown={(e) => {
							const p = at(e);
							if (e.altKey) {
								const ch = rows[p[1]]?.[p[0]] ?? ".";
								setInk(ch === "." ? -1 : LETTERS.indexOf(ch));
								return;
							}
							e.currentTarget.setPointerCapture(e.pointerId);
							const ch = e.button === 2 || ink < 0 ? "." : LETTERS[ink];
							stroke.current = { last: p, ch, saved: false };
							paint([p], ch);
						}}
						onPointerMove={(e) => {
							const p = at(e);
							setHover(p);
							const s = stroke.current;
							if (!s || (p[0] === s.last[0] && p[1] === s.last[1])) return;
							paint(line(s.last, p), s.ch);
							s.last = p;
						}}
						onPointerUp={() => {
							stroke.current = null;
						}}
						onPointerCancel={() => {
							stroke.current = null;
						}}
						onPointerLeave={() => setHover(null)}
					>
						{pose !== "sit" && <g opacity={0.16}>{cellsOf(cs.poses.sit, cs.palette)}</g>}
						<g opacity={derived ? 0.55 : 1}>{cellsOf(rows, cs.palette)}</g>
						{hover && (
							<rect
								x={hover[0] + 0.06}
								y={hover[1] + 0.06}
								width={0.88}
								height={0.88}
								fill={ink >= 0 ? cs.palette[ink] : "none"}
								fillOpacity={0.5}
								stroke="var(--pk-fg-3)"
								strokeWidth={0.06}
								pointerEvents="none"
							/>
						)}
					</svg>
				</div>

				<p className="min-h-4 px-1 text-[11px] text-fg-3">
					{derived ? (
						t("derivedHint")
					) : pose === "sit" ? (
						t("editHint")
					) : (
						<>
							{t("ownPose")} ·{" "}
							<button
								type="button"
								className="text-fg-2 underline decoration-fg-3/50 underline-offset-2 hover:text-fg"
								onClick={() => {
									snapshot();
									const { [pose]: _, ...rest } = cs.poses;
									set({ ...cs, poses: rest as CustomSprite["poses"] });
								}}
							>
								{t("followSit")}
							</button>
						</>
					)}
				</p>

				<div className="flex flex-wrap items-center gap-1.5 px-0.5">
					<button
						type="button"
						aria-label={t("eraser")}
						title={t("eraser")}
						aria-pressed={ink < 0}
						onClick={() => setInk(-1)}
						className={cn(
							swatch,
							"bg-fill text-fg-2 hover:bg-fill-hover",
							ink < 0 && "shadow-[0_0_0_2px_var(--pk-surface),0_0_0_4px_var(--pk-accent)]",
						)}
					>
						<Eraser className="size-3.5" />
					</button>
					{cs.palette.map((hex, i) => (
						<button
							// biome-ignore lint/suspicious/noArrayIndexKey: palette slots are positional
							key={i}
							type="button"
							aria-label={`${t("color")} ${LETTERS[i]}${cs.eye === i ? ` · ${t("eye")}` : ""}`}
							title={ink === i ? t("changeColor") : undefined}
							aria-pressed={ink === i}
							onClick={() => (ink === i ? openPicker(pickers.current[i]) : setInk(i))}
							className={cn(
								swatch,
								"shadow-[inset_0_0_0_0.5px_rgb(0_0_0/.15)]",
								ink === i && "shadow-[0_0_0_2px_var(--pk-surface),0_0_0_4px_var(--pk-accent)]",
							)}
							style={{ background: hex }}
						>
							{cs.eye === i && (
								<span className="size-1.5 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/.35)]" />
							)}
							<input
								ref={(el) => {
									pickers.current[i] = el;
								}}
								type="color"
								tabIndex={-1}
								aria-hidden
								value={hex}
								onFocus={snapshot}
								onChange={(e) => setColor(i, e.target.value)}
								className="pointer-events-none absolute inset-0 opacity-0"
							/>
						</button>
					))}
					{cs.palette.length < CUSTOM_COLORS && (
						<button
							type="button"
							aria-label={t("addColor")}
							title={t("addColor")}
							onClick={addColor}
							className={cn(swatch, "bg-fill text-fg-3 hover:bg-fill-hover hover:text-fg")}
						>
							<Plus className="size-3.5" />
						</button>
					)}
				</div>

				<div className="flex gap-1.5">
					<button
						type="button"
						className={tool}
						onClick={undo}
						disabled={!canUndo}
						aria-label={t("undo")}
						title="⌘Z"
					>
						<span className="flex items-center gap-1">
							<Undo2 className="size-3.5" /> {t("undo")}
						</span>
					</button>
					<button
						type="button"
						className={tool}
						disabled={ink < 0}
						aria-pressed={cs.eye === ink}
						onClick={() => {
							snapshot();
							set({ ...cs, eye: cs.eye === ink ? undefined : ink });
						}}
					>
						<span
							className={cn("flex items-center gap-1", ink >= 0 && cs.eye === ink && "text-accent")}
						>
							<Eye className="size-3.5" /> {t("isEye")}
						</span>
					</button>
				</div>
			</div>

			<TunerNumber
				label={t("width")}
				value={w}
				min={6}
				max={CUSTOM_MAX}
				onChange={(v) => {
					if (Math.round(v) === w) return;
					snapshot();
					set(resize(cs, Math.round(v), h));
				}}
			/>
			<TunerNumber
				label={t("height")}
				value={h}
				min={6}
				max={CUSTOM_MAX}
				onChange={(v) => {
					if (Math.round(v) === h) return;
					snapshot();
					set(resize(cs, w, Math.round(v)));
				}}
			/>

			<div className="col-span-2 flex items-center gap-1.5 px-1 text-[11px] text-fg-3">
				<span className="mr-auto">{t("startFrom")}</span>
				{SPECIES.map((s) => (
					<button
						key={s}
						type="button"
						onClick={() => template(s)}
						className="rounded-md px-1.5 py-0.5 text-fg-2 transition-colors hover:bg-fill hover:text-fg"
					>
						{t(s)}
					</button>
				))}
			</div>
		</>
	);
}
