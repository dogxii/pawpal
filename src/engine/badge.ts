import { type Look, spritePaths } from "./model";
import type { Pose } from "./sprites";

/*
 * An animated SVG of the pet for READMEs and anywhere an <img> goes.
 * Pure SVG + CSS: no script, so GitHub, Notion and friends render it.
 * One 7s loop: sits, blinks, notices you and wags, blinks again.
 */

type Frame = { pose: Pose; face: boolean };
const LOOP = 7;

// [start second, frame]: each frame shows until the next one starts.
const TIMELINE: [number, number][] = [
	[0, 0],
	[1.6, 1],
	[1.75, 0],
	[3.1, 2],
	[3.3, 3],
	[3.5, 2],
	[3.7, 3],
	[3.9, 2],
	[4.1, 3],
	[4.3, 0],
	[5.6, 1],
	[5.75, 0],
	[5.9, 1],
	[6.05, 0],
];

export function badgeSVG(c: Look, opts: { scale?: number } = {}): string {
	const s = Math.min(12, Math.max(1, Math.round(opts.scale ?? 4)));
	const frames: Frame[] = [
		{ pose: "sit", face: false },
		{ pose: "sit", face: true },
		{ pose: "stand", face: false },
		{ pose: "standWag", face: false },
	];
	const rendered = frames.map((f) => spritePaths(c, f.pose, f.face));
	const { width, height, top } = rendered[0];
	const pct = (t: number) => `${+((t / LOOP) * 100).toFixed(3)}%`;
	const keyframes = frames
		.map((_, i) => {
			const stops = TIMELINE.map(([t, f]) => `${pct(t)}{opacity:${f === i ? 1 : 0}}`).join("");
			return `@keyframes f${i}{${stops}}.f${i}{animation:f${i} ${LOOP}s step-end infinite}`;
		})
		.join("");
	const groups = rendered
		.map(
			(r, i) =>
				`<g class="f${i}"${i ? ' opacity="0"' : ""}>${r.paths.map((p) => `<path fill="${p.fill}" d="${p.d}"/>`).join("")}</g>`,
		)
		.join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * s}" height="${height * s}" viewBox="0 ${-top} ${width} ${height}" shape-rendering="crispEdges"><style>${keyframes}@media (prefers-reduced-motion:reduce){g{animation:none!important}}</style>${groups}</svg>`;
}
