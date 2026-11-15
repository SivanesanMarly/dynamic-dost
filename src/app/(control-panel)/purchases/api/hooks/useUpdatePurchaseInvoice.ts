import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PurchaseInvoice } from '../types';
import { purchasesApi } from '../services/purchasesApi';
import { PURCHASE_INVOICES_QUERY_KEY } from './usePurchaseInvoices';

export function useUpdatePurchaseInvoice() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: PurchaseInvoice) => purchasesApi.updatePurchaseInvoice(data),

		onSuccess: (updatedInvoice) => {
			queryClient.invalidateQueries({ queryKey: PURCHASE_INVOICES_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: ['approved-purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
			queryClient.invalidateQueries({ queryKey: ['purchases', 'invoice-dashboard-summary'] });
			queryClient.setQueryData(['purchase-invoice', updatedInvoice.id], updatedInvoice);
		}
	});
}
