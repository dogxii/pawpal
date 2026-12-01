import { badgeSVG } from "../src/engine/badge";
import { DEFAULT_CONFIG, decodeConfig } from "../src/engine/model";

export const config = { runtime: "edge" };

/** /pet.svg?p=CODE&scale=4 → the pet, sitting and blinking. */
export default function handler(req: Request): Response {
	const url = new URL(req.url);
	const pet = decodeConfig(url.searchParams.get("p")) ?? DEFAULT_CONFIG;
	const svg = badgeSVG(pet, { scale: Number(url.searchParams.get("scale")) || 4 });
	return new Response(svg, {
		headers: {
			"Content-Type": "image/svg+xml; charset=utf-8",
			// A code always draws the same pet.
			"Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
			"Access-Control-Allow-Origin": "*",
		},
	});
}
