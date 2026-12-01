/*
 * Shared links (/?p=CODE) unfurl as that pet: its own card and name.
 * Only link-preview crawlers get the small meta page; people pass straight through,
 * and any failure falls back to the normal page.
 */

export const config = { matcher: "/" };

const CRAWLER =
	/bot\b|bot\/|crawler|spider|facebookexternalhit|slack|discord|telegram|whatsapp|linkedin|skype|embedly|iframely|pinterest|vkshare|mastodon|bluesky|cardyb|preview/i;

const esc = (s: string) =>
	s.replace(
		/[&<>"]/g,
		(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string,
	);

/** Just the name out of a share code (base64url JSON array, name at index 5). */
function nameOf(code: string): string {
	try {
		const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
		const arr = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
		return Array.isArray(arr)
			? String(arr[5] ?? "")
					.slice(0, 24)
					.trim()
			: "";
	} catch {
		return "";
	}
}

export default function middleware(req: Request): Response | undefined {
	try {
		const url = new URL(req.url);
		const code = url.searchParams.get("p");
		if (!code || code.length > 8000 || !CRAWLER.test(req.headers.get("user-agent") ?? "")) return;
		const name = nameOf(code);
		const title = esc(name ? `${name} · PawPal` : "PawPal — 捏一只像素小宠物");
		const desc =
			"Make a tiny pixel pet that lives in the corner of your site. 捏一只住在你网站角落的像素小宠物。";
		const image = esc(`${url.origin}/og?p=${encodeURIComponent(code)}`);
		const page = esc(url.href);
		return new Response(
			`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="${desc}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${page}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:image" content="${image}"></head><body></body></html>`,
			{
				headers: {
					"Content-Type": "text/html; charset=utf-8",
					"Cache-Control": "private, max-age=600",
					Vary: "User-Agent",
				},
			},
		);
	} catch {
		return;
	}
}
