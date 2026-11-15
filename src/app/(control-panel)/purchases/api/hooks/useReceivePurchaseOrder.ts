import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { PurchaseOrder } from '../types';

export function useReceivePurchaseOrder() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (purchaseOrderId: number): Promise<PurchaseOrder> =>
			purchasesApi.receivePurchaseOrder(purchaseOrderId),

		onSuccess: (_, purchaseOrderId) => {
			queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
			queryClient.invalidateQueries({
				queryKey: ['purchase-orders', purchaseOrderId]
			});
		}
	});
}
