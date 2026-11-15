import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function useReapprovePurchaseInvoicePayment() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ invoiceId, remarks }: { invoiceId: number; remarks: string }) =>
			purchasesApi.reapprovePurchaseInvoicePayment(invoiceId, remarks),

		onSuccess: (updatedInvoice) => {
			queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['purchase-invoice', updatedInvoice.id] });
			queryClient.invalidateQueries({ queryKey: ['rejected-purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['purchases', 'invoice-dashboard-summary'] });
		},
	});
}
