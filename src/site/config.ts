import { type CustomSprite, decodeCustom } from "@/engine/custom";
import { DEFAULT_CONFIG, decodeConfig, encodeConfig, type PetConfig } from "@/engine/model";
import { type PetPack, parsePackFile } from "@/engine/pack";
import { createStore, useStore } from "./store";

const KEY = "pawpal-config";
const SHELF = "pawpal-shelf";
const SLOT = "pawpal-slot";
const LEGACY_DRAFT = "pawpal-custom";
const SHELF_MAX = 30;

const read = (k: string) => {
	try {
		return localStorage.getItem(k);
	} catch {
		return null;
	}
};
const write = (k: string, v: string | null) => {
	try {
		if (v === null) localStorage.removeItem(k);
		else localStorage.setItem(k, v);
	} catch {}
};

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
/** Last high-res pack loaded in this session, so switching tabs doesn't lose it. */
let savedPack: PetPack | null = null;

// Support opening a hosted `.pawpal.json` directly via `/?src=https://…`.
const initialSrc = new URLSearchParams(location.search).get("src");
if (initialSrc && /^https?:\/\//i.test(initialSrc)) {
	fetch(initialSrc)
		.then((res) => (res.ok ? res.json() : null))
		.then((json) => {
			const parsed = parsePackFile(json, initialSrc);
			if (!parsed) return;
			savedPack = parsed.pack;
			store.set({ ...DEFAULT_CONFIG, ...parsed });
			shared.set(true);
		})
		.catch(() => {});
}

/* ---------- the shelf: every custom pet drawn here, each saved on its own ---------- */

export interface Saved {
	id: string;
	/** Full pet code: sprite, name, bark, size. */
	code: string;
}

const newId = () => Math.random().toString(36).slice(2, 10);

function loadShelf(): Saved[] {
	let list: Saved[] = [];
	try {
		const v = JSON.parse(read(SHELF) ?? "[]");
		if (Array.isArray(v))
			list = v.filter((x) => typeof x?.id === "string" && typeof x?.code === "string");
	} catch {}
	// Before the shelf there was one draft. Keep it.
	const legacy = decodeCustom(read(LEGACY_DRAFT));
	if (!list.length && legacy) {
		const id = newId();
		list = [{ id, code: encodeConfig({ ...DEFAULT_CONFIG, custom: legacy }) }];
		write(SHELF, JSON.stringify(list));
		write(SLOT, id);
	}
	write(LEGACY_DRAFT, null);
	return list;
}

const shelf = createStore<Saved[]>(loadShelf());
/** The shelf slot being edited. A friend's pet from a link isn't one until you change it. */
const slot = createStore<string | null>(start.shared ? null : read(SLOT));

function saveShelf(list: Saved[]) {
	shelf.set(list);
	write(SHELF, JSON.stringify(list));
}
function setSlot(id: string | null) {
	slot.set(id);
	if (id) write(SLOT, id);
}

export const useShelf = () => useStore(shelf);
export const useSlot = () => useStore(slot);

let urlTimer = 0;
function persist(c: PetConfig) {
	if (c.pack) {
		savedPack = c.pack;
		clearTimeout(urlTimer);
		return;
	}
	const code = encodeConfig(c);
	write(KEY, code);
	if (c.custom) {
		const id = slot.get();
		const list = shelf.get();
		if (id && list.some((s) => s.id === id)) {
			saveShelf(list.map((s) => (s.id === id ? { id, code } : s)));
		} else {
			const fresh = newId();
			saveShelf([...list, { id: fresh, code }].slice(-SHELF_MAX));
			setSlot(fresh);
		}
	}
	clearTimeout(urlTimer);
	urlTimer = window.setTimeout(() => {
		history.replaceState(null, "", `?p=${code}`);
	}, 250);
}

export const getSavedPack = () => savedPack;

export function applyPack(
	pack: PetPack,
	extra?: { name?: string; bark?: string; follow?: boolean },
) {
	savedPack = pack;
	patchConfig({
		pack,
		custom: null,
		accessory: "none",
		...(extra?.name !== undefined ? { name: extra.name } : {}),
		...(extra?.bark !== undefined ? { bark: extra.bark } : {}),
		...(extra?.follow !== undefined ? { follow: extra.follow } : {}),
	});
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

/** Back to a saved pet. */
export function openSaved(id: string) {
	const saved = shelf.get().find((s) => s.id === id);
	const c = saved && decodeConfig(saved.code);
	if (!c) return;
	setSlot(id);
	setConfig(c);
}

/** A new pet on the shelf; the one you were drawing stays where it was. */
export function addCustom(custom: CustomSprite, extra?: { name?: string; bark?: string }) {
	slot.set(null);
	patchConfig({
		custom,
		pack: null,
		accessory: "none",
		name: extra?.name ?? "",
		bark: extra?.bark ?? "",
	});
}

/** Custom mode: pick up where you left off, or start from `fallback`. */
export function resumeCustom(fallback: () => CustomSprite) {
	const list = shelf.get();
	const pick = list.find((s) => s.id === slot.get()) ?? list[list.length - 1];
	if (pick) openSaved(pick.id);
	else addCustom(fallback());
}

/** Returns a function that puts it back. */
export function removeSaved(id: string, fallback: () => CustomSprite): () => void {
	const list = shelf.get();
	const i = list.findIndex((s) => s.id === id);
	if (i < 0) return () => {};
	const removed = list[i];
	const wasCurrent = slot.get() === id;
	const before = store.get();
	const rest = list.filter((s) => s.id !== id);
	saveShelf(rest);
	let standIn: string | null = null;
	if (wasCurrent) {
		const next = rest[Math.min(i, rest.length - 1)];
		if (next) openSaved(next.id);
		else {
			addCustom(fallback());
			standIn = slot.get();
		}
	}
	return () => {
		const now = shelf.get().filter((s) => s.id !== id && s.id !== standIn);
		saveShelf([...now.slice(0, i), removed, ...now.slice(i)]);
		if (wasCurrent) {
			setSlot(id);
			setConfig(before);
		}
	};
}

export function shareUrl(c: PetConfig) {
	return `${location.origin}/?p=${encodeConfig(c)}`;
}
