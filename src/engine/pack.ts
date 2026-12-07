import type { Pose } from "./sprites";

/*
 * High-resolution pet packs (.pawpal.json):
 * Supports 32 / 64 / 128 / 256 (up to 512px) transparent PNG/WebP sprite sheets.
 * Zero backend: self-host the JSON (with an embedded data-URL PNG or a sibling PNG)
 * and load it via `<script src=".../embed.js" data-src="/pet.pawpal.json" defer></script>`.
 */

export const PACK_POSES = ["sit", "sitBlink", "stand", "standWag", "run", "sleep"] as const;
export type PackPoseKey = (typeof PACK_POSES)[number];

export interface PetPack {
	version: 1;
	/** Horizontal sprite sheet (data:image/png;base64,… or safe http(s)/relative image URL). */
	sheet: string;
	frameWidth: number;
	frameHeight: number;
	frames: number;
	/** Rendered width on screen in CSS px (24–160). */
	displayWidth: number;
	/** True for crisp nearest-neighbor pixel art; false for smooth illustrated sprites. */
	pixelated: boolean;
	poses: {
		sit: number;
		sitBlink?: number;
		stand?: number;
		standWag?: number;
		run?: number;
		sleep?: number;
	};
}

export interface PackFile {
	version: 1;
	name?: string;
	bark?: string;
	follow?: boolean;
	displayWidth?: number;
	pixelated?: boolean;
	sheet: string;
	frameWidth: number;
	frameHeight: number;
	frames?: number;
	poses: PetPack["poses"];
}

export interface ParsedPack {
	pack: PetPack;
	name: string;
	bark: string;
	follow: boolean;
}

