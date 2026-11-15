import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PurchaseInvoice } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export function useCreatePurchaseInvoice() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: Omit<PurchaseInvoice, 'id'>) => purchasesApi.createPurchaseInvoice(data),

		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['approved-purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
			queryClient.invalidateQueries({ queryKey: ['purchases', 'invoice-dashboard-summary'] });
		}
	});
}
