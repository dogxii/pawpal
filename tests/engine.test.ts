import { describe, expect, test } from "bun:test";
import { card } from "../api/og";
import middleware from "../middleware";
import { badgeSVG } from "../src/engine/badge";
import {
	customCells,
	customFrom,
	customRows,
	decodeCustom,
	encodeCustom,
	parseCustom,
} from "../src/engine/custom";
import {
	DEFAULT_CONFIG,
	decodeConfig,
	encodeConfig,
	type PetConfig,
	PRESETS,
	spritePaths,
} from "../src/engine/model";
import {
	packFrame,
	parsePackFile,
	posesForFrameCount,
	serializePackFile,
} from "../src/engine/pack";
import { quantizePixels } from "../src/engine/pixelize";
import { GALLERY } from "../src/site/gallery";
import { aiImagePrompt } from "../src/site/prompt";

describe("share code encode/decode", () => {
	test("round-trips built-in pet with unicode name and bark", () => {
		const cfg: PetConfig = {
			species: "cat",
			palette: PRESETS.cat.midnight,
			accessory: "crown",
			name: "年糕",
			bark: "喵呜~",
			follow: true,
			size: 5,
			custom: null,
			pack: null,
		};
		const decoded = decodeConfig(encodeConfig(cfg));
		expect(decoded).toEqual(cfg);
	});

	test("round-trips custom pixel pet via RLE share code", () => {
		const custom = customFrom("bunny", PRESETS.bunny.sakura);
		const cfg: PetConfig = { ...DEFAULT_CONFIG, name: "Mochi", custom };
		const code = encodeConfig(cfg);
		const decoded = decodeConfig(code);
		expect(decoded?.name).toBe("Mochi");
		expect(decoded?.custom?.palette).toEqual(custom.palette);
		expect(decoded?.custom?.eye).toBe(custom.eye);
		expect(decoded?.custom?.poses.sit).toEqual(custom.poses.sit);
	});

	test("rejects malformed or empty codes safely", () => {
		expect(decodeConfig(null)).toBeNull();
		expect(decodeConfig("")).toBeNull();
		expect(decodeConfig("not-valid-base64!!!")).toBeNull();
		expect(decodeCustom("bad~code")).toBeNull();
	});
});

describe("custom sprite parser & derivation", () => {
	test("extracts JSON from markdown prose, trailing commas, smart quotes, and 3-digit hex", () => {
		const reply = `Here is your chick:
\`\`\`json
{
  “palette”: ["#fa0", "#222"],
  "eye": "b",
  "sit": [
    ".aa.",
    "aaba",
    "aaaa",
  ],
}
\`\`\`
Hope you like it!`;
		const cs = parseCustom(reply);
		if (!cs) throw new Error("expected custom sprite");
		expect(cs.palette).toEqual(["#ffaa00", "#222222"]);
		expect(cs.eye).toBe(1);
		// Missing run pose adds one row of headroom so bobbing works.
		expect(cs.poses.sit.length).toBe(4);
		expect(customRows(cs, "stand")).toEqual(cs.poses.sit);
		expect(customRows(cs, "run")).not.toEqual(cs.poses.sit);

		const round = decodeCustom(encodeCustom(cs));
		expect(round?.poses.sit).toEqual(cs.poses.sit);
	});

	test("blinking blends a 1px marked eye toward the surrounding skin color", () => {
		const cs = parseCustom(
			JSON.stringify({
				palette: ["#e8a23a", "#2b2420"],
				eye: "b",
				sit: ["aaaa", "aaba", "aaaa", "aaaa"],
			}),
		);
		if (!cs) throw new Error("expected custom sprite");
		const open = customCells(cs, "sit", false);
		const shut = customCells(cs, "sit", true);
		expect(open.cells.some(([, , fill]) => fill === "#2b2420")).toBe(true);
		expect(shut.cells.some(([, , fill]) => fill === "#2b2420")).toBe(false);
	});

	test("rejects empty or invalid custom JSON", () => {
		expect(parseCustom("no json here")).toBeNull();
		expect(parseCustom('{"palette": [], "sit": ["...."]}')).toBeNull();
		expect(parseCustom('{"palette": ["#111111"], "sit": ["...."]}')).toBeNull();
	});
});

