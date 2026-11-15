import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { GRN, GRNFilters } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export const GRNS_QUERY_KEY = ['grns'];

// ------------------------
// List of GRNs
// ------------------------
export function useGRNs(filters?: GRNFilters) {
	return useQuery<{
		results: GRN[];
		count: number;
	}>({
		queryKey: [...GRNS_QUERY_KEY, filters], // important: cache per filter combination
		queryFn: () => purchasesApi.getGRNsList(filters ?? {})
		// keepPreviousData: true, // optional: keeps old data while fetching new
	});
}

// ------------------------
// Single GRN
// ------------------------
export function useGRN(grnId: number) {
	return useQuery<GRN>({
		queryKey: [...GRNS_QUERY_KEY, grnId],
		queryFn: () => purchasesApi.getGRN(grnId),
		enabled: !!grnId
	});
}

// ------------------------
// Create GRN
// ------------------------
export function useCreateGRN() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (grn: Omit<GRN, 'id'>) => purchasesApi.createGRN(grn),
		onSuccess: (newGRN) => {
			queryClient.invalidateQueries({ queryKey: GRNS_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: [...GRNS_QUERY_KEY, newGRN.id] });
			queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
		}
	});
}

// ------------------------
// Update GRN
// ------------------------
export function useUpdateGRN() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (grn: GRN) => purchasesApi.updateGRN(grn),
		onSuccess: (updatedGRN) => {
			queryClient.invalidateQueries({ queryKey: GRNS_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: [...GRNS_QUERY_KEY, updatedGRN.id] });
			queryClient.invalidateQueries({ queryKey: ['purchase-order', updatedGRN.purchase_order_id] });
		}
	});
}

export function useConfirmGRN() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (grn: GRN) => purchasesApi.confirmGRN(grn),
		onSuccess: (updatedGRN) => {
			queryClient.invalidateQueries({ queryKey: GRNS_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: [...GRNS_QUERY_KEY, updatedGRN.id] });
			queryClient.invalidateQueries({ queryKey: ['purchase-order'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'dept-stock'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'item-stock'] });
			queryClient.invalidateQueries({ queryKey: ['reports', 'advanced-stock'] });
			queryClient.invalidateQueries({ queryKey: ['inventory-dashboard-summary'] });
		}
	});
}

export function useApproveGRN() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (grnId: number) => purchasesApi.approveGRN(grnId),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: GRNS_QUERY_KEY });
		},
	});
}
