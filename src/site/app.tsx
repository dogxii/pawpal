import { Button, Toaster, toast } from "@pawkit/ui";
import { Languages, Moon, Sun } from "lucide-react";
import * as React from "react";
import { DEFAULT_CONFIG } from "@/engine/model";
import { parsePackFile } from "@/engine/pack";
import { mountPet, type PetHandle } from "@/engine/pet";
import { applyPack, getConfig, setConfig, useConfig, useShared } from "./config";
import { getLang, setLang, useLang, useT } from "./i18n";
import { GithubMark } from "./logo";
import { Maker } from "./maker";
import { Sprite } from "./sprite";
import { Stage } from "./stage";
import { TakeHome } from "./take-home";
import { setDark, useDark } from "./theme";

/** The real embed, living in the corner — same code as embed.js. */
function CornerPet() {
	const config = useConfig();
	const lang = useLang();
	const handle = React.useRef<PetHandle | null>(null);
	React.useEffect(() => {
		handle.current = mountPet(getConfig(), { lang: getLang(), menu: false });
		return () => handle.current?.destroy();
	}, []);
	React.useEffect(() => {
		handle.current?.update(config, { lang });
	}, [config, lang]);
	return null;
}

function Header() {
	const t = useT();
	const lang = useLang();
	const dark = useDark();
	const config = useConfig();
	return (
		<header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-xl">
			<div className="mx-auto flex h-14 max-w-[1080px] items-center gap-1 px-5">
				<a href="/" className="mr-auto flex items-center gap-2 font-semibold text-[15px]">
					<Sprite config={{ ...config, accessory: "none" }} pose="sit" scale={1.5} />
					PawPal
				</a>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => setLang(lang === "zh" ? "en" : "zh")}
					className="text-fg-2"
				>
					<Languages /> {t("lang")}
				</Button>
				<Button variant="ghost" size="icon" aria-label="GitHub" asChild className="text-fg-2">
					<a href="https://github.com/dogxii/pawpal">
						<GithubMark className="size-4" />
					</a>
				</Button>
				<Button
					variant="ghost"
					size="icon"
					aria-label={t("theme")}
					onClick={() => setDark(!dark)}
					className="text-fg-2"
				>
					{dark ? <Sun /> : <Moon />}
				</Button>
			</div>
		</header>
	);
}

function Hero() {
	const t = useT();
	const shared = useShared();
	const config = useConfig();
	if (shared && config.name) {
		return (
			<section className="flex flex-col items-center pt-12 pb-10 text-center sm:pt-16">
				<h1 className="font-semibold text-[36px] leading-tight tracking-tight sm:text-[44px]">
					{config.name}
				</h1>
				<Button variant="secondary" className="mt-6" onClick={() => setConfig(DEFAULT_CONFIG)}>
					{t("makeYours")}
				</Button>
			</section>
		);
	}
	return (
		<section className="flex flex-col items-center pt-12 pb-10 text-center sm:pt-16">
			<h1 className="font-semibold text-[36px] leading-tight tracking-tight sm:text-[44px]">
				{t("title")}
			</h1>
			<p className="mt-4 max-w-[460px] text-balance text-[15px] text-fg-2 leading-relaxed sm:text-[16px]">
				{t("lede")}
			</p>
		</section>
	);
}

export function App() {
	const t = useT();
	const tRef = React.useRef(t);
	tRef.current = t;
	const [dropActive, setDropActive] = React.useState(false);
	// Dropping a `.pawpal.json` anywhere on the page loads it right away.
	React.useEffect(() => {
		let depth = 0;
		const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes("Files"));
		const onDragEnter = (e: DragEvent) => {
			if (!hasFiles(e) || document.querySelector('[role="dialog"]')) return;
			depth++;
			setDropActive(true);
		};
		const onDragOver = (e: DragEvent) => {
			if (hasFiles(e)) e.preventDefault();
		};
		const onDragLeave = () => {
			depth = Math.max(0, depth - 1);
			if (depth === 0) setDropActive(false);
		};
		const onDrop = async (e: DragEvent) => {
			depth = 0;
			setDropActive(false);
			const file = e.dataTransfer?.files?.[0];
			if (!file?.name.toLowerCase().endsWith(".json")) return;
			e.preventDefault();
			try {
				const parsed = parsePackFile(JSON.parse(await file.text()));
				if (!parsed) return toast.error(tRef.current("packBadJson"));
				applyPack(parsed.pack, {
					name: parsed.name,
					bark: parsed.bark,
					follow: parsed.follow,
				});
				toast.success(tRef.current("packImported"));
			} catch {
				toast.error(tRef.current("packBadJson"));
			}
		};
		window.addEventListener("dragenter", onDragEnter);
		window.addEventListener("dragover", onDragOver);
		window.addEventListener("dragleave", onDragLeave);
		window.addEventListener("drop", onDrop);
		return () => {
			window.removeEventListener("dragenter", onDragEnter);
			window.removeEventListener("dragover", onDragOver);
			window.removeEventListener("dragleave", onDragLeave);
			window.removeEventListener("drop", onDrop);
		};
	}, []);
	return (
		<>
			{dropActive && (
				<div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-bg/70 backdrop-blur-sm">
					<div className="rounded-2xl bg-surface px-6 py-4 font-medium text-[14px] text-fg shadow-float">
						{t("dropPackOverlay")}
					</div>
				</div>
			)}
			<Header />
			<main className="mx-auto max-w-[1080px] px-5 pb-20">
				<Hero />
				<div className="flex flex-col items-stretch gap-4 lg:flex-row">
					<div className="flex flex-1 flex-col [&>*]:flex-1">
						<Stage />
					</div>
					<Maker />
				</div>
				<div className="pt-20">
					<TakeHome />
				</div>
			</main>
			<footer className="pb-12 text-center text-[13px] text-fg-3">
				<a href="https://ui.dogxi.me" className="text-fg-2 hover:text-fg">
					{t("footer")}
				</a>{" "}
				·{" "}
				<a href="https://dogxi.me" className="text-fg-2 hover:text-fg">
					Dogxi
				</a>
			</footer>
			<Toaster />
			<CornerPet />
		</>
	);
}
