import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function useApprovePurchaseInvoicePayment() {
	const queryClient = useQueryClient();

	return useMutation({
		// mutation function
		mutationFn: ({ invoiceId, remarks }: { invoiceId: number; remarks: string }) =>
			purchasesApi.approvePurchaseInvoicePayment(invoiceId, remarks),

		onSuccess: (updatedInvoice) => {
			queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['purchase-invoice', updatedInvoice.id] });
			queryClient.invalidateQueries({ queryKey: ['approved-purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
			queryClient.invalidateQueries({ queryKey: ['purchases', 'invoice-dashboard-summary'] });
		}
	});
}
