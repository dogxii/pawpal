import { cn } from "@pawkit/ui";
import { Plus, Undo2, X } from "lucide-react";
import * as React from "react";
import { type CustomSprite, customFrom } from "@/engine/custom";
import { decodeConfig, PRESETS } from "@/engine/model";
import { addCustom, getConfig, openSaved, removeSaved, useShelf, useSlot } from "./config";
import { useT } from "./i18n";
import { Sprite } from "./sprite";

const tile =
	"group/tile relative grid aspect-square place-items-center rounded-[10px] bg-fill transition-[box-shadow,scale,background-color] duration-200 ease-spring hover:bg-fill-hover active:scale-90";
const ring = "shadow-[0_0_0_2px_var(--pk-accent)]";

const starter = (): CustomSprite => {
	const c = getConfig();
	return customFrom(c.species, c.custom ? Object.values(PRESETS[c.species])[0] : c.palette);
};

function Thumb({ code }: { code: string }) {
	const c = React.useMemo(() => decodeConfig(code), [code]);
	if (!c?.custom) return null;
	const rows = c.custom.poses.sit;
	const scale = 34 / Math.max(rows[0].length, rows.length, 16);
	return <Sprite config={c} pose="sit" scale={scale} />;
}

/** Every pet drawn here. Click to switch; the selected one can be deleted, with a moment to undo. */
export function Shelf() {
	const t = useT();
	const list = useShelf();
	const current = useSlot();
	const [undo, setUndo] = React.useState<{ at: number; restore: () => void } | null>(null);

	React.useEffect(() => {
		if (!undo) return;
		const id = window.setTimeout(() => setUndo(null), 5000);
		return () => clearTimeout(id);
	}, [undo]);

	const tiles: React.ReactNode[] = list.map((s) => {
		const on = s.id === current;
		const name = decodeConfig(s.code)?.name;
		return (
			<div key={s.id} className="relative">
				<button
					type="button"
					aria-pressed={on}
					aria-label={name || t("myPet")}
					title={name || undefined}
					onClick={() => !on && openSaved(s.id)}
					className={cn(tile, "w-full", on && ring)}
				>
					<Thumb code={s.code} />
				</button>
				{on && (
					<button
						type="button"
						aria-label={t("delete")}
						title={t("delete")}
						onClick={() => {
							const at = list.findIndex((x) => x.id === s.id);
							setUndo({ at, restore: removeSaved(s.id, starter) });
						}}
						className="absolute -top-1.5 -right-1.5 grid size-[18px] place-items-center rounded-full bg-raised text-fg-3 shadow-float transition-[opacity,scale] duration-150 hover:text-fg focus-visible:opacity-100 active:scale-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:[div:hover>&]:opacity-100"
					>
						<X className="size-3" strokeWidth={2.5} />
					</button>
				)}
			</div>
		);
	});

	if (undo) {
		tiles.splice(
			Math.min(undo.at, tiles.length),
			0,
			<button
				key="undo"
				type="button"
				aria-label={t("undoDelete")}
				title={t("undoDelete")}
				onClick={() => {
					undo.restore();
					setUndo(null);
				}}
				className={cn(tile, "text-fg-2 animate-[pawpal-pop_300ms_var(--pk-spring)]")}
			>
				<Undo2 className="size-4" />
			</button>,
		);
	}

	return (
		<div className="space-y-1.5 pt-1.5">
			<p className="px-1.5 text-[11px] text-fg-3">{t("myPets")}</p>
			<div className="grid grid-cols-5 gap-1.5">
				{tiles}
				<button
					type="button"
					aria-label={t("newPet")}
					title={t("newPet")}
					onClick={() => {
						setUndo(null);
						addCustom(starter());
					}}
					className={cn(tile, "text-fg-3 hover:text-fg")}
				>
					<Plus className="size-4" />
				</button>
			</div>
		</div>
	);
}
