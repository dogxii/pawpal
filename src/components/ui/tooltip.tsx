import { Tooltip as TooltipPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tooltips that wait once, then show at once.
 * The first hover waits `delayDuration`; moving to a neighbour within
 * `skipDelayDuration` shows it instantly — like a native toolbar.
 */
function TooltipProvider({
	delayDuration = 500,
	skipDelayDuration = 400,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
	return (
		<TooltipPrimitive.Provider
			delayDuration={delayDuration}
			skipDelayDuration={skipDelayDuration}
			{...props}
		/>
	);
}

interface TooltipProps {
	content: React.ReactNode;
	children: React.ReactElement;
	side?: "top" | "right" | "bottom" | "left";
	/** Optional shortcut hint, e.g. "⌘B". */
	shortcut?: React.ReactNode;
}

function Tooltip({ content, children, side = "top", shortcut }: TooltipProps) {
	return (
		<TooltipPrimitive.Root>
			<TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
			<TooltipPrimitive.Portal>
				<TooltipPrimitive.Content
					data-slot="tooltip"
					side={side}
					sideOffset={6}
					className={cn(
						"z-50 flex items-center gap-1.5 rounded-md bg-fg px-2 py-1 font-medium text-[12px] text-bg",
						"origin-(--radix-tooltip-content-transform-origin) shadow-float",
						"data-[state=delayed-open]:animate-pk-in data-[state=closed]:animate-pk-out",
					)}
				>
					{content}
					{shortcut && <span className="opacity-55">{shortcut}</span>}
				</TooltipPrimitive.Content>
			</TooltipPrimitive.Portal>
		</TooltipPrimitive.Root>
	);
}

export { Tooltip, TooltipProvider };