describe("gallery & local image-to-pixel converter", () => {
	test("every gallery character is valid, has a marked eye, and round-trips through share codes", () => {
		expect(GALLERY.length).toBeGreaterThanOrEqual(11);
		for (const item of GALLERY) {
			expect(item.sprite.eye).toBeDefined();
			expect(item.sprite.palette.length).toBeLessThanOrEqual(12);
			const code = encodeConfig({ ...DEFAULT_CONFIG, custom: item.sprite });
			const decoded = decodeConfig(code);
			expect(decoded?.custom?.poses.sit).toEqual(item.sprite.poses.sit);
		}
	});

	test("supports up to 24×24 grid and 12 colors (a–l) in custom sprites", () => {
		const palette = [
			"#111111",
			"#222222",
			"#333333",
			"#444444",
			"#555555",
			"#666666",
			"#777777",
			"#888888",
			"#999999",
			"#aaaaaa",
			"#bbbbbb",
			"#cccccc",
		];
		const row = "abcdefghijklabcdefghijkl";
		const sit = Array.from({ length: 24 }, () => row);
		const cs = parseCustom(JSON.stringify({ palette, eye: "l", sit }));
		if (!cs) throw new Error("expected 24x24 12-color sprite");
		expect(cs.palette).toHaveLength(12);
		expect(cs.eye).toBe(11);
		expect(cs.poses.sit).toHaveLength(24);
		expect(cs.poses.sit[0]).toHaveLength(24);
		const decoded = decodeCustom(encodeCustom(cs));
		expect(decoded?.poses.sit).toEqual(cs.poses.sit);
	});

	test("quantizePixels strips solid border background, crops tightly, and respects color limit", () => {
		// 6×6 white background with a 2×2 red square and 2×2 blue square inside.
		const w = 6;
		const h = 6;
		const rgba = new Uint8ClampedArray(w * h * 4);
		const set = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
			const i = (y * w + x) * 4;
			rgba[i] = r;
			rgba[i + 1] = g;
			rgba[i + 2] = b;
			rgba[i + 3] = a;
		};
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, 255, 255, 255);
		for (let y = 2; y < 4; y++) {
			set(1, y, 230, 50, 50);
			set(2, y, 230, 50, 50);
			set(3, y, 40, 120, 240);
			set(4, y, 40, 120, 240);
		}
		const sprite = quantizePixels(rgba, w, h, { colors: 2, removeBg: true });
		if (!sprite) throw new Error("expected quantized sprite");
		expect(sprite.palette).toHaveLength(2);
		expect(sprite.poses.sit[0].length).toBe(4);
		// 2 rows + 1 headroom row for derived run bob.
		expect(sprite.poses.sit.length).toBe(3);
	});
});

