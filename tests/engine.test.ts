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

	test("happy face adds blush cell for marked eyes", () => {
		const cs = parseCustom(
			JSON.stringify({
				palette: ["#e8a23a", "#2b2420"],
				eye: "b",
				sit: ["aaaa", "aaba", "aaaa", "aaaa"],
			}),
		);
		if (!cs) throw new Error("expected custom sprite");
		const happy = customCells(cs, "sit", "happy", "#ff8fa3");
		expect(happy.cells.some(([, , fill]) => fill === "#ff8fa3")).toBe(true);
	});

	test("rejects empty or invalid custom JSON", () => {
		expect(parseCustom("no json here")).toBeNull();
		expect(parseCustom('{"palette": [], "sit": ["...."]}')).toBeNull();
		expect(parseCustom('{"palette": ["#111111"], "sit": ["...."]}')).toBeNull();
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
