import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { PURCHASE_INVOICE_QUERY_KEY } from './usePurchaseInvoice';

export function useVerifyPurchaseInvoice() {
	const queryClient = useQueryClient();

	return useMutation({
		// mutation function
		mutationFn: ({ invoiceId, remarks }: { invoiceId: number; remarks: string }) =>
			purchasesApi.verifyPurchaseInvoice(invoiceId, remarks),

		onSuccess: (updatedInvoice) => {
			queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: [...PURCHASE_INVOICE_QUERY_KEY, updatedInvoice.id] });
			queryClient.invalidateQueries({ queryKey: ['approved-purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
			queryClient.invalidateQueries({ queryKey: ['purchases', 'invoice-dashboard-summary'] });
		}
	});
}
