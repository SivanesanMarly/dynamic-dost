import { useState, useEffect, useRef } from 'react';

function useDebounce<T>(value: T, delay = 500): T {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const id = setTimeout(() => setDebounced(value), delay);
		return () => clearTimeout(id);
	}, [value, delay]);
	return debounced;
}

interface UseTableFiltersResult<T> {
	filters: T;
	debounced: T;
	setFilter: <K extends keyof T>(key: K, value: T[K]) => void;
	resetFilters: () => void;
	pageIndex: number;
	pageSize: number;
	setPageIndex: (v: number) => void;
	setPageSize: (v: number) => void;
	activeCount: number;
}

export function useTableFilters<T extends Record<string, unknown>>(
	initial: T,
	debounceMs = 500
): UseTableFiltersResult<T> {
	const [filters, setFilters] = useState<T>(initial);
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(10);
	const debounced = useDebounce(filters, debounceMs);
	const isFirst = useRef(true);

	useEffect(() => {
		if (isFirst.current) { isFirst.current = false; return; }
		setPageIndex(0);
	}, [JSON.stringify(debounced)]);

	const setFilter = <K extends keyof T>(key: K, value: T[K]) =>
		setFilters((prev) => ({ ...prev, [key]: value }));

	const resetFilters = () => setFilters(initial);

	const activeCount = Object.entries(debounced).filter(([, v]) =>
		v !== null && v !== undefined && v !== ''
	).length;

	return { filters, debounced, setFilter, resetFilters, pageIndex, pageSize, setPageIndex, setPageSize, activeCount };
}
