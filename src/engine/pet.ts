import { DEFAULT_BARK, type PetConfig, spritePaths } from "./model";
import type { Pose } from "./sprites";

/*
 * A quiet pixel pet with no dependencies. It rests in a corner, blinks, looks toward
 * your cursor, stands up and wags when you come near, and dozes off when you leave.
 * Click to pet. Drag to carry it anywhere; it remembers the spot.
 */

const SPRING =
	"linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1)";

const CSS = `
.pawpal{position:fixed;top:0;left:0;z-index:2147483000;padding:0;margin:0;border:0;background:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;border-radius:6px;outline-offset:4px;-webkit-tap-highlight-color:transparent;line-height:0}
.pawpal[data-drag]{cursor:grabbing}
.pawpal *{pointer-events:none;box-sizing:border-box}
.pawpal-shadow{position:absolute;left:14%;right:14%;bottom:-2px;height:6px;border-radius:50%;background:rgb(0 0 0/.12);transition:scale .2s,opacity .2s}
.pawpal[data-drag] .pawpal-shadow{scale:.65;opacity:.5}
.pawpal-lift{display:block;transition:translate .3s ${SPRING},rotate .3s ${SPRING},scale .3s ${SPRING}}
.pawpal[data-drag] .pawpal-lift{translate:0 -8px;scale:1.08;rotate:-8deg}
.pawpal[data-drag][data-flip] .pawpal-lift{rotate:8deg}
.pawpal-fx{display:block;transform-origin:bottom}
.pawpal-fx[data-fx=hop]{animation:pawpal-hop 420ms ${SPRING}}
.pawpal-fx[data-fx=land]{animation:pawpal-land 360ms ${SPRING}}
.pawpal-flip{display:block}
.pawpal[data-flip] .pawpal-flip{transform:scaleX(-1)}
.pawpal svg{display:block}
.pawpal-zz{position:absolute;top:-10px;right:0;font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#a1a1a6;animation:pawpal-zz 2.4s ease-in-out infinite}
.pawpal-bubble{position:absolute;bottom:calc(100% + 6px);left:50%;white-space:nowrap;border-radius:999px;padding:3px 7px;font:600 11px/1.2 ui-sans-serif,system-ui,-apple-system,"PingFang SC",sans-serif;background:#fff;color:#111113;box-shadow:0 0 0 .5px rgb(0 0 0/.06),0 6px 16px -4px rgb(0 0 0/.16);opacity:0;animation:pawpal-bark .9s cubic-bezier(.2,.8,.2,1) forwards}
@media (prefers-color-scheme:dark){.pawpal-bubble{background:#333335;color:#eee}.pawpal-shadow{background:rgb(0 0 0/.4)}}
html.dark .pawpal-bubble{background:#333335;color:#eee}
html.dark .pawpal-shadow{background:rgb(0 0 0/.4)}
html:not(.dark) .pawpal-bubble{background:#fff;color:#111113}
html:not(.dark) .pawpal-shadow{background:rgb(0 0 0/.12)}
@keyframes pawpal-hop{0%{transform:none}35%{transform:translateY(-9px) scale(.96,1.06)}70%{transform:translateY(0) scale(1.06,.94)}100%{transform:none}}
@keyframes pawpal-land{0%{transform:scale(1.1,.88)}100%{transform:none}}
@keyframes pawpal-zz{0%,100%{opacity:0;transform:translate(0,2px)}40%,60%{opacity:1;transform:translate(3px,-4px)}}
@keyframes pawpal-bark{0%{opacity:0;transform:translate(-50%,4px) scale(.8)}20%{opacity:1;transform:translate(-50%,0) scale(1)}75%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-6px)}}
@media (prefers-reduced-motion:reduce){.pawpal *{animation-duration:1ms!important;transition-duration:1ms!important}}
`;

function injectStyle() {
	if (document.getElementById("pawpal-style")) return;
	const s = document.createElement("style");
	s.id = "pawpal-style";
	s.textContent = CSS;
	document.head.appendChild(s);
}

export interface MountOptions {
	/** localStorage key for the resting spot. Pass false to not remember. */
	storageKey?: string | false;
	/** Milliseconds of quiet before it dozes off. */
	sleepAfter?: number;
	/** Language for the default bark. */
	lang?: "zh" | "en";
	parent?: HTMLElement;
}

export interface PetHandle {
	update(config: Partial<PetConfig>, opts?: { lang?: "zh" | "en" }): void;
	pet(): void;
	destroy(): void;
	readonly element: HTMLButtonElement;
}

type Mood = "sit" | "alert" | "sleep";
const NEAR = 160;

