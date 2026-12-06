import { DEFAULT_CONFIG, decodeConfig, spritePaths } from "../src/engine/model";

export const config = { runtime: "edge" };

/*
 * /og?p=CODE → a 1200×630 PNG of the pet for link previews.
 * Pixel art needs no renderer: paint an RGB buffer and deflate it (Web APIs only).
 */

const W = 1200;
const H = 630;
const BG = [0xf5, 0xf5, 0xf7];
const INK = [0x8e, 0x8e, 0x93];

// 3×5 pixel font, just enough for the footer.
const GLYPHS: Record<string, string[]> = {
	P: ["###", "#.#", "###", "#..", "#.."],
	E: ["###", "#..", "##.", "#..", "###"],
	T: ["###", ".#.", ".#.", ".#.", ".#."],
	".": [".", ".", ".", ".", "#"],
	D: ["##.", "#.#", "#.#", "#.#", "##."],
	O: [".#.", "#.#", "#.#", "#.#", ".#."],
	G: ["###", "#..", "#.#", "#.#", "###"],
	X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
	I: ["###", ".#.", ".#.", ".#.", "###"],
	M: ["#.#", "###", "#.#", "#.#", "#.#"],
};

const hex = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));

function canvas() {
	const px = new Uint8Array(W * H * 3);
	for (let i = 0; i < px.length; i += 3) px.set(BG, i);
	const rect = (x: number, y: number, w: number, h: number, rgb: number[]) => {
		for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++)
			for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) px.set(rgb, (yy * W + xx) * 3);
	};
	return { px, rect };
}

const CRC = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});
const crc32 = (b: Uint8Array) => {
	let c = 0xffffffff;
	for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
};

function chunk(type: string, data: Uint8Array) {
	const out = new Uint8Array(12 + data.length);
	const v = new DataView(out.buffer);
	v.setUint32(0, data.length);
	out.set(new TextEncoder().encode(type), 4);
	out.set(data, 8);
	v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
	return out;
}

export async function encodePNG(
	px: Uint8Array,
	w: number,
	h: number,
): Promise<Uint8Array<ArrayBuffer>> {
	const raw = new Uint8Array((w * 3 + 1) * h);
	for (let y = 0; y < h; y++) raw.set(px.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
	const zipped = new Uint8Array(
		await new Response(
			new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate")),
		).arrayBuffer(),
	);
	const ihdr = new Uint8Array(13);
	const v = new DataView(ihdr.buffer);
	v.setUint32(0, w);
	v.setUint32(4, h);
	ihdr.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
	const parts = [
		new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk("IHDR", ihdr),
		chunk("IDAT", zipped),
		chunk("IEND", new Uint8Array()),
	];
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let o = 0;
	for (const p of parts) {
		out.set(p, o);
		o += p.length;
	}
	return out;
}

export async function card(code: string | null): Promise<Uint8Array<ArrayBuffer>> {
	const pet = decodeConfig(code) ?? DEFAULT_CONFIG;
	let r = spritePaths(pet, "sit");
	let cells = r.paths.flatMap((p) =>
		[...p.d.matchAll(/M(-?\d+) (-?\d+)/g)].map(
			(m) => [Number(m[1]), Number(m[2]) + r.top, hex(p.fill)] as const,
		),
	);
	if (!cells.length) {
		r = spritePaths(DEFAULT_CONFIG, "sit");
		cells = r.paths.flatMap((p) =>
			[...p.d.matchAll(/M(-?\d+) (-?\d+)/g)].map(
				(m) => [Number(m[1]), Number(m[2]) + r.top, hex(p.fill)] as const,
			),
		);
	}
	// Center what is drawn, not the grid around it.
	const xs = cells.map((c) => c[0]);
	const ys = cells.map((c) => c[1]);
	const [minX, maxX, minY, maxY] = [
		Math.min(...xs),
		Math.max(...xs) + 1,
		Math.min(...ys),
		Math.max(...ys) + 1,
	];
	const s = Math.floor(Math.min(560 / (maxX - minX), 360 / (maxY - minY)));
	const x0 = Math.round((W - (maxX - minX) * s) / 2) - minX * s;
	const y0 = Math.round((H - (maxY - minY) * s) / 2) - 28 - minY * s;
	const { px, rect } = canvas();

	// A soft floor shadow under the feet, stacked pixel rows so it stays crisp.
	const shadow = BG.map((c) => Math.round(c * 0.92));
	const cx = W / 2;
	const fy = y0 + maxY * s;
	const rx = (maxX - minX) * s * 0.42;
	for (let dy = -1; dy <= 1; dy++) {
		const half = Math.round((rx * Math.sqrt(1 - (dy / 2) ** 2)) / s) * s;
		rect(Math.round(cx - half), fy - 4 + dy * 6, half * 2, 6, shadow);
	}

	for (const [x, y, rgb] of cells) rect(x0 + x * s, y0 + y * s, s, s, rgb);

	const text = "PET.DOGXI.ME";
	const fs = 4;
	const tw = [...text].reduce((n, ch) => n + (GLYPHS[ch][0].length + 1) * fs, -fs);
	let tx = Math.round((W - tw) / 2);
	const ty = H - 48 - 5 * fs;
	for (const ch of text) {
		const g = GLYPHS[ch];
		g.forEach((row, gy) => {
			[...row].forEach((c, gx) => {
				if (c === "#") rect(tx + gx * fs, ty + gy * fs, fs, fs, INK);
			});
		});
		tx += (g[0].length + 1) * fs;
	}
	return encodePNG(px, W, H);
}

export default async function handler(req: Request): Promise<Response> {
	const png = await card(new URL(req.url).searchParams.get("p"));
	return new Response(png, {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
		},
	});
}
