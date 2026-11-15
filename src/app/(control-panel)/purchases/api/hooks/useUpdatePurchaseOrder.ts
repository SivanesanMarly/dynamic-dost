import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PurchaseOrder } from '../types';
import { purchasesApi } from '../services/purchasesApi';

type UpdatePurchaseOrderPayload = {
	data: PurchaseOrder;
	files?: File[];
};

export function useUpdatePurchaseOrder() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: purchasesApi.updatePurchaseOrder,

		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
			queryClient.invalidateQueries({
				queryKey: ['purchase-orders', variables.id]
			});
		}
	});
}
