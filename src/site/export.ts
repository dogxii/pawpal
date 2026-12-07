import { type PetConfig, spritePaths, spriteSVG } from "@/engine/model";
import { serializePackFile } from "@/engine/pack";
import { POSES, type Pose } from "@/engine/sprites";

function draw(
	ctx: CanvasRenderingContext2D,
	c: PetConfig,
	pose: Pose,
	x: number,
	y: number,
	s: number,
) {
	const r = spritePaths(c, pose);
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(s, s);
	ctx.translate(0, r.top);
	for (const p of r.paths) {
		ctx.fillStyle = p.fill;
		ctx.fill(new Path2D(p.d));
	}
	ctx.restore();
}

function downloadBlob(blob: Blob, name: string) {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function download(canvas: HTMLCanvasElement, name: string) {
	canvas.toBlob((blob) => {
		if (blob) downloadBlob(blob, name);
	}, "image/png");
}

export const slugName = (c: PetConfig) =>
	(c.name || (c.pack ? "pawpal-pet" : `pixel-${c.species}`)).replace(/[^\p{L}\p{N}_-]+/gu, "-") ||
	"pawpal-pet";

const fileName = (c: PetConfig, suffix: string) => `${slugName(c)}${suffix}.png`;

/** A square 512px avatar, pet centered and sitting. */
export function exportAvatar(c: PetConfig) {
	const r = spritePaths(c, "sit");
	const cells = Math.max(20, r.width + 4, r.height + 4);
	const s = 512 / cells;
	const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	const x = Math.round((cells - r.width) / 2) * s;
	const y = Math.round((cells - r.height) / 2) * s;
	draw(ctx, c, "sit", x, y, s);
	download(canvas, fileName(c, ""));
}

/** Every pose in a row, 8× scale. Game-engine friendly. */
export function exportSheet(c: PetConfig) {
	const r = spritePaths(c, "sit");
	const s = 8;
	const canvas = Object.assign(document.createElement("canvas"), {
		width: r.width * s * POSES.length,
		height: r.height * s,
	});
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	POSES.forEach((pose, i) => {
		draw(ctx, c, pose, i * r.width * s, 0, s);
	});
	download(canvas, fileName(c, "-sheet"));
}

export function svgString(c: PetConfig) {
	return spriteSVG(c, "sit", { scale: 8 });
}

export function exportPackJson(c: PetConfig) {
	if (!c.pack) return;
	const json = serializePackFile({ name: c.name, bark: c.bark, follow: c.follow, pack: c.pack });
	downloadBlob(new Blob([json], { type: "application/json" }), `${slugName(c)}.pawpal.json`);
}

export async function exportPackSheet(c: PetConfig) {
	if (!c.pack) return;
	const res = await fetch(c.pack.sheet);
	downloadBlob(await res.blob(), `${slugName(c)}-sheet.png`);
}
