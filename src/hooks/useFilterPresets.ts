import { useCallback, useState } from 'react';

interface FilterPreset<T> {
	name: string;
	filters: T;
}

export function useFilterPresets<T>(storageKey: string) {
	const [presets, setPresets] = useState<FilterPreset<T>[]>(() => {
		try {
			return JSON.parse(localStorage.getItem(storageKey) ?? '[]');
		} catch {
			return [];
		}
	});

	const savePreset = useCallback(
		(name: string, filters: T) => {
			setPresets((prev) => {
				const next = [...prev.filter((p) => p.name !== name), { name, filters }];
				localStorage.setItem(storageKey, JSON.stringify(next));
				return next;
			});
		},
		[storageKey]
	);

	const deletePreset = useCallback(
		(name: string) => {
			setPresets((prev) => {
				const next = prev.filter((p) => p.name !== name);
				localStorage.setItem(storageKey, JSON.stringify(next));
				return next;
			});
		},
		[storageKey]
	);

	return { presets, savePreset, deletePreset };
}
