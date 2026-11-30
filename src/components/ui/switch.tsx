import { Switch as SwitchPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** iOS-style switch. The thumb stretches while pressed, then springs into place. */
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			className={cn(
				"group relative inline-flex h-[26px] w-[44px] shrink-0 cursor-pointer items-center rounded-full p-[2px]",
				"bg-fg/12 transition-colors duration-200 ease-pk data-[state=checked]:bg-success",
				"disabled:cursor-not-allowed disabled:opacity-40",
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				className={cn(
					"pointer-events-none block h-[22px] w-[22px] rounded-full bg-white shadow-thumb",
					"transition-[width,translate] duration-300 ease-spring",
					"group-active:w-[27px] data-[state=checked]:translate-x-[18px] group-active:data-[state=checked]:translate-x-[13px]",
				)}
			/>
		</SwitchPrimitive.Root>
	);
}

export { Switch };
