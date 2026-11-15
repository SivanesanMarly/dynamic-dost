import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function usePurchaseOrder(purchaseOrderId: number) {
	return useQuery({
		queryKey: ['purchase-order', purchaseOrderId],
		queryFn: () => purchasesApi.getPurchaseOrder(purchaseOrderId),
		enabled: !!purchaseOrderId
	});
}
