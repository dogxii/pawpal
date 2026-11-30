import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
	[
		"relative inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium",
		"transition-[transform,background-color,box-shadow,opacity] duration-150 ease-pk",
		"active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-40",
		"[&_svg]:size-4 [&_svg]:shrink-0",
	],
	{
		variants: {
			variant: {
				primary: "bg-accent text-on-accent hover:brightness-[1.06]",
				secondary: "bg-fill text-fg hover:bg-fill-hover",
				solid: "bg-fg text-bg hover:opacity-90",
				surface: "bg-surface text-fg shadow-card hover:bg-fill",
				ghost: "text-fg-2 hover:bg-fill hover:text-fg",
				danger: "bg-danger/10 text-danger hover:bg-danger/15",
			},
			size: {
				sm: "h-7 rounded-md px-2.5 text-[13px]",
				md: "h-9 rounded-lg px-3.5 text-sm",
				lg: "h-11 rounded-xl px-5 text-[15px]",
				icon: "size-9 rounded-lg",
				"icon-sm": "size-7 rounded-md [&_svg]:size-3.5",
			},
		},
		defaultVariants: { variant: "secondary", size: "md" },
	},
);

export interface ButtonProps
	extends React.ComponentProps<"button">,
		VariantProps<typeof buttonVariants> {
	asChild?: boolean;
	loading?: boolean;
}

function Button({
	className,
	variant,
	size,
	asChild,
	loading,
	disabled,
	children,
	...props
}: ButtonProps) {
	const Comp = asChild ? Slot.Root : "button";
	return (
		<Comp
			data-slot="button"
			className={cn(buttonVariants({ variant, size }), className)}
			disabled={disabled || loading}
			aria-busy={loading || undefined}
			{...props}
		>
			{loading ? (
				<>
					<span className="invisible contents">{children}</span>
					<span className="absolute inset-0 grid place-items-center">
						<Spinner />
					</span>
				</>
			) : (
				children
			)}
		</Comp>
	);
}

function Spinner({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 16 16" fill="none" className={cn("size-4 animate-pk-spin", className)}>
			<circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeOpacity=".2" strokeWidth="1.5" />
			<path
				d="M14.25 8A6.25 6.25 0 0 0 8 1.75"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinecap="round"
			/>
		</svg>
	);
}

export { Button, buttonVariants, Spinner };
