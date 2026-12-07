import { Button, cn } from "@pawkit/ui";
import { Dices } from "lucide-react";
import * as React from "react";
import { ACCESSORIES, defaultBark, type PetConfig, PRESETS } from "@/engine/model";
import { type Pose, SPECIES } from "@/engine/sprites";
import { getConfig, patchConfig, useConfig } from "./config";
import { useLang, useT } from "./i18n";
import { Sprite } from "./sprite";

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

export function shuffle() {
	const c = getConfig();
	let next: PetConfig;
	do {
		const species = pick(SPECIES);
		next = {
			...c,
			species,
			palette: pick(Object.values(PRESETS[species])),
			accessory: Math.random() < 0.7 ? pick(ACCESSORIES.slice(1)) : "none",
			custom: null,
			pack: null,
		};
	} while (
		next.species === c.species &&
		next.palette === c.palette &&
		next.accessory === c.accessory
	);
	patchConfig(next);
}

type Mood = "sit" | "alert" | "sleep";

/** The big pet. Hover to wake it, click to pet it. */
export function Stage() {
	const t = useT();
	const lang = useLang();
	const config = useConfig();
	const [mood, setMood] = React.useState<Mood>("sit");
	const [wag, setWag] = React.useState(false);
	const [blink, setBlink] = React.useState(false);
	const [flip, setFlip] = React.useState(false);
	const [fx, setFx] = React.useState(0);
	const [bubble, setBubble] = React.useState<{ id: number; text: string } | null>(null);
	const [hearts, setHearts] = React.useState<{ id: number; left: string }[]>([]);
	const petRef = React.useRef<HTMLButtonElement>(null);
	const sleepTimer = React.useRef(0);
	const strokeRef = React.useRef({
		dir: 0,
		travel: 0,
		flips: [] as number[],
		lastHeart: 0,
		lastX: 0,
	});

	const nap = React.useCallback(() => {
		clearTimeout(sleepTimer.current);
		sleepTimer.current = window.setTimeout(() => setMood("sleep"), 12_000);
	}, []);
	React.useEffect(() => {
		nap();
		return () => clearTimeout(sleepTimer.current);
	}, [nap]);

	React.useEffect(() => {
		if (mood === "sleep") return;
		let id = 0;
		const loop = () => {
			id = window.setTimeout(
				() => {
					setBlink(true);
					id = window.setTimeout(() => {
						setBlink(false);
						loop();
					}, 140);
				},
				2200 + Math.random() * 3000,
			);
		};
		loop();
		return () => clearTimeout(id);
	}, [mood]);

	React.useEffect(() => {
		if (mood !== "alert") return setWag(false);
		const id = window.setInterval(() => setWag((v) => !v), 170);
		return () => clearInterval(id);
	}, [mood]);

	React.useEffect(() => {
		if (!bubble) return;
		const id = window.setTimeout(() => setBubble(null), 950);
		return () => clearTimeout(id);
	}, [bubble]);

	const pose: Pose =
		mood === "sleep" ? "sleep" : mood === "alert" ? (wag ? "standWag" : "stand") : "sit";

	const pet = () => {
		setMood("alert");
		nap();
		setFx(Date.now());
		setBubble({ id: Date.now(), text: config.bark || defaultBark(config, lang) });
	};

	const onStroke = (e: React.PointerEvent) => {
		if (e.pointerType !== "mouse" || e.buttons) return;
		const s = strokeRef.current;
		const now = performance.now();
		const dx = e.clientX - s.lastX;
		s.lastX = e.clientX;
		if (!dx) return;
		const dir = Math.sign(dx);
		if (dir === s.dir) {
			s.travel += Math.abs(dx);
			return;
		}
		if (s.travel > 8) s.flips.push(now);
		s.dir = dir;
		s.travel = Math.abs(dx);
		s.flips = s.flips.filter((t) => now - t < 1200);
		if (s.flips.length < 2 || now - s.lastHeart < 950) return;
		s.lastHeart = now;
		const id = now;
		const left = `${flip ? 16 : 68 + Math.random() * 14}%`;
		setHearts((prev) => [...prev.slice(-3), { id, left }]);
	};

	return (
		<div
			className="relative flex min-h-[380px] flex-col items-center justify-center rounded-[28px] bg-stage px-6 pt-14 pb-8 sm:min-h-[440px]"
			onPointerMove={(e) => {
				if (e.pointerType !== "mouse") return;
				const r = petRef.current?.getBoundingClientRect();
				if (r) {
					const cx = r.left + r.width / 2;
					if (Math.abs(e.clientX - cx) > 12) setFlip(e.clientX < cx);
				}
				if (mood !== "alert") setMood("alert");
				nap();
			}}
			onPointerLeave={() => {
				if (mood === "alert") setMood("sit");
			}}
		>
			<Button
				variant="ghost"
				size="sm"
				onClick={shuffle}
				className="absolute top-3 right-3 text-fg-2"
			>
				<Dices /> {t("random")}
			</Button>

			<div className="relative">
				<button
					ref={petRef}
					type="button"
					aria-label={t("stageHint")}
					onClick={pet}
					onPointerMove={onStroke}
					className="relative block cursor-pointer rounded-lg outline-offset-8"
				>
					<span
						className="pointer-events-none absolute right-[14%] bottom-[-6px] left-[14%] h-3 rounded-[50%] bg-black/8 dark:bg-black/40"
						aria-hidden
					/>
					<span
						key={fx}
						className="block origin-bottom"
						style={{ animation: fx ? "pawpal-hop 420ms var(--pk-spring)" : undefined }}
					>
						<span className="block" style={{ transform: flip ? "scaleX(-1)" : undefined }}>
							<Sprite
								config={config}
								pose={pose}
								blink={blink && mood !== "sleep"}
								scale={12}
								className="h-auto max-w-[62vw]"
							/>
						</span>
					</span>
				</button>
				{mood === "sleep" && (
					<span className="pointer-events-none absolute -top-4 right-2 animate-[pawpal-zz_2.4s_ease-in-out_infinite] font-mono font-semibold text-[18px] text-fg-3">
						z
					</span>
				)}
				{hearts.map((h) => (
					<svg
						key={h.id}
						width={15}
						height={12}
						viewBox="0 0 5 4"
						shapeRendering="crispEdges"
						aria-hidden
						style={{ left: h.left }}
						onAnimationEnd={() => setHearts((prev) => prev.filter((x) => x.id !== h.id))}
						className="pointer-events-none absolute bottom-[72%] animate-[pawpal-heart_1.1s_cubic-bezier(.2,.8,.2,1)_forwards] opacity-0 motion-reduce:hidden"
					>
						<path fill="#ff5d7a" d="M0 0h2v1H0zM3 0h2v1H3zM0 1h5v1H0zM1 2h3v1H1zM2 3h1v1H2z" />
					</svg>
				))}
				{bubble && (
					<span
						key={bubble.id}
						className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 animate-[pawpal-bark_900ms_cubic-bezier(.2,.8,.2,1)_forwards] whitespace-nowrap rounded-full bg-raised px-3 py-1 font-semibold text-[15px] text-fg opacity-0 shadow-float motion-reduce:-translate-x-1/2 motion-reduce:animate-none motion-reduce:opacity-100"
					>
						{bubble.text}
					</span>
				)}
			</div>

			<input
				aria-label={t("namePlaceholder")}
				value={config.name}
				maxLength={24}
				placeholder={t("namePlaceholder")}
				onChange={(e) => patchConfig({ name: e.target.value })}
				className={cn(
					"mt-10 w-56 rounded-lg bg-transparent py-1 text-center font-semibold text-[20px] text-fg tracking-tight outline-none transition-colors placeholder:font-normal placeholder:text-fg-3 hover:bg-fill/60 focus-visible:bg-fill",
				)}
			/>
		</div>
	);
}
