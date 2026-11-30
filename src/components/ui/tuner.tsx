import { ChevronDown, RotateCcw } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tuner — a floating panel for tweaking a design live, like a design tool's inspector.
 * Number fields scrub: drag anywhere on the tile horizontally. Hold Shift for ×10.
 */
function Tuner({
	title = "Tuner",
	onReset,
	defaultOpen = true,
	className,
	children,
}: {
	title?: React.ReactNode;
	onReset?: () => void;
	defaultOpen?: boolean;
	className?: string;
	children: React.ReactNode;
}) {
	const [open, setOpen] = React.useState(defaultOpen);
	return (
		<div
			data-slot="tuner"
			className={cn("w-[264px] rounded-2xl bg-surface p-1.5 text-[12px] shadow-float", className)}
		>
			<div className="flex h-8 items-center gap-1 pr-0.5 pl-2.5">
				<span className="flex-1 font-medium text-fg-2">{title}</span>
				{onReset && (
					<button
						type="button"
						onClick={onReset}
						aria-label="Reset"
						className="grid size-6 place-items-center rounded-md text-fg-3 transition hover:bg-fill hover:text-fg active:rotate-[-90deg]"
					>
						<RotateCcw className="size-3.5" />
					</button>
				)}
				<button
					type="button"
					onClick={() => setOpen((o) => !o)}
					aria-expanded={open}
					aria-label="Toggle"
					className="grid size-6 place-items-center rounded-md text-fg-3 transition hover:bg-fill hover:text-fg"
				>
					<ChevronDown
						className={cn(
							"size-3.5 transition-transform duration-300 ease-spring",
							!open && "-rotate-90",
						)}
					/>
				</button>
			</div>
			<div
				className={cn(
					"grid transition-[grid-template-rows,opacity] duration-300 ease-pk",
					open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
				)}
			>
				<div className="overflow-hidden">
					<div className="space-y-3 p-1 pt-0.5">{children}</div>
				</div>
			</div>
		</div>
	);
}

function TunerSection({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
	return (
		<div className="space-y-1.5">
			{title && <p className="px-1.5 text-[11px] text-fg-3">{title}</p>}
			<div className="grid grid-cols-2 gap-1.5">{children}</div>
		</div>
	);
}

const tile = "flex h-[52px] flex-col justify-between rounded-[10px] bg-fill px-2.5 py-2";

function TunerNumber({
	label,
	value,
	onChange,
	min = -Infinity,
	max = Infinity,
	step = 1,
	unit,
	wide,
}: {
	label: React.ReactNode;
	value: number;
	onChange: (v: number) => void;
	min?: number;
	max?: number;
	step?: number;
	unit?: string;
	wide?: boolean;
}) {
	const drag = React.useRef<{ x: number; v: number } | null>(null);
	const clamp = (v: number) => Math.min(max, Math.max(min, +v.toFixed(4)));
	const pct = Number.isFinite(min) && Number.isFinite(max) ? (value - min) / (max - min) : null;

	return (
		<div
			className={cn(tile, "cursor-ew-resize touch-none select-none", wide && "col-span-2")}
			onPointerDown={(e) => {
				if ((e.target as HTMLElement).tagName === "INPUT") return;
				drag.current = { x: e.clientX, v: value };
				e.currentTarget.setPointerCapture(e.pointerId);
			}}
			onPointerMove={(e) => {
				if (!drag.current) return;
				const dx = e.clientX - drag.current.x;
				onChange(clamp(drag.current.v + Math.round(dx / 4) * step * (e.shiftKey ? 10 : 1)));
			}}
			onPointerUp={() => {
				drag.current = null;
			}}
		>
			<span className="text-fg-3">{label}</span>
			<span className="flex items-center gap-1">
				<input
					inputMode="decimal"
					value={value}
					onChange={(e) => {
						const n = Number(e.target.value);
						if (!Number.isNaN(n)) onChange(clamp(n));
					}}
					onKeyDown={(e) => {
						const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
						if (!d) return;
						e.preventDefault();
						onChange(clamp(value + d * step * (e.shiftKey ? 10 : 1)));
					}}
					className="w-0 flex-1 cursor-text bg-transparent font-medium text-[13px] text-fg tabular-nums outline-none"
				/>
				{unit && <span className="text-fg-3">{unit}</span>}
				{pct !== null && (
					<svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-fg-3">
						<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeOpacity=".35" />
						<line
							x1="8"
							y1="8"
							x2="8"
							y2="2.5"
							stroke="currentColor"
							strokeWidth="1.5"
							strokeLinecap="round"
							transform={`rotate(${-135 + pct * 270} 8 8)`}
						/>
					</svg>
				)}
			</span>
		</div>
	);
}

function TunerColor({
	label,
	value,
	onChange,
	wide,
}: {
	label: React.ReactNode;
	value: string;
	onChange: (v: string) => void;
	wide?: boolean;
}) {
	return (
		<label className={cn(tile, "cursor-pointer", wide && "col-span-2")}>
			<span className="text-fg-3">{label}</span>
			<span className="flex items-center gap-1.5">
				<span className="flex-1 font-medium font-mono text-[12px] text-fg uppercase">{value}</span>
				<span
					className="relative size-3.5 overflow-hidden rounded-[4px] shadow-[inset_0_0_0_0.5px_rgb(0_0_0/.2)]"
					style={{ background: value }}
				>
					<input
						type="color"
						value={value}
						onChange={(e) => onChange(e.target.value)}
						className="absolute inset-0 cursor-pointer opacity-0"
					/>
				</span>
			</span>
		</label>
	);
}

function TunerToggle({
	label,
	value,
	onChange,
	wide,
}: {
	label: React.ReactNode;
	value: boolean;
	onChange: (v: boolean) => void;
	wide?: boolean;
}) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={value}
			onClick={() => onChange(!value)}
			className={cn(tile, "text-left", wide && "col-span-2")}
		>
			<span className="text-fg-3">{label}</span>
			<span className="flex w-full items-center">
				<span className="flex-1 font-medium text-[13px] text-fg">{value ? "On" : "Off"}</span>
				<span
					className={cn(
						"grid size-3.5 place-items-center rounded-full transition-colors duration-200",
						value ? "bg-success" : "bg-fg-3/40",
					)}
				>
					<span
						className={cn(
							"size-1.5 rounded-full bg-white transition-transform duration-300 ease-spring",
							value ? "scale-100" : "scale-0",
						)}
					/>
				</span>
			</span>
		</button>
	);
}

export { Tuner, TunerColor, TunerNumber, TunerSection, TunerToggle };
