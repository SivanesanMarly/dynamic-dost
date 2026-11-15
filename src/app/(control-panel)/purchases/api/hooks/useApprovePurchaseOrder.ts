import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { PurchaseOrder } from '../types';

interface ApprovePOParams {
	purchaseOrderId: number;
	approvalRemarks?: string;
}

export function useApprovePurchaseOrder() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ purchaseOrderId, approvalRemarks }: ApprovePOParams): Promise<PurchaseOrder> =>
			purchasesApi.approvePurchaseOrder(purchaseOrderId, approvalRemarks),

		onMutate: async ({ purchaseOrderId }) => {
			await queryClient.cancelQueries({ queryKey: ['purchase-orders'] });
			const snapshot = queryClient.getQueriesData({ queryKey: ['purchase-orders'] });

			queryClient.setQueriesData({ queryKey: ['purchase-orders'] }, (old: any) => {
				if (!old?.results) return old;
				return {
					...old,
					results: old.results.map((po: PurchaseOrder) =>
						po.id === purchaseOrderId ? { ...po, status: 'approved' } : po
					)
				};
			});

			return { snapshot };
		},

		onError: (_err, _vars, context: any) => {
			if (context?.snapshot) {
				for (const [queryKey, data] of context.snapshot) {
					queryClient.setQueryData(queryKey, data);
				}
			}
		},

		onSettled: (_, __, { purchaseOrderId }) => {
			queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
			queryClient.invalidateQueries({ queryKey: ['purchase-order', purchaseOrderId] });
		}
	});
}
