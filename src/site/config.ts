import { DEFAULT_CONFIG, decodeConfig, encodeConfig, type PetConfig } from "@/engine/model";
import { createStore, useStore } from "./store";

const KEY = "pawpal-config";

function load(): { config: PetConfig; shared: boolean } {
	const fromUrl = decodeConfig(new URLSearchParams(location.search).get("p"));
	if (fromUrl) return { config: fromUrl, shared: true };
	try {
		const saved = decodeConfig(localStorage.getItem(KEY));
		if (saved) return { config: saved, shared: false };
	} catch {}
	return { config: DEFAULT_CONFIG, shared: false };
}

const start = load();
const store = createStore(start.config);
/** Opened from someone's share link and not edited yet. */
const shared = createStore(start.shared);

let urlTimer = 0;
function persist(c: PetConfig) {
	const code = encodeConfig(c);
	try {
		localStorage.setItem(KEY, code);
	} catch {}
	clearTimeout(urlTimer);
	urlTimer = window.setTimeout(() => {
		history.replaceState(null, "", `?p=${code}`);
	}, 250);
}

export const useConfig = () => useStore(store);
export const getConfig = store.get;
export const useShared = () => useStore(shared);

export function setConfig(next: PetConfig) {
	store.set(next);
	shared.set(false);
	persist(next);
}

export function patchConfig(p: Partial<PetConfig>) {
	setConfig({ ...store.get(), ...p });
}

export function shareUrl(c: PetConfig) {
	return `${location.origin}/?p=${encodeConfig(c)}`;
}
