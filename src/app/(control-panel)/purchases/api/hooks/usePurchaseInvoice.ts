import { useQuery } from '@tanstack/react-query';
import { PurchaseInvoice } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export const PURCHASE_INVOICE_QUERY_KEY = ['purchase-invoice'];

export function usePurchaseInvoice(purchaseInvoiceId: number) {
	return useQuery<PurchaseInvoice>({
		queryKey: [...PURCHASE_INVOICE_QUERY_KEY, purchaseInvoiceId],
		queryFn: () => purchasesApi.getPurchaseInvoice(purchaseInvoiceId),
		enabled: !!purchaseInvoiceId
	});
}
