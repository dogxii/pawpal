import { defaultBark, encodeConfig, type PetConfig, spritePaths, spriteRows } from "./model";
import { packDisplayHeight, packFrame } from "./pack";
import type { Pose } from "./sprites";

/*
 * A quiet pixel pet with no dependencies. It rests in a corner, blinks, looks toward
 * your cursor, stands up and wags when you come near, and dozes off when you leave.
 *
 * Click to pet. Stroke it (move the cursor back and forth over it) and it squints happily;
 * keep going and it rolls over. Drag to carry it anywhere. Throw it and it flies, bounces,
 * gets a little dizzy, then trots back to your cursor. Now and then it stretches or yawns.
 */

const SPRING =
	"linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1)";

const px = (rows: string[], fill: string, s = 2) =>
	`<svg width="${rows[0].length * s}" height="${rows.length * s}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true"><path fill="${fill}" d="${rows
		.flatMap((r, y) => [...r].map((ch, x) => (ch === "x" ? `M${x} ${y}h1v1h-1z` : "")))
		.join("")}"/></svg>`;
const HEART = px(["xx.xx", "xxxxx", ".xxx.", "..x.."], "#ff5d7a");
const STAR = px([".x.", "xxx", ".x."], "#f5c542");

const CSS = `
.pawpal{position:fixed;top:0;left:0;z-index:2147483000;padding:0;margin:0;border:0;background:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;border-radius:6px;outline-offset:4px;-webkit-tap-highlight-color:transparent;line-height:0}
.pawpal[data-drag]{cursor:grabbing}
.pawpal *{pointer-events:none;box-sizing:border-box}
.pawpal-shadow{position:absolute;left:14%;right:14%;bottom:-2px;height:6px;border-radius:50%;background:rgb(0 0 0/.12);transition:scale .2s,opacity .2s}
.pawpal:is([data-drag],[data-air]) .pawpal-shadow{scale:.65;opacity:.5}
.pawpal-lift{display:block;transition:translate .3s ${SPRING},rotate .3s ${SPRING},scale .3s ${SPRING}}
.pawpal[data-drag] .pawpal-lift{translate:0 -8px;scale:1.08;rotate:-8deg}
.pawpal[data-drag][data-flip] .pawpal-lift{rotate:8deg}
.pawpal[data-roll] .pawpal-lift{animation:pawpal-wiggle .45s ease-in-out infinite alternate}
.pawpal-fx{display:block;transform-origin:bottom}
.pawpal-fx[data-fx=hop]{animation:pawpal-hop 420ms ${SPRING}}
.pawpal-fx[data-fx=land]{animation:pawpal-land 360ms ${SPRING}}
.pawpal-fx[data-fx=twitch]{animation:pawpal-twitch 360ms ease-in-out}
.pawpal-fx[data-fx=stretch]{animation:pawpal-stretch 900ms ${SPRING}}
.pawpal-flip{display:block}
.pawpal[data-flip] .pawpal-flip{transform:scaleX(-1)}
.pawpal[data-roll] .pawpal-flip{scale:1 -1;translate:0 var(--pawpal-roll,0)}
.pawpal svg{display:block}
.pawpal-sheet{display:block;overflow:hidden}
.pawpal-sheet>img{display:block;height:100%;max-width:none;user-select:none}
.pawpal-zz{position:absolute;top:-10px;right:0;font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#a1a1a6;animation:pawpal-zz 2.4s ease-in-out infinite}
.pawpal-bubble{position:absolute;bottom:calc(100% + 6px);left:50%;white-space:nowrap;border-radius:999px;padding:3px 7px;font:600 11px/1.2 ui-sans-serif,system-ui,-apple-system,"PingFang SC",sans-serif;background:#fff;color:#111113;box-shadow:0 0 0 .5px rgb(0 0 0/.06),0 6px 16px -4px rgb(0 0 0/.16);opacity:0;animation:pawpal-bark .9s cubic-bezier(.2,.8,.2,1) forwards}
.pawpal-heart{position:absolute;bottom:70%;opacity:0;animation:pawpal-heart 1.1s cubic-bezier(.2,.8,.2,1) forwards}
.pawpal-stars{position:absolute;left:50%;bottom:100%;width:0;height:0;animation:pawpal-orbit 1s linear infinite}
.pawpal-stars>svg{position:absolute;margin:-3px}
.pawpal-stars>svg:first-child{translate:-12px 0}
.pawpal-stars>svg:last-child{translate:12px 0}
@media (max-width:640px){.pawpal[data-hide-mobile]{display:none}}
.pawpal-menu{position:fixed;z-index:2147483001;display:flex;flex-direction:column;gap:2px;min-width:112px;padding:4px;border-radius:12px;background:#fff;color:#111113;box-shadow:0 0 0 .5px rgb(0 0 0/.08),0 12px 28px -6px rgb(0 0 0/.18);font:500 12px/1.2 ui-sans-serif,system-ui,-apple-system,"PingFang SC",sans-serif}
.pawpal-menu a,.pawpal-menu button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;text-decoration:none;text-align:left;cursor:pointer}
.pawpal-menu a:hover,.pawpal-menu button:hover{background:rgb(0 0 0/.06)}
@media (prefers-color-scheme:dark){html:not(.light):not([data-theme="light"]) .pawpal-bubble,html:not(.light):not([data-theme="light"]) .pawpal-menu{background:#29292f;color:#eee}html:not(.light):not([data-theme="light"]) .pawpal-menu a:hover,html:not(.light):not([data-theme="light"]) .pawpal-menu button:hover{background:rgb(255 255 255/.08)}html:not(.light):not([data-theme="light"]) .pawpal-shadow{background:rgb(0 0 0/.4)}}
html.dark .pawpal-bubble,html[data-theme="dark"] .pawpal-bubble,html.dark .pawpal-menu,html[data-theme="dark"] .pawpal-menu{background:#29292f;color:#eee}
html.dark .pawpal-menu a:hover,html[data-theme="dark"] .pawpal-menu a:hover,html.dark .pawpal-menu button:hover,html[data-theme="dark"] .pawpal-menu button:hover{background:rgb(255 255 255/.08)}
html.dark .pawpal-shadow,html[data-theme="dark"] .pawpal-shadow{background:rgb(0 0 0/.4)}
@keyframes pawpal-hop{0%{transform:none}35%{transform:translateY(-9px) scale(.96,1.06)}70%{transform:translateY(0) scale(1.06,.94)}100%{transform:none}}
@keyframes pawpal-land{0%{transform:scale(1.18,.8)}100%{transform:none}}
@keyframes pawpal-twitch{0%,100%{transform:none}30%{transform:rotate(-3deg)}65%{transform:rotate(2deg)}}
@keyframes pawpal-stretch{0%{transform:none}35%,60%{transform:scale(1.14,.88)}100%{transform:none}}
@keyframes pawpal-wiggle{from{rotate:-6deg}to{rotate:6deg}}
@keyframes pawpal-zz{0%,100%{opacity:0;transform:translate(0,2px)}40%,60%{opacity:1;transform:translate(3px,-4px)}}
@keyframes pawpal-bark{0%{opacity:0;transform:translate(-50%,4px) scale(.8)}20%{opacity:1;transform:translate(-50%,0) scale(1)}75%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-6px)}}
@keyframes pawpal-heart{0%{opacity:0;transform:translateY(4px) scale(.6)}25%{opacity:1;transform:translateY(-4px) scale(1)}100%{opacity:0;transform:translateY(-22px) scale(.9)}}
@keyframes pawpal-orbit{to{rotate:360deg}}
@media (prefers-reduced-motion:reduce){.pawpal *{animation-duration:1ms!important;transition-duration:1ms!important}.pawpal-bubble{animation:none!important;opacity:1!important;transform:translate(-50%,0)}.pawpal-zz{animation:none!important;opacity:.7!important}}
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
	/** Language for the default bark and context menu. */
	lang?: "zh" | "en";
	/** Starting corner when no spot is saved yet. */
	side?: "right" | "left";
	/** Hide on small mobile screens (<= 640px). */
	hideMobile?: boolean;
	/** Show a quiet right-click menu (Hide / PawPal link). Defaults to true. */
	menu?: boolean;
	/** Base URL used for the PawPal attribution link. */
	origin?: string;
	/** Source URL when loaded via data-src (used for the PawPal attribution link). */
	src?: string;
	parent?: HTMLElement;
}

export interface PetHandle {
	update(config: Partial<PetConfig>, opts?: { lang?: "zh" | "en" }): void;
	pet(): void;
	destroy(): void;
	readonly element: HTMLButtonElement;
}

type Mood = "sit" | "alert" | "sleep";
type Point = { x: number; y: number };

const NEAR = 160;
/* Throwing (px/ms, px/ms²). */
const THROW = 0.5;
const MAX_SPEED = 3.2;
const GRAVITY = 0.0026;
const AIR = 0.0005;
const WALL = 0.55;
const FLOOR = 0.4;
const SLIDE = 0.006;
/* Walking back. */
const WALK = 0.14;
const STOP = 28;

export function mountPet(initial: PetConfig, options: MountOptions = {}): PetHandle {
	injectStyle();
	const storageKey = options.storageKey ?? "pawpal-pos";
	const sleepAfter = options.sleepAfter ?? 20_000;
	const side = options.side === "left" ? "left" : "right";
	const showMenu = options.menu ?? true;
	const origin = (options.origin ?? "https://pet.dogxi.me").replace(/\/$/, "");
	let lang = options.lang ?? (navigator.language.startsWith("zh") ? "zh" : "en");
	let cfg = { ...initial };

	const el = document.createElement("button");
	el.type = "button";
	el.className = "pawpal";
	if (options.hideMobile) el.setAttribute("data-hide-mobile", "");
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
	let pos: Point = { x: 0, y: 0 };
	let home: Point = { x: 0, y: 0 };
	let mood: Mood = "sit";
	let flip = false;
	let blink = false;
	let stroked = false;
	let wag = false;
	let running = false;
	let paddle = false;
	let dragging = false;
	let airborne = false;
	let walking = false;
	let dizzy = false;
	let rolled = false;
	let cursor: Point | null = null;
	let drag: {
		dx: number;
		dy: number;
		sx: number;
		sy: number;
		moved: boolean;
		trail: { x: number; y: number; t: number }[];
	} | null = null;
	let lastSvg = "";
	let sheetBox: HTMLSpanElement | null = null;
	let sheetImg: HTMLImageElement | null = null;
	let lastSheet = "";
	const timers = {
		sleep: 0,
		blink: 0,
		wag: 0,
		follow: 0,
		paddle: 0,
		happy: 0,
		roll: 0,
		wake: 0,
		idle: 0,
		yawn: 0,
		bubble: 0,
		dizzy: 0,
	};
	let raf = 0;
	let motion = 0; // rAF for flying and walking

	const mq =
		typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
	let reduced = mq?.matches ?? false;
	const busy = () => dragging || airborne || walking || dizzy || rolled;

	const measure = () => {
		if (cfg.pack) {
			w = cfg.pack.displayWidth;
			h = packDisplayHeight(cfg.pack, w);
			el.style.setProperty("--pawpal-roll", "0px");
			return;
		}
		const r = spritePaths(cfg, "sit");
		w = r.width * cfg.size;
		h = r.height * cfg.size;
		// Lying on its back is the sleep sprite upside down: push it back down to the floor.
		const rows = spriteRows(cfg, "sleep");
		const empty = rows.findIndex((row) => /[^.]/.test(row));
		el.style.setProperty("--pawpal-roll", `${(Math.max(0, empty) + r.top) * cfg.size}px`);
	};
	const bounds = () => ({
		minX: 8,
		minY: 8,
		maxX: window.innerWidth - w - 8,
		maxY: window.innerHeight - h - 8,
	});
	const clamp = (p: Point) => {
		const b = bounds();
		return {
			x: Math.min(b.maxX, Math.max(b.minX, p.x)),
			y: Math.min(b.maxY, Math.max(b.minY, p.y)),
		};
	};
	const place = (p: Point) => {
		pos = p;
		el.style.translate = `${p.x}px ${p.y}px`;
	};
	const save = () => {
		home = pos;
		if (!storageKey) return;
		try {
			localStorage.setItem(storageKey, JSON.stringify(pos));
		} catch {}
	};

	const pose = (): Pose =>
		rolled
			? "sleep"
			: dragging || airborne || walking
				? paddle
					? "run"
					: "stand"
				: running
					? "run"
					: dizzy
						? "sit"
						: mood === "sleep"
							? "sleep"
							: mood === "alert"
								? wag
									? "standWag"
									: "stand"
								: "sit";

	const render = () => {
		const shut = dizzy || (blink && mood !== "sleep");
		if (cfg.pack) {
			if (!sheetBox || !sheetImg) {
				flipEl.innerHTML = "";
				lastSvg = "";
				sheetBox = span("pawpal-sheet");
				sheetImg = document.createElement("img");
				sheetImg.alt = "";
				sheetImg.draggable = false;
				sheetBox.append(sheetImg);
				flipEl.append(sheetBox);
			}
			const frame = packFrame(cfg.pack, pose(), shut);
			sheetBox.style.width = `${w}px`;
			sheetBox.style.height = `${h}px`;
			if (cfg.pack.sheet !== lastSheet) {
				sheetImg.src = cfg.pack.sheet;
				lastSheet = cfg.pack.sheet;
			}
			sheetImg.style.width = `${w * cfg.pack.frames}px`;
			sheetImg.style.imageRendering = cfg.pack.pixelated ? "pixelated" : "auto";
			sheetImg.style.translate = `${-frame * w}px 0`;
		} else {
			if (sheetBox) {
				sheetBox = null;
				sheetImg = null;
				lastSheet = "";
			}
			const r = spritePaths(cfg, pose(), shut);
			const svg = `<svg width="${r.width * cfg.size}" height="${r.height * cfg.size}" viewBox="0 ${-r.top} ${r.width} ${r.height}" shape-rendering="crispEdges" aria-hidden="true">${r.paths
				.map((p) => `<path fill="${p.fill}" d="${p.d}"/>`)
				.join("")}</svg>`;
			if (svg !== lastSvg) {
				flipEl.innerHTML = svg;
				lastSvg = svg;
			}
		}
		el.toggleAttribute("data-flip", flip);
		el.toggleAttribute("data-drag", dragging);
		el.toggleAttribute("data-air", airborne);
		el.toggleAttribute("data-roll", rolled);
		const zz = el.querySelector(".pawpal-zz");
		if (mood === "sleep" && !busy()) {
			if (!zz) {
				const z = document.createElement("span");
				z.className = "pawpal-zz";
				z.textContent = "z";
				el.appendChild(z);
			}
		} else zz?.remove();
		const stars = el.querySelector(".pawpal-stars");
		if (dizzy && !stars) {
			const s = span("pawpal-stars");
			s.innerHTML = STAR + STAR;
			el.appendChild(s);
		} else if (!dizzy) stars?.remove();
		const kind =
			cfg.custom || cfg.pack
				? "pet"
				: cfg.species === "cat"
					? "cat"
					: cfg.species === "bunny"
						? "bunny"
						: "pup";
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
		timers.sleep = window.setTimeout(() => {
			if (busy()) return scheduleSleep();
			stroked = false;
			setMood("sleep");
		}, sleepAfter);
	};

	function syncLoops() {
		// Blink now and then while awake.
		const shouldBlink = mood !== "sleep" && !reduced;
		if (shouldBlink && !timers.blink) {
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
		} else if (!shouldBlink && timers.blink) {
			clearTimeout(timers.blink);
			timers.blink = 0;
			blink = false;
		}
		// Wag when you're close, or while it's being stroked.
		const shouldWag = (mood === "alert" || stroked) && !busy() && !reduced;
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
		// Paddle legs while carried, flying or trotting.
		const moving = (dragging || airborne || walking) && !reduced;
		if (moving && !timers.paddle) {
			timers.paddle = window.setInterval(
				() => {
					paddle = !paddle;
					render();
				},
				walking ? 130 : 140,
			);
		} else if (!moving && timers.paddle) {
			clearInterval(timers.paddle);
			timers.paddle = 0;
			paddle = false;
		}
		// Optional: chase the cursor.
		const shouldFollow = cfg.follow && !reduced;
		if (shouldFollow && !timers.follow) {
			let frame = 0;
			timers.follow = window.setInterval(() => {
				if (!cursor || drag || busy()) return;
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

	const playFx = (name: "hop" | "land" | "twitch" | "stretch") => {
		if (reduced) return;
		fxEl.removeAttribute("data-fx");
		void fxEl.offsetWidth; // restart the animation
		fxEl.setAttribute("data-fx", name);
	};

	const bark = () => cfg.bark || defaultBark(cfg, lang);

	const pet = () => {
		if (busy()) return;
		stroked = false;
		setMood("alert");
		scheduleSleep();
		playFx("hop");
		clearTimeout(timers.bubble);
		el.querySelector(".pawpal-bubble")?.remove();
		const b = document.createElement("span");
		b.className = "pawpal-bubble";
		b.textContent = bark();
		if (reduced) {
			timers.bubble = window.setTimeout(() => b.remove(), 900);
		} else {
			b.addEventListener("animationend", () => b.remove());
		}
		el.appendChild(b);
	};

	const heart = () => {
		if (reduced) return;
		const s = span("pawpal-heart");
		s.innerHTML = HEART;
		s.style.left = `${flip ? 8 : w - 18 + Math.random() * 6}px`;
		s.addEventListener("animationend", () => s.remove());
		el.appendChild(s);
	};

	/* ---------- stroking ---------- */

	const stroke = { dir: 0, travel: 0, flips: [] as number[], since: 0, lastHeart: 0, lastX: 0 };

	const onStroke = (x: number) => {
		const now = performance.now();
		const dx = x - stroke.lastX;
		stroke.lastX = x;
		if (!dx) return;
		const dir = Math.sign(dx);
		if (dir === stroke.dir) {
			stroke.travel += Math.abs(dx);
			return;
		}
		if (stroke.travel > 5) stroke.flips.push(now);
		stroke.dir = dir;
		stroke.travel = Math.abs(dx);
		stroke.flips = stroke.flips.filter((t) => now - t < 1200);
		if (stroke.flips.length < 2) return;

		// It's being stroked: keep the eyes as they are, just wag and float a quiet heart.
		if (!stroked) {
			stroked = true;
			stroke.since = now;
			if (mood === "sleep") setMood("alert");
			syncLoops();
			render();
		}
		scheduleSleep();
		if (now - stroke.lastHeart > 950) {
			stroke.lastHeart = now;
			heart();
		}
		clearTimeout(timers.happy);
		timers.happy = window.setTimeout(() => {
			stroked = false;
			stroke.flips = [];
			syncLoops();
			render();
		}, 900);
		// Keep going and it rolls over for a belly rub.
		if (!rolled && !reduced && now - stroke.since > 3200) {
			rolled = true;
			stroke.since = Number.POSITIVE_INFINITY;
			syncLoops();
			render();
			clearTimeout(timers.roll);
			timers.roll = window.setTimeout(() => {
				rolled = false;
				stroke.since = performance.now();
				syncLoops();
				render();
				playFx("hop");
			}, 2600);
		}
	};

	/* ---------- throwing ---------- */

	let spin = 0;
	const setSpin = (deg: number | null) => {
		if (deg === null) {
			// Unwind to the nearest upright angle, then let the spring finish it.
			lift.style.transition = "none";
			lift.style.rotate = `${((((spin + 180) % 360) + 360) % 360) - 180}deg`;
			void lift.offsetWidth;
			lift.style.transition = "";
			lift.style.rotate = "";
			spin = 0;
			return;
		}
		spin = deg;
		lift.style.transition = "none";
		lift.style.rotate = `${deg}deg`;
	};

	const stopMotion = () => {
		cancelAnimationFrame(motion);
		motion = 0;
		if (airborne) setSpin(null);
		airborne = false;
		walking = false;
	};

	const fly = (vx: number, vy: number) => {
		stopMotion();
		airborne = true;
		stroked = false;
		mood = "alert";
		syncLoops();
		render();
		let last = performance.now();
		const start = last;
		let bounced = false;
		let grounded = false;
		const step = (now: number) => {
			const dt = Math.min(32, now - last);
			last = now;
			const b = bounds();
			let { x, y } = pos;
			if (!grounded) {
				vy += GRAVITY * dt;
				vx *= 1 - AIR * dt;
			} else vx *= 1 - SLIDE * dt;
			x += vx * dt;
			y += vy * dt;
			if (x < b.minX || x > b.maxX) {
				x = x < b.minX ? b.minX : b.maxX;
				vx = -vx * WALL;
				bounced = true;
			}
			if (y < b.minY) {
				y = b.minY;
				vy = -vy * WALL;
			}
			if (y >= b.maxY) {
				y = b.maxY;
				if (!grounded && vy > 0.35) {
					vy = -vy * FLOOR;
					vx *= 0.8;
					bounced = true;
					playFx("land");
				} else {
					vy = 0;
					if (!grounded) {
						grounded = true;
						setSpin(null);
						playFx("land");
					}
				}
			}
			if (Math.abs(vx) > 0.02) flip = vx < 0;
			if (!grounded) setSpin(spin + vx * dt * 0.45);
			place({ x, y });
			render();
			if (grounded && Math.abs(vx) < 0.03) {
				motion = 0;
				airborne = false;
				syncLoops();
				render();
				if (bounced || now - start > 700) daze();
				else walkBack();
				return;
			}
			motion = requestAnimationFrame(step);
		};
		motion = requestAnimationFrame(step);
	};

	const daze = () => {
		dizzy = true;
		syncLoops();
		render();
		clearTimeout(timers.dizzy);
		timers.dizzy = window.setTimeout(() => {
			dizzy = false;
			playFx("twitch");
			render();
			walkBack();
		}, 1300);
	};

	/** Trot back to the cursor (stopping beside it) or, if you've left, to its old spot. */
	const walkBack = () => {
		walking = true;
		syncLoops();
		let last = performance.now();
		const start = last;
		const step = (now: number) => {
			const dt = Math.min(32, now - last);
			last = now;
			const target = cursor
				? clamp({
						x: cursor.x - w / 2 + (pos.x + w / 2 < cursor.x ? -w / 2 - STOP : w / 2 + STOP),
						y: cursor.y - h / 2,
					})
				: home;
			const dx = target.x - pos.x;
			const dy = target.y - pos.y;
			const d = Math.hypot(dx, dy);
			if (d < 4 || now - start > 9000) {
				motion = 0;
				walking = false;
				if (cursor) flip = cursor.x < pos.x + w / 2;
				syncLoops();
				render();
				save();
				scheduleSleep();
				return;
			}
			const k = Math.min(d, WALK * dt) / d;
			flip = dx < 0;
			place({ x: pos.x + dx * k, y: pos.y + dy * k });
			render();
			motion = requestAnimationFrame(step);
		};
		motion = requestAnimationFrame(step);
	};

	/* ---------- idle ---------- */

	const scheduleIdle = () => {
		clearTimeout(timers.idle);
		if (reduced) return;
		timers.idle = window.setTimeout(
			() => {
				const near =
					cursor && Math.hypot(cursor.x - pos.x - w / 2, cursor.y - pos.y - h / 2) < NEAR;
				if (mood === "sit" && !busy() && !stroked && !near && !document.hidden) {
					const pick = Math.random();
					if (pick < 0.4) {
						// Look around.
						let n = 0;
						const look = () => {
							flip = !flip;
							render();
							if (++n < 3) timers.idle = window.setTimeout(look, 450);
							else scheduleIdle();
						};
						return look();
					}
					if (pick < 0.75) {
						playFx("stretch");
					} else {
						// Yawn: a long, slow blink.
						blink = true;
						render();
						clearTimeout(timers.yawn);
						timers.yawn = window.setTimeout(() => {
							blink = false;
							render();
						}, 900);
					}
				}
				scheduleIdle();
			},
			14_000 + Math.random() * 16_000,
		);
	};

	/* ---------- events ---------- */

	const onMove = (e: PointerEvent) => {
		if (e.pointerType !== "mouse") return;
		cursor = { x: e.clientX, y: e.clientY };
		const over =
			!e.buttons &&
			!(dragging || airborne || walking || dizzy) &&
			cursor.x > pos.x - 4 &&
			cursor.x < pos.x + w + 4 &&
			cursor.y > pos.y - 4 &&
			cursor.y < pos.y + h + 4;
		if (over) onStroke(cursor.x);
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			if (!cursor || drag || busy()) return;
			const cx = pos.x + w / 2;
			const near = Math.hypot(cursor.x - cx, cursor.y - (pos.y + h / 2)) < NEAR;
			if (mood === "sleep") {
				if (!near) {
					clearTimeout(timers.wake);
					timers.wake = 0;
					return;
				}
				// Asleep: an ear twitch first; it only wakes if you stay.
				if (!timers.wake) {
					playFx("twitch");
					timers.wake = window.setTimeout(() => {
						timers.wake = 0;
						const c = cursor;
						if (c && Math.hypot(c.x - cx, c.y - (pos.y + h / 2)) < NEAR) setMood("alert");
					}, 1400);
				}
				return;
			}
			scheduleSleep();
			if (near) setMood("alert");
			else if (mood === "alert") setMood("sit");
			if (Math.abs(cursor.x - cx) > 6 && flip !== cursor.x < cx) {
				flip = cursor.x < cx;
				render();
			}
		});
	};
	const onLeave = (e: MouseEvent) => {
		if (!e.relatedTarget) cursor = null;
	};
	const onResize = () => place(clamp(pos));

	el.addEventListener("pointerdown", (e) => {
		if (e.button !== 0) return;
		el.setPointerCapture(e.pointerId);
		if (airborne || walking) {
			// Caught it.
			stopMotion();
			clearTimeout(timers.dizzy);
			dizzy = false;
		}
		clearTimeout(timers.roll);
		rolled = false;
		drag = {
			dx: e.clientX - pos.x,
			dy: e.clientY - pos.y,
			sx: e.clientX,
			sy: e.clientY,
			moved: false,
			trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
		};
	});
	el.addEventListener("pointermove", (e) => {
		const d = drag;
		if (!d) return;
		d.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
		if (d.trail.length > 8) d.trail.shift();
		if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
		if (!d.moved) {
			d.moved = true;
			dragging = true;
			stroked = false;
			mood = "alert";
			syncLoops();
		}
		if (e.movementX) flip = e.movementX < 0;
		place(clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }));
		render();
	});
	el.addEventListener("pointerup", (e) => {
		const d = drag;
		drag = null;
		if (!d) return;
		if (!d.moved) return pet();
		dragging = false;
		// Release velocity from the last ~80ms of the drag.
		const recent = d.trail.filter((p) => e.timeStamp - p.t < 80);
		const first = recent[0];
		const dt = first ? e.timeStamp - first.t : 0;
		let vx = first && dt > 0 ? (e.clientX - first.x) / dt : 0;
		let vy = first && dt > 0 ? (e.clientY - first.y) / dt : 0;
		const speed = Math.hypot(vx, vy);
		if (speed > THROW && !reduced) {
			const k = Math.min(1, MAX_SPEED / speed);
			vx *= k;
			vy *= k;
			return fly(vx, vy);
		}
		syncLoops();
		render();
		playFx("land");
		scheduleSleep();
		save();
	});
	el.addEventListener("pointercancel", () => {
		drag = null;
		dragging = false;
		syncLoops();
		render();
	});
	let menuEl: HTMLDivElement | null = null;
	const closeMenu = () => {
		if (!menuEl) return;
		menuEl.remove();
		menuEl = null;
		window.removeEventListener("pointerdown", onOutsideMenu, true);
		window.removeEventListener("keydown", onMenuKey);
	};
	const onOutsideMenu = (e: PointerEvent) => {
		if (menuEl && !menuEl.contains(e.target as Node)) closeMenu();
	};
	const onMenuKey = (e: KeyboardEvent) => {
		if (e.key === "Escape") closeMenu();
	};
	const openMenu = () => {
		closeMenu();
		const m = document.createElement("div");
		m.className = "pawpal-menu";
		m.setAttribute("role", "menu");
		const hideBtn = document.createElement("button");
		hideBtn.type = "button";
		hideBtn.setAttribute("role", "menuitem");
		hideBtn.textContent = lang === "zh" ? "暂时收起" : "Hide for now";
		hideBtn.addEventListener("click", () => destroy());
		const link = document.createElement("a");
		link.href = cfg.pack
			? options.src && /^https?:\/\//i.test(options.src)
				? `${origin}/?src=${encodeURIComponent(options.src)}`
				: origin
			: `${origin}/?p=${encodeConfig(cfg)}`;
		link.target = "_blank";
		link.rel = "noopener noreferrer";
		link.setAttribute("role", "menuitem");
		link.textContent = lang === "zh" ? "来自 PawPal ↗" : "Made with PawPal ↗";
		link.addEventListener("click", closeMenu);
		m.append(hideBtn, link);
		(options.parent ?? document.body).appendChild(m);
		const mw = m.offsetWidth || 128;
		const mh = m.offsetHeight || 68;
		const left = Math.min(window.innerWidth - mw - 8, Math.max(8, pos.x + w / 2 - mw / 2));
		const top = pos.y - mh - 8 >= 8 ? pos.y - mh - 8 : pos.y + h + 8;
		m.style.left = `${Math.round(left)}px`;
		m.style.top = `${Math.round(top)}px`;
		menuEl = m;
		window.addEventListener("pointerdown", onOutsideMenu, true);
		window.addEventListener("keydown", onMenuKey);
	};

	const destroy = () => {
		closeMenu();
		mq?.removeEventListener("change", onMotionChange);
		window.removeEventListener("pointermove", onMove);
		document.removeEventListener("mouseout", onLeave);
		window.removeEventListener("resize", onResize);
		for (const id of Object.values(timers)) {
			clearTimeout(id);
			clearInterval(id);
		}
		cancelAnimationFrame(raf);
		cancelAnimationFrame(motion);
		el.remove();
	};

	el.addEventListener("contextmenu", (e) => {
		if (!showMenu) return;
		e.preventDefault();
		openMenu();
	});
	el.addEventListener("click", (e) => {
		if (e.detail === 0) pet(); // keyboard
	});
	const onMotionChange = (e: MediaQueryListEvent) => {
		reduced = e.matches;
		syncLoops();
		scheduleIdle();
		render();
	};
	mq?.addEventListener("change", onMotionChange);
	window.addEventListener("pointermove", onMove, { passive: true });
	document.addEventListener("mouseout", onLeave);
	window.addEventListener("resize", onResize);

	/* ---------- start ---------- */

	measure();
	let saved: Point | null = null;
	if (storageKey) {
		try {
			saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
		} catch {}
	}
	const defaultX = side === "left" ? 28 : window.innerWidth - w - 28;
	place(clamp(saved ?? { x: defaultX, y: window.innerHeight - h - 24 }));
	home = pos;
	syncLoops();
	scheduleSleep();
	scheduleIdle();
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
		destroy,
	};
}