const DATA_IMAGE = /^data:image\/(?:png|webp|gif|jpeg|avif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_PATH = /^(?:https?:\/\/|\/|\.\.?\/)/i;

function resolveSheet(raw: unknown, baseUrl?: string): string | null {
	if (typeof raw !== "string") return null;
	const s = raw.trim();
	if (!s || s.length > 4_000_000) return null;
	if (DATA_IMAGE.test(s)) return s;
	if (!SAFE_PATH.test(s) && !baseUrl) return null;
	if (baseUrl) {
		try {
			const u = new URL(s, baseUrl);
			if (u.protocol !== "https:" && u.protocol !== "http:") return null;
			return u.href;
		} catch {
			return null;
		}
	}
	return s;
}

const clampInt = (n: unknown, min: number, max: number, fallback: number) => {
	const v = Number(n);
	return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
};

/** Validate and normalize a parsed JSON object from a `.pawpal.json` file. */
export function parsePackFile(input: unknown, baseUrl?: string): ParsedPack | null {
	if (!input || typeof input !== "object") return null;
	const r = input as Record<string, unknown>;
	if (r.version !== undefined && r.version !== 1) return null;
	const sheet = resolveSheet(r.sheet, baseUrl);
	if (!sheet) return null;

	const frameWidth = clampInt(r.frameWidth, 8, 512, 0);
	const frameHeight = clampInt(r.frameHeight, 8, 512, 0);
	if (!frameWidth || !frameHeight) return null;

	const rawPoses = r.poses;
	if (!rawPoses || typeof rawPoses !== "object") return null;
	const p = rawPoses as Record<string, unknown>;
	const idx = (k: PackPoseKey): number | undefined => {
		const v = p[k];
		return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 64 ? v : undefined;
	};
	const sit = idx("sit");
	if (sit === undefined) return null;

	const poses: PetPack["poses"] = { sit };
	let maxIdx = sit;
	for (const k of PACK_POSES) {
		if (k === "sit") continue;
		const v = idx(k);
		if (v !== undefined) {
			poses[k] = v;
			maxIdx = Math.max(maxIdx, v);
		}
	}
	const frames = Math.max(maxIdx + 1, clampInt(r.frames, 1, 64, maxIdx + 1));
	const displayWidth = clampInt(r.displayWidth, 24, 160, 64);
	const pixelated = r.pixelated !== false;

	return {
		pack: {
			version: 1,
			sheet,
			frameWidth,
			frameHeight,
			frames,
			displayWidth,
			pixelated,
			poses,
		},
		name: String(r.name ?? "").slice(0, 24),
		bark: String(r.bark ?? "").slice(0, 24),
		follow: r.follow === true,
	};
}

/** Pick the frame index to display for a given engine pose and blink state. */
export function packFrame(pack: PetPack, pose: Pose, blink: boolean): number {
	const p = pack.poses;
	const stand = p.stand ?? p.sit;
	switch (pose) {
		case "sit":
		case "sitWag":
			return blink ? (p.sitBlink ?? p.sit) : p.sit;
		case "stand":
			return blink ? (p.sitBlink ?? stand) : stand;
		case "standWag":
			return p.standWag ?? stand;
		case "run":
			return p.run ?? stand;
		case "sleep":
			return p.sleep ?? p.sitBlink ?? p.sit;
	}
}

export function packDisplayHeight(pack: PetPack, width = pack.displayWidth): number {
	return Math.max(1, Math.round(width * (pack.frameHeight / pack.frameWidth)));
}

export function serializePackFile(cfg: {
	name: string;
	bark: string;
	follow: boolean;
	pack: PetPack;
}): string {
	const out: PackFile = {
		version: 1,
		...(cfg.name ? { name: cfg.name } : {}),
		...(cfg.bark ? { bark: cfg.bark } : {}),
		...(cfg.follow ? { follow: true } : {}),
		displayWidth: cfg.pack.displayWidth,
		pixelated: cfg.pack.pixelated,
		frameWidth: cfg.pack.frameWidth,
		frameHeight: cfg.pack.frameHeight,
		frames: cfg.pack.frames,
		poses: cfg.pack.poses,
		sheet: cfg.pack.sheet,
	};
	return `${JSON.stringify(out, null, 2)}\n`;
}

/** Stitch uploaded per-pose images into a single horizontal PNG sprite sheet (bottom-aligned). */
export function buildPackFromImages(
	images: Partial<Record<PackPoseKey, HTMLImageElement>>,
	opts: { frameSize: number; displayWidth: number; pixelated: boolean },
): PetPack | null {
	if (!images.sit) return null;
	const size = clampInt(opts.frameSize, 16, 512, 64);
	const unique: HTMLImageElement[] = [];
	const poses: PetPack["poses"] = { sit: 0 };

	for (const k of PACK_POSES) {
		const img = images[k];
		if (!img) continue;
		let i = unique.indexOf(img);
		if (i < 0) {
			i = unique.length;
			unique.push(img);
		}
		poses[k] = i;
	}

	const canvas = Object.assign(document.createElement("canvas"), {
		width: size * unique.length,
		height: size,
	});
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	ctx.imageSmoothingEnabled = !opts.pixelated;
	if (!opts.pixelated) ctx.imageSmoothingQuality = "high";

	unique.forEach((img, i) => {
		const nw = img.naturalWidth || img.width;
		const nh = img.naturalHeight || img.height;
		if (!nw || !nh) return;
		const scale = Math.min(size / nw, size / nh);
		const dw = Math.max(1, Math.round(nw * scale));
		const dh = Math.max(1, Math.round(nh * scale));
		const dx = i * size + Math.round((size - dw) / 2);
		const dy = size - dh; // keep feet anchored on the bottom edge
		ctx.drawImage(img, dx, dy, dw, dh);
	});

	return {
		version: 1,
		sheet: canvas.toDataURL("image/png"),
		frameWidth: size,
		frameHeight: size,
		frames: unique.length,
		displayWidth: clampInt(opts.displayWidth, 24, 160, 64),
		pixelated: opts.pixelated,
		poses,
	};
}

/** Wrap a pre-made horizontal sprite sheet image (e.g. from Aseprite) into a PetPack. */
export function packFromSpriteSheet(
	img: HTMLImageElement,
	opts: { frames: number; displayWidth: number; pixelated: boolean },
): PetPack | null {
	const nw = img.naturalWidth || img.width;
	const nh = img.naturalHeight || img.height;
	const frames = clampInt(opts.frames, 1, 16, 4);
	if (!nw || !nh) return null;

	const frameWidth = Math.max(8, Math.min(512, Math.round(nw / frames)));
	const frameHeight = Math.max(8, Math.min(512, nh));
	const canvas = Object.assign(document.createElement("canvas"), {
		width: frameWidth * frames,
		height: frameHeight,
	});
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	ctx.imageSmoothingEnabled = !opts.pixelated;
	ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

	const poses: PetPack["poses"] =
		frames === 1
			? { sit: 0 }
			: frames === 2
				? { sit: 0, stand: 1 }
				: frames === 3
					? { sit: 0, stand: 1, run: 2 }
					: frames === 4
						? { sit: 0, stand: 1, run: 2, sleep: 3 }
						: frames === 5
							? { sit: 0, sitBlink: 1, stand: 2, run: 3, sleep: 4 }
							: { sit: 0, sitBlink: 1, stand: 2, standWag: 3, run: 4, sleep: 5 };

	return {
		version: 1,
		sheet: canvas.toDataURL("image/png"),
		frameWidth,
		frameHeight,
		frames,
		displayWidth: clampInt(opts.displayWidth, 24, 160, 64),
		pixelated: opts.pixelated,
		poses,
	};
}
