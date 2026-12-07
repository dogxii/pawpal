/*
 * <script src="https://pet.dogxi.me/embed.js" data-pet="CODE" defer></script>
 * <script src="https://pet.dogxi.me/embed.js" data-src="/pet.pawpal.json" defer></script>
 *
 * Also exposes window.PawPal = { mount, mountFromUrl, decode, encode, parsePack } for manual control.
 */
import { DEFAULT_CONFIG, decodeConfig, encodeConfig } from "./model";
import { parsePackFile } from "./pack";
import { type MountOptions, mountPet, type PetHandle } from "./pet";

const script = document.currentScript as HTMLScriptElement | null;

async function mountFromUrl(src: string, options: MountOptions = {}): Promise<PetHandle | null> {
	try {
		const resolved = new URL(src, location.href).href;
		const res = await fetch(resolved);
		if (!res.ok) return null;
		const parsed = parsePackFile(await res.json(), resolved);
		if (!parsed) return null;
		return mountPet({ ...DEFAULT_CONFIG, ...parsed }, { ...options, src: resolved });
	} catch {
		return null;
	}
}

function start() {
	if (!script || script.dataset.manual !== undefined) return;
	const opts: MountOptions = {
		lang: script.dataset.lang === "en" ? "en" : script.dataset.lang === "zh" ? "zh" : undefined,
		side: script.dataset.side === "left" ? "left" : "right",
		hideMobile: script.dataset.hideMobile !== undefined && script.dataset.hideMobile !== "false",
	};
	if (script.dataset.src) {
		void mountFromUrl(script.dataset.src, opts);
		return;
	}
	const config = decodeConfig(script.dataset.pet) ?? DEFAULT_CONFIG;
	mountPet(config, opts);
}

(window as unknown as { PawPal: unknown }).PawPal = {
	mount: mountPet,
	mountFromUrl,
	decode: decodeConfig,
	encode: encodeConfig,
	parsePack: parsePackFile,
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
