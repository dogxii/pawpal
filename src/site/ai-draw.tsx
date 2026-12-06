import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
	DialogTrigger,
	Input,
	toast,
} from "@pawkit/ui";
import { Copy, WandSparkles } from "lucide-react";
import * as React from "react";
import { parseCustom } from "@/engine/custom";
import { addCustom } from "./config";
import { useT } from "./i18n";
import { aiPrompt } from "./prompt";
import { Sprite } from "./sprite";

const area =
	"block h-28 w-full resize-none rounded-lg bg-fill px-3 py-2.5 font-mono text-[12px] text-fg leading-relaxed outline-none placeholder:font-sans placeholder:text-[13px] placeholder:text-fg-3 transition-[background-color,box-shadow] duration-150 ease-pk hover:bg-fill-hover focus-visible:bg-surface focus-visible:shadow-[0_0_0_3px_var(--pk-accent-soft),0_0_0_1px_var(--pk-accent)]";

/** Describe it, copy the prompt into your own AI, paste the answer back. */
export function AiDraw() {
	const t = useT();
	const [open, setOpen] = React.useState(false);
	const [who, setWho] = React.useState("");
	const [answer, setAnswer] = React.useState("");
	const parsed = React.useMemo(() => (answer.trim() ? parseCustom(answer) : null), [answer]);
	const look = parsed && {
		species: "dog" as const,
		palette: {} as never,
		accessory: "none" as const,
		custom: parsed,
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="secondary" className="flex-1">
					<WandSparkles /> {t("aiDrawShort")}
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-[440px]">
				<DialogTitle>{t("aiDraw")}</DialogTitle>
				<DialogDescription>{t("aiHint")}</DialogDescription>

				<div className="mt-4 space-y-4">
					<div className="space-y-2">
						<p className="font-medium text-[13px] text-fg">1 · {t("aiWho")}</p>
						<div className="flex gap-2">
							<Input
								value={who}
								onChange={(e) => setWho(e.target.value)}
								placeholder={t("aiWhoPlaceholder")}
								maxLength={120}
							/>
							<Button
								variant="primary"
								className="shrink-0"
								onClick={async () => {
									try {
										await navigator.clipboard.writeText(aiPrompt(who));
										toast.success(t("promptCopied"), { description: t("promptCopiedHint") });
									} catch {
										toast.error(t("copyFailed"));
									}
								}}
							>
								<Copy /> {t("copyPrompt")}
							</Button>
						</div>
					</div>

					<div className="space-y-2">
						<p className="font-medium text-[13px] text-fg">2 · {t("aiPaste")}</p>
						<textarea
							value={answer}
							onChange={(e) => setAnswer(e.target.value)}
							placeholder={t("aiPastePlaceholder")}
							spellCheck={false}
							aria-invalid={Boolean(answer.trim() && !parsed)}
							className={area}
						/>
						<div className="grid min-h-[84px] place-items-center rounded-xl bg-stage px-4 py-3">
							{look ? (
								<div className="flex items-end gap-4 animate-[pawpal-pop_360ms_var(--pk-spring)]">
									{(["sit", "stand", "run", "sleep"] as const).map((pose) => (
										<Sprite key={pose} config={look} pose={pose} scale={3} />
									))}
								</div>
							) : (
								<p className="text-[12px] text-fg-3">
									{answer.trim() ? t("aiBad") : t("aiPreview")}
								</p>
							)}
						</div>
					</div>
				</div>

				<DialogFooter className="mt-5">
					<a
						href="/pet-format.md"
						target="_blank"
						rel="noreferrer"
						className="mr-auto self-center text-[12px] text-fg-3 underline decoration-fg-3/40 underline-offset-4 hover:text-fg-2"
					>
						{t("formatSpec")}
					</a>
					<Button
						variant="primary"
						disabled={!parsed}
						onClick={() => {
							if (!parsed) return;
							addCustom(parsed);
							setOpen(false);
							setAnswer("");
						}}
					>
						{t("useIt")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
