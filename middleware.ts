import { decodeConfig } from "./src/engine/model";

export const config = { matcher: "/" };

const esc = (s: string) =>
	s.replace(
		/[&<>"]/g,
		(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string,
	);

/** A shared link (/?p=CODE) unfurls as that pet: its own card image and name. */
export default async function middleware(req: Request) {
	const url = new URL(req.url);
	const code = url.searchParams.get("p");
	const pet = decodeConfig(code);
	if (!code || !pet) return;
	const page = await fetch(new URL("/index.html", url));
	if (!page.ok) return;
	const image = `${url.origin}/og?p=${encodeURIComponent(code)}`;
	const title = pet.name ? `${esc(pet.name)} · PawPal` : null;
	let html = (await page.text())
		.replaceAll("https://pet.dogxi.me/og.png", esc(image))
		.replace('content="https://pet.dogxi.me"', `content="${esc(url.href)}"`);
	if (title) html = html.replace(/(<meta property="og:title" content=")[^"]*/, `$1${title}`);
	return new Response(html, {
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Cache-Control": "public, max-age=0, s-maxage=86400",
		},
	});
}
