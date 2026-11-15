import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PurchaseReturn, PurchaseReturnFilters } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export const PURCHASE_RETURNS_QUERY_KEY = ['purchase-returns'];

export function usePurchaseReturns(filters?: PurchaseReturnFilters) {
	return useQuery<{ results: PurchaseReturn[]; count: number }>({
		queryKey: [...PURCHASE_RETURNS_QUERY_KEY, filters],
		queryFn: () => purchasesApi.getPurchaseReturnsList(filters)
	});
}

export function usePurchaseReturn(id: number) {
	return useQuery<PurchaseReturn>({
		queryKey: [...PURCHASE_RETURNS_QUERY_KEY, id],
		queryFn: () => purchasesApi.getPurchaseReturn(id),
		enabled: !!id
	});
}

export function useCreatePurchaseReturn() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Omit<PurchaseReturn, 'id'>) => purchasesApi.createPurchaseReturn(data),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: PURCHASE_RETURNS_QUERY_KEY })
	});
}

export function useUpdatePurchaseReturn() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: PurchaseReturn) => purchasesApi.updatePurchaseReturn(data),
		onSuccess: (updated) => {
			queryClient.invalidateQueries({ queryKey: PURCHASE_RETURNS_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: [...PURCHASE_RETURNS_QUERY_KEY, updated.id] });
		}
	});
}

export function useConfirmPurchaseReturn() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => purchasesApi.confirmPurchaseReturn(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: PURCHASE_RETURNS_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: ['grns'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'dept-stock'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'item-stock'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'advanced-stock'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
		}
	});
}

export function useCancelPurchaseReturn() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => purchasesApi.cancelPurchaseReturn(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: PURCHASE_RETURNS_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: ['grns'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
		}
	});
}
