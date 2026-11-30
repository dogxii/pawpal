import { CircleAlert, CircleCheck } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type ToastKind = "default" | "success" | "error";
interface ToastItem {
	id: number;
	title: React.ReactNode;
	description?: React.ReactNode;
	kind: ToastKind;
	leaving?: boolean;
}

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => {
	for (const l of listeners) l();
};

function dismiss(id: number) {
	items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
	emit();
	window.setTimeout(() => {
		items = items.filter((t) => t.id !== id);
		emit();
	}, 200);
}

function push(
	kind: ToastKind,
	title: React.ReactNode,
	opts?: { description?: React.ReactNode; duration?: number },
) {
	const id = ++seq;
	items = [...items.slice(-4), { id, title, kind, description: opts?.description }];
	emit();
	window.setTimeout(() => dismiss(id), opts?.duration ?? 3200);
	return id;
}

/** toast("Saved") · toast.success(…) · toast.error(…) */
const toast = Object.assign(
	(title: React.ReactNode, opts?: { description?: React.ReactNode; duration?: number }) =>
		push("default", title, opts),
	{
		success: (t: React.ReactNode, o?: { description?: React.ReactNode; duration?: number }) =>
			push("success", t, o),
		error: (t: React.ReactNode, o?: { description?: React.ReactNode; duration?: number }) =>
			push("error", t, o),
		dismiss,
	},
);

/** Mount once. Toasts stack at the bottom; hovering fans them out. */
function Toaster({ className }: { className?: string }) {
	const list = React.useSyncExternalStore(
		(cb) => {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
		() => items,
		() => items,
	);
	const [expanded, setExpanded] = React.useState(false);
	const visible = list.slice(-3);

	return (
		<section
			aria-live="polite"
			aria-label="Notifications"
			onPointerEnter={() => setExpanded(true)}
			onPointerLeave={() => setExpanded(false)}
			className={cn(
				"-translate-x-1/2 fixed bottom-6 left-1/2 z-[100] w-[min(360px,calc(100vw-32px))]",
				className,
			)}
		>
			{visible.map((t, i) => {
				const depth = visible.length - 1 - i;
				const y = expanded ? -depth * 60 : -depth * 8;
				const scale = expanded ? 1 : 1 - depth * 0.05;
				return (
					<div
						key={t.id}
						role="status"
						className={cn(
							"absolute right-0 bottom-0 left-0 flex items-start gap-2.5 rounded-xl bg-raised px-3.5 py-3 shadow-float",
							"transition-[translate,scale,opacity] duration-400 ease-spring",
							t.leaving ? "animate-pk-out" : "animate-[pk-toast-in_420ms_var(--pk-spring)]",
						)}
						style={{ translate: `0 ${y}px`, scale, opacity: depth > 2 ? 0 : 1, zIndex: i }}
						onClick={() => dismiss(t.id)}
						onKeyDown={(e) => e.key === "Escape" && dismiss(t.id)}
					>
						{t.kind === "success" && <CircleCheck className="mt-px size-4 shrink-0 text-success" />}
						{t.kind === "error" && <CircleAlert className="mt-px size-4 shrink-0 text-danger" />}
						<div className="min-w-0 flex-1">
							<p className="font-medium text-[14px] text-fg">{t.title}</p>
							{t.description && <p className="mt-0.5 text-[13px] text-fg-2">{t.description}</p>}
						</div>
					</div>
				);
			})}
		</section>
	);
}

export { Toaster, toast };
