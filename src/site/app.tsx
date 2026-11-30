import { Languages, Moon, Sun } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toast";
import { DEFAULT_CONFIG } from "@/engine/model";
import { mountPet, type PetHandle } from "@/engine/pet";
import { getConfig, setConfig, useConfig, useShared } from "./config";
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
		handle.current = mountPet(getConfig(), { lang: getLang() });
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
					{t("meet")} {config.name}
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
	return (
		<>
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
