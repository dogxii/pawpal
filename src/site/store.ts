import * as React from "react";

export interface Store<T> {
	get(): T;
	set(next: T): void;
	subscribe(cb: () => void): () => void;
}

/** Tiny external store. */
export function createStore<T>(initial: T): Store<T> {
	let value = initial;
	const listeners = new Set<() => void>();
	return {
		get: () => value,
		set(next) {
			value = next;
			for (const l of listeners) l();
		},
		subscribe(cb) {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
	};
}

export function useStore<T>(store: Store<T>): T {
	return React.useSyncExternalStore(store.subscribe, store.get, store.get);
}