export function mountPet(initial: PetConfig, options: MountOptions = {}): PetHandle {
	injectStyle();
	const storageKey = options.storageKey ?? "pawpal-pos";
	const sleepAfter = options.sleepAfter ?? 20_000;
	let lang = options.lang ?? (navigator.language.startsWith("zh") ? "zh" : "en");
	let cfg = { ...initial };

	const el = document.createElement("button");
	el.type = "button";
	el.className = "pawpal";
	const span = (className: string) => Object.assign(document.createElement("span"), { className });
	const lift = span("pawpal-lift");
	const fxEl = span("pawpal-fx");
	const flipEl = span("pawpal-flip");
	fxEl.append(flipEl);
	lift.append(fxEl);
	el.append(span("pawpal-shadow"), lift);
	(options.parent ?? document.body).appendChild(el);

	let w = 0;
	let h = 0;
	let pos = { x: 0, y: 0 };
	let mood: Mood = "sit";
	let flip = false;
	let blink = false;
	let wag = false;
	let running = false;
	let paddle = false;
	let dragging = false;
	let cursor: { x: number; y: number } | null = null;
	let drag: { dx: number; dy: number; sx: number; sy: number; moved: boolean } | null = null;
	let lastSvg = "";
	const timers = { sleep: 0, blink: 0, wag: 0, follow: 0, paddle: 0 };
	let raf = 0;

	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

	const measure = () => {
		const r = spritePaths(cfg, "sit");
		w = r.width * cfg.size;
		h = r.height * cfg.size;
	};
	const clamp = (p: { x: number; y: number }) => ({
		x: Math.min(window.innerWidth - w - 8, Math.max(8, p.x)),
		y: Math.min(window.innerHeight - h - 8, Math.max(8, p.y)),
	});
	const place = (p: { x: number; y: number }) => {
		pos = p;
		el.style.translate = `${p.x}px ${p.y}px`;
	};

	const pose = (): Pose =>
		dragging
			? paddle
				? "run"
				: "stand"
			: running
				? "run"
				: mood === "sleep"
					? "sleep"
					: mood === "alert"
						? wag
							? "standWag"
							: "stand"
						: "sit";

	const render = () => {
		const r = spritePaths(cfg, pose(), blink && mood !== "sleep");
		const svg = `<svg width="${r.width * cfg.size}" height="${r.height * cfg.size}" viewBox="0 ${-r.top} ${r.width} ${r.height}" shape-rendering="crispEdges" aria-hidden="true">${r.paths
			.map((p) => `<path fill="${p.fill}" d="${p.d}"/>`)
			.join("")}</svg>`;
		if (svg !== lastSvg) {
			flipEl.innerHTML = svg;
			lastSvg = svg;
		}
		el.toggleAttribute("data-flip", flip);
		el.toggleAttribute("data-drag", dragging);
		const zz = el.querySelector(".pawpal-zz");
		if (mood === "sleep" && !dragging) {
			if (!zz) {
				const z = document.createElement("span");
				z.className = "pawpal-zz";
				z.textContent = "z";
				el.appendChild(z);
			}
		} else zz?.remove();
		const kind = cfg.species === "cat" ? "cat" : cfg.species === "bunny" ? "bunny" : "pup";
		el.setAttribute("aria-label", cfg.name ? `${cfg.name}, pixel ${kind}` : `Pixel ${kind}`);
	};

	const setMood = (m: Mood) => {
		if (m === mood) return;
		mood = m;
		syncLoops();
		render();
	};

	const scheduleSleep = () => {
		clearTimeout(timers.sleep);
		timers.sleep = window.setTimeout(() => setMood("sleep"), sleepAfter);
	};

	function syncLoops() {
		// Blink now and then while awake.
		if (mood !== "sleep" && !timers.blink) {
			const loop = () => {
				timers.blink = window.setTimeout(
					() => {
						blink = true;
						render();
						timers.blink = window.setTimeout(() => {
							blink = false;
							render();
							loop();
						}, 140);
					},
					2500 + Math.random() * 3500,
				);
			};
			loop();
		} else if (mood === "sleep" && timers.blink) {
			clearTimeout(timers.blink);
			timers.blink = 0;
			blink = false;
		}
		// Wag only when you're close.
		const shouldWag = mood === "alert" && !dragging;
		if (shouldWag && !timers.wag) {
			timers.wag = window.setInterval(() => {
				wag = !wag;
				render();
			}, 170);
		} else if (!shouldWag && timers.wag) {
			clearInterval(timers.wag);
			timers.wag = 0;
			wag = false;
		}
		// Paddle legs while carried.
		if (dragging && !timers.paddle) {
			timers.paddle = window.setInterval(() => {
				paddle = !paddle;
				render();
			}, 140);
		} else if (!dragging && timers.paddle) {
			clearInterval(timers.paddle);
			timers.paddle = 0;
			paddle = false;
		}
		// Optional: chase the cursor.
		const shouldFollow = cfg.follow && !reduced;
		if (shouldFollow && !timers.follow) {
			let frame = 0;
			timers.follow = window.setInterval(() => {
				if (!cursor || drag) return;
				const dx = cursor.x - w / 2 - pos.x;
				const dy = cursor.y + 18 - pos.y;
				const d = Math.hypot(dx, dy);
				if (d > 28) {
					const k = Math.min(9, d) / d;
					place({ x: pos.x + dx * k, y: pos.y + dy * k });
					flip = dx < 0;
					running = ++frame % 2 === 1;
					if (mood !== "alert") setMood("alert");
					scheduleSleep();
					render();
				} else if (running) {
					running = false;
					render();
				}
			}, 90);
		} else if (!shouldFollow && timers.follow) {
			clearInterval(timers.follow);
			timers.follow = 0;
			running = false;
		}
	}

	const playFx = (name: "hop" | "land") => {
		fxEl.removeAttribute("data-fx");
		void fxEl.offsetWidth; // restart the animation
		fxEl.setAttribute("data-fx", name);
	};

	const bark = () => cfg.bark || DEFAULT_BARK[cfg.species][lang];

	const pet = () => {
		setMood("alert");
		scheduleSleep();
		playFx("hop");
		el.querySelector(".pawpal-bubble")?.remove();
		const b = document.createElement("span");
		b.className = "pawpal-bubble";
		b.textContent = bark();
		b.addEventListener("animationend", () => b.remove());
		el.appendChild(b);
	};

	/* ---------- events ---------- */

	const onMove = (e: PointerEvent) => {
		if (e.pointerType !== "mouse") return;
		cursor = { x: e.clientX, y: e.clientY };
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			if (!cursor || drag) return;
			const cx = pos.x + w / 2;
			const near = Math.hypot(cursor.x - cx, cursor.y - (pos.y + h / 2)) < NEAR;
			if (mood === "sleep") {
				if (!near) return; // far-away movement doesn't wake it
			} else scheduleSleep();
			if (near) {
				setMood("alert");
				scheduleSleep();
			} else if (mood === "alert") setMood("sit");
			if (Math.abs(cursor.x - cx) > 6 && flip !== cursor.x < cx) {
				flip = cursor.x < cx;
				render();
			}
		});
	};
	const onResize = () => place(clamp(pos));

	el.addEventListener("pointerdown", (e) => {
		if (e.button !== 0) return;
		el.setPointerCapture(e.pointerId);
		drag = {
			dx: e.clientX - pos.x,
			dy: e.clientY - pos.y,
			sx: e.clientX,
			sy: e.clientY,
			moved: false,
		};
	});
	el.addEventListener("pointermove", (e) => {
		const d = drag;
		if (!d) return;
		if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
		if (!d.moved) {
			d.moved = true;
			dragging = true;
			mood = "alert";
			syncLoops();
		}
		if (e.movementX) flip = e.movementX < 0;
		place(clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }));
		render();
	});
	el.addEventListener("pointerup", () => {
		const d = drag;
		drag = null;
		if (!d) return;
		if (!d.moved) return pet();
		dragging = false;
		syncLoops();
		render();
		playFx("land");
		scheduleSleep();
		if (storageKey) {
			try {
				localStorage.setItem(storageKey, JSON.stringify(pos));
			} catch {}
		}
	});
	el.addEventListener("pointercancel", () => {
		drag = null;
		dragging = false;
		syncLoops();
		render();
	});
	el.addEventListener("click", (e) => {
		if (e.detail === 0) pet(); // keyboard
	});
	window.addEventListener("pointermove", onMove, { passive: true });
	window.addEventListener("resize", onResize);

	/* ---------- start ---------- */

	measure();
	let saved: { x: number; y: number } | null = null;
	if (storageKey) {
		try {
			saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
		} catch {}
	}
	place(clamp(saved ?? { x: window.innerWidth - w - 28, y: window.innerHeight - h - 24 }));
	syncLoops();
	scheduleSleep();
	render();

	return {
		element: el,
		pet,
		update(next, opts) {
			if (opts?.lang) lang = opts.lang;
			const bottom = pos.y + h;
			cfg = { ...cfg, ...next };
			measure();
			// Keep its feet where they were when the hat makes it taller.
			place(clamp({ x: pos.x, y: bottom - h }));
			syncLoops();
			render();
		},
		destroy() {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("resize", onResize);
			for (const id of Object.values(timers)) {
				clearTimeout(id);
				clearInterval(id);
			}
			cancelAnimationFrame(raf);
			el.remove();
		},
	};
}
