import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PurchaseOrder } from '../types';
import { purchasesApi } from '../services/purchasesApi';

type CreatePurchaseOrderPayload = {
	data: Omit<PurchaseOrder, 'id'>;
};

export function useCreatePurchaseOrder() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: purchasesApi.createPurchaseOrder,

		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ['purchase-orders']
			});
		}
	});
}
