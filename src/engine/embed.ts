/*
 * <script src="https://pet.dogxi.me/embed.js" data-pet="CODE" defer></script>
 *
 * Also exposes window.PawPal = { mount, decode, encode } for manual control.
 */
import { DEFAULT_CONFIG, decodeConfig, encodeConfig } from "./model";
import { mountPet } from "./pet";

const script = document.currentScript as HTMLScriptElement | null;

function start() {
	if (!script || script.dataset.manual !== undefined) return;
	const config = decodeConfig(script.dataset.pet) ?? DEFAULT_CONFIG;
	mountPet(config, {
		lang: script.dataset.lang === "en" ? "en" : script.dataset.lang === "zh" ? "zh" : undefined,
		side: script.dataset.side === "left" ? "left" : "right",
		hideMobile: script.dataset.hideMobile !== undefined && script.dataset.hideMobile !== "false",
	});
}

(window as unknown as { PawPal: unknown }).PawPal = {
	mount: mountPet,
	decode: decodeConfig,
	encode: encodeConfig,
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