describe("SVG badge, OG PNG, and crawler middleware", () => {
	test("badgeSVG returns animated SVG with reduced-motion fallback and clamped scale", () => {
		const svg = badgeSVG(DEFAULT_CONFIG, { scale: 99 });
		expect(svg.startsWith("<svg ")).toBe(true);
		expect(svg).toContain("prefers-reduced-motion:reduce");
		const r = spritePaths(DEFAULT_CONFIG, "sit");
		expect(svg).toContain(`width="${r.width * 12}"`);
	});

	test("OG card produces a valid PNG for built-in, custom, and null codes", async () => {
		const sig = [137, 80, 78, 71, 13, 10, 26, 10];
		for (const code of [
			null,
			encodeConfig({ ...DEFAULT_CONFIG, species: "cat", accessory: "hat" }),
			encodeConfig({ ...DEFAULT_CONFIG, custom: customFrom("dog", PRESETS.dog.husky) }),
		]) {
			const png = await card(code);
			expect([...png.slice(0, 8)]).toEqual(sig);
			expect(png.length).toBeGreaterThan(200);
		}
	});

	test("middleware returns escaped OG HTML for crawlers and passes normal browsers through", async () => {
		const code = encodeConfig({ ...DEFAULT_CONFIG, name: '<Dog & "Cat">' });
		const browserReq = new Request(`https://pet.dogxi.me/?p=${code}`, {
			headers: { "user-agent": "Mozilla/5.0 Chrome/130.0" },
		});
		expect(middleware(browserReq)).toBeUndefined();

		const botReq = new Request(`https://pet.dogxi.me/?p=${code}`, {
			headers: { "user-agent": "Twitterbot/1.0" },
		});
		const res = middleware(botReq);
		if (!res) throw new Error("expected crawler response");
		const html = await res.text();
		expect(html).toContain("&lt;Dog &amp; &quot;Cat&quot;&gt; · PawPal");
		expect(html).toContain(`/og?p=${encodeURIComponent(code)}`);
	});
});

describe("high-res .pawpal.json packs", () => {
	const PNG_1X1 =
		"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

	test("parses, serializes, and round-trips a 64×64 pack file with pose fallbacks", () => {
		const parsed = parsePackFile({
			version: 1,
			name: "Luna",
			bark: "Meow",
			follow: true,
			displayWidth: 72,
			pixelated: false,
			frameWidth: 128,
			frameHeight: 128,
			sheet: PNG_1X1,
			poses: { sit: 0, sitBlink: 1, stand: 2, run: 3 },
		});
		if (!parsed) throw new Error("expected valid pack");
		expect(parsed.pack.frames).toBe(4);
		expect(parsed.pack.displayWidth).toBe(72);
		expect(parsed.pack.pixelated).toBe(false);
		expect(packFrame(parsed.pack, "sit", false)).toBe(0);
		expect(packFrame(parsed.pack, "sit", true)).toBe(1);
		expect(packFrame(parsed.pack, "standWag", false)).toBe(2);
		expect(packFrame(parsed.pack, "sleep", false)).toBe(1);

		const serialized = serializePackFile(parsed);
		const again = parsePackFile(JSON.parse(serialized));
		expect(again).toEqual(parsed);
	});

	test("resolves relative sheet paths against baseUrl and blocks unsafe URLs", () => {
		const rel = parsePackFile(
			{
				version: 1,
				frameWidth: 64,
				frameHeight: 64,
				sheet: "./luna-sheet.png",
				poses: { sit: 0 },
			},
			"https://example.com/pets/luna.pawpal.json",
		);
		expect(rel?.pack.sheet).toBe("https://example.com/pets/luna-sheet.png");

		expect(
			parsePackFile({
				version: 1,
				frameWidth: 64,
				frameHeight: 64,
				sheet: "javascript:alert(1)",
				poses: { sit: 0 },
			}),
		).toBeNull();

		expect(
			parsePackFile({
				version: 1,
				frameWidth: 64,
				frameHeight: 64,
				sheet: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
				poses: { sit: 0 },
			}),
		).toBeNull();
	});

	test("posesForFrameCount maps 1/2/4/6 frame sheets and aiImagePrompt formats cleanly", () => {
		expect(posesForFrameCount(1)).toEqual({ sit: 0 });
		expect(posesForFrameCount(4)).toEqual({ sit: 0, stand: 1, run: 2, sleep: 3 });
		expect(posesForFrameCount(6)).toEqual({
			sit: 0,
			sitBlink: 1,
			stand: 2,
			standWag: 3,
			run: 4,
			sleep: 5,
		});
		const prompt = aiImagePrompt("a red fox", { size: 64, style: "pixel" });
		expect(prompt).toContain("a red fox");
		expect(prompt).toContain("64×64");
		expect(prompt).toContain("#FFFFFF");
	});
});
