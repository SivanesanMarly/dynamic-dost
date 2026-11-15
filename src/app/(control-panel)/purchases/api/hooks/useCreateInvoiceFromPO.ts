import { useMutation, useQueryClient } from '@tanstack/react-query';
// import { PurchaseInvoice } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export function useCreateInvoiceFromPO() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: { purchase_order_id: number; invoice_number: string; invoice_date: string }) =>
			purchasesApi.createInvoiceFromPO(data),

		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ['purchase-invoices']
			});
			queryClient.invalidateQueries({
				queryKey: ['purchase-orders']
			});
		}
	});
}
