import { createStore, useStore } from "./store";

const dark = createStore(document.documentElement.classList.contains("dark"));

export function setDark(next: boolean) {
	const root = document.documentElement;
	root.classList.add("[&_*]:!transition-none");
	root.classList.toggle("dark", next);
	root.classList.toggle("light", !next);
	localStorage.setItem("pk-theme", next ? "dark" : "light");
	requestAnimationFrame(() => root.classList.remove("[&_*]:!transition-none"));
	dark.set(next);
}

export const useDark = () => useStore(dark);
