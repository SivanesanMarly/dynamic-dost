import { useEffect } from 'react';

export interface ShortcutMap {
	[key: string]: (e: KeyboardEvent) => void;
}

export function useKeyboardShortcuts(shortcuts: ShortcutMap, enabled = true) {
	useEffect(() => {
		if (!enabled) return;

		function handler(e: KeyboardEvent) {
			const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
			const isInput = tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable;

			const cb = shortcuts[e.key];
			if (!cb) return;

			// Allow '/' and '?' even in non-input contexts; block others when typing
			if (isInput && e.key !== 'Escape') return;

			cb(e);
		}

		document.addEventListener('keydown', handler);
		return () => document.removeEventListener('keydown', handler);
	}, [shortcuts, enabled]);
}
