import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { productionApi } from '../services/productionApi';
import { ProductionEntryFilters, LinkSalesOrderPayload } from '../types';

const KEYS = {
	list: (filters?: ProductionEntryFilters) => ['production', 'entries', filters] as const,
	detail: (id: number) => ['production', 'entries', id] as const,
};

export function useProductionEntries(filters?: ProductionEntryFilters) {
	return useQuery({
		queryKey: KEYS.list(filters),
		queryFn: () => productionApi.getEntries(filters),
		staleTime: 30_000,
	});
}

export function useProductionEntry(id: number) {
	return useQuery({
		queryKey: KEYS.detail(id),
		queryFn: () => productionApi.getEntry(id),
		enabled: !!id && id > 0,
	});
}

export function useCreateProductionEntry() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: productionApi.createEntry,
		onSuccess: () => qc.invalidateQueries({ queryKey: ['production'] }),
	});
}

export function useUpdateProductionEntry() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: any }) => productionApi.updateEntry(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: ['production'] }),
	});
}

export function useDeleteProductionEntry() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: productionApi.deleteEntry,
		onSuccess: () => qc.invalidateQueries({ queryKey: ['production'] }),
	});
}

export function useDuplicateProductionEntry() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: productionApi.duplicateEntry,
		onSuccess: () => qc.invalidateQueries({ queryKey: ['production'] }),
	});
}

export function useLinkSalesOrder() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (payload: LinkSalesOrderPayload) => productionApi.linkSalesOrder(payload),
		onSuccess: () => qc.invalidateQueries({ queryKey: ['production'] }),
	});
}
