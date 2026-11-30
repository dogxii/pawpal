import type * as React from "react";
import { cn } from "@/lib/utils";

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
	return (
		<kbd
			data-slot="kbd"
			className={cn(
				"inline-flex h-5 min-w-5 select-none items-center justify-center gap-0.5 rounded-[5px] px-1",
				"bg-fill font-sans font-medium text-[11px] text-fg-2 shadow-[inset_0_-1px_0_var(--pk-hairline)]",
				className,
			)}
			{...props}
		/>
	);
}

export { Kbd };
