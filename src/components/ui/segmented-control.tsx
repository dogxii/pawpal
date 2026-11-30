import * as React from "react";
import { cn } from "@/lib/utils";

interface SegmentedControlProps<T extends string> {
	value: T;
	onValueChange: (value: T) => void;
	options: readonly (T | { value: T; label: React.ReactNode })[];
	size?: "sm" | "md";
	className?: string;
	"aria-label"?: string;
}

/** Day / Week / Month. One white pill glides to the selection. */
function SegmentedControl<T extends string>({
	value,
	onValueChange,
	options,
	size = "md",
	className,
	...props
}: SegmentedControlProps<T>) {
	const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
	const refs = React.useRef(new Map<T, HTMLButtonElement>());
	const [pill, setPill] = React.useState<{ x: number; w: number } | null>(null);
	const [ready, setReady] = React.useState(false);

	React.useLayoutEffect(() => {
		const el = refs.current.get(value);
		if (!el) return;
		const measure = () => setPill({ x: el.offsetLeft, w: el.offsetWidth });
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, [value]);

	React.useEffect(() => {
		const id = requestAnimationFrame(() => setReady(true));
		return () => cancelAnimationFrame(id);
	}, []);

	const onKeyDown = (e: React.KeyboardEvent) => {
		const i = items.findIndex((o) => o.value === value);
		const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
		if (!d) return;
		e.preventDefault();
		const next = items[(i + d + items.length) % items.length].value;
		onValueChange(next);
		refs.current.get(next)?.focus();
	};

	return (
		<div
			role="radiogroup"
			data-slot="segmented-control"
			onKeyDown={onKeyDown}
			className={cn(
				"relative inline-flex select-none items-center rounded-[10px] bg-fill p-[3px]",
				className,
			)}
			{...props}
		>
			{pill && (
				<span
					aria-hidden
					className={cn(
						"absolute top-[3px] bottom-[3px] left-0 rounded-[7px] bg-raised shadow-card",
						ready && "transition-[translate,width] duration-400 ease-spring",
					)}
					style={{ translate: `${pill.x}px 0`, width: pill.w }}
				/>
			)}
			{items.map((o) => {
				const active = o.value === value;
				return (
					<button
						key={o.value}
						ref={(el) => {
							if (el) refs.current.set(o.value, el);
							else refs.current.delete(o.value);
						}}
						type="button"
						role="radio"
						aria-checked={active}
						tabIndex={active ? 0 : -1}
						onClick={() => onValueChange(o.value)}
						className={cn(
							"relative z-10 rounded-[7px] font-medium transition-colors duration-200 ease-pk",
							size === "sm" ? "h-6 px-2.5 text-xs" : "h-7 px-3.5 text-[13px]",
							active ? "text-fg" : "text-fg-2 hover:text-fg",
						)}
					>
						{o.label}
					</button>
				);
			})}
		</div>
	);
}

export { SegmentedControl };
