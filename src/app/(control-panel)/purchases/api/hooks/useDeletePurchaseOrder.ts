import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function useDeletePurchaseOrder() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (purchaseOrderId: number) =>
			purchasesApi.deletePurchaseOrder(purchaseOrderId),

		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ['purchase-orders']
			});
		}
	});
}
