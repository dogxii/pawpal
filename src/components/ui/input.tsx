import { Search } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

const field =
	"h-9 w-full min-w-0 rounded-lg bg-fill px-3 text-sm text-fg outline-none placeholder:text-fg-3 " +
	"transition-[background-color,box-shadow] duration-150 ease-pk hover:bg-fill-hover " +
	"focus-visible:bg-surface focus-visible:shadow-[0_0_0_3px_var(--pk-accent-soft),0_0_0_1px_var(--pk-accent)] focus-visible:outline-none " +
	"disabled:opacity-40 aria-invalid:shadow-[0_0_0_1px_var(--pk-danger)]";

function Input({ className, ...props }: React.ComponentProps<"input">) {
	return <input data-slot="input" className={cn(field, className)} {...props} />;
}

interface SearchFieldProps extends React.ComponentProps<"input"> {
	/** Rendered on the right, e.g. <Kbd>⌘K</Kbd>. Hidden while typing. */
	trailing?: React.ReactNode;
}

function SearchField({ className, trailing, ...props }: SearchFieldProps) {
	return (
		<label className={cn("group relative flex items-center", className)}>
			<input
				type="search"
				data-slot="search-field"
				className={cn(
					field,
					"peer pl-8 [&::-webkit-search-cancel-button]:hidden",
					trailing && "pr-12",
				)}
				{...props}
			/>
			<Search className="pointer-events-none absolute left-2.5 size-4 text-fg-3 transition-colors peer-focus-visible:text-fg-2" />
			{trailing && (
				<span className="pointer-events-none absolute inset-y-0 right-2 flex items-center transition-opacity duration-150 peer-[:not(:placeholder-shown)]:opacity-0">
					{trailing}
				</span>
			)}
		</label>
	);
}

export { Input, SearchField };
