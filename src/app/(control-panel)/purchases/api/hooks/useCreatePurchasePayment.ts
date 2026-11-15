import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { PurchasePayment } from '../types';

export function useCreatePurchasePayment() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: Omit<PurchasePayment, 'id'>) => purchasesApi.createPurchasePayment(data),

		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['purchase-payments'] });
			queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['approved-purchase-invoices'] });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
			queryClient.invalidateQueries({ queryKey: ['available-debit-notes'] });
		}
	});
}
