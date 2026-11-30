import { Tabs as TabsPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;
const TabsContent = (props: React.ComponentProps<typeof TabsPrimitive.Content>) => (
	<TabsPrimitive.Content
		{...props}
		className={cn("outline-none data-[state=active]:animate-pk-in", props.className)}
	/>
);

/** The indicator glides to the active tab. `pill` like a segmented control, `line` like an underline. */
function TabsList({
	variant = "line",
	className,
	children,
	...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { variant?: "line" | "pill" }) {
	const ref = React.useRef<HTMLDivElement>(null);
	const [box, setBox] = React.useState<{ x: number; w: number } | null>(null);
	const [ready, setReady] = React.useState(false);

	React.useLayoutEffect(() => {
		const list = ref.current;
		if (!list) return;
		const measure = () => {
			const el = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
			if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
		};
		measure();
		const mo = new MutationObserver(measure);
		mo.observe(list, { attributes: true, subtree: true, attributeFilter: ["data-state"] });
		const ro = new ResizeObserver(measure);
		ro.observe(list);
		const id = requestAnimationFrame(() => setReady(true));
		return () => {
			mo.disconnect();
			ro.disconnect();
			cancelAnimationFrame(id);
		};
	}, []);

	return (
		<TabsPrimitive.List
			ref={ref}
			data-variant={variant}
			className={cn(
				"group/tabs relative inline-flex items-center",
				variant === "pill"
					? "rounded-[10px] bg-fill p-[3px]"
					: "gap-5 shadow-[inset_0_-1px_0_var(--pk-hairline)]",
				className,
			)}
			{...props}
		>
			{box && (
				<span
					aria-hidden
					className={cn(
						"absolute left-0",
						variant === "pill"
							? "top-[3px] bottom-[3px] rounded-[7px] bg-raised shadow-card"
							: "bottom-0 h-[2px] rounded-full bg-fg",
						ready && "transition-[translate,width] duration-400 ease-spring",
					)}
					style={{ translate: `${box.x}px 0`, width: box.w }}
				/>
			)}
			{children}
		</TabsPrimitive.List>
	);
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
	return (
		<TabsPrimitive.Trigger
			className={cn(
				"relative z-10 inline-flex items-center gap-1.5 font-medium text-fg-2 text-sm outline-none transition-colors duration-200",
				"hover:text-fg data-[state=active]:text-fg [&_svg]:size-4",
				"group-data-[variant=line]/tabs:h-9 group-data-[variant=pill]/tabs:h-7 group-data-[variant=pill]/tabs:rounded-[7px] group-data-[variant=pill]/tabs:px-3.5 group-data-[variant=pill]/tabs:text-[13px]",
				"focus-visible:outline-2 focus-visible:outline-accent",
				className,
			)}
			{...props}
		/>
	);
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
