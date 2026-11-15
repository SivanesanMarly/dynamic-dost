import { useQuery } from '@tanstack/react-query';
import { PurchaseInvoice, PurchaseInvoiceFilters, PurchaseInvoicesResponse } from '../types';
import { purchasesApi } from '../services/purchasesApi';
import { useDebounce } from './useDebounce';

export const PURCHASE_INVOICES_QUERY_KEY = ['purchase-invoices'];

export function usePurchaseInvoices(filters?: PurchaseInvoiceFilters) {
	// Debounce filters to avoid firing API on every keystroke
	const debouncedFilters = {
		from_date: useDebounce(filters?.from_date),
		to_date: useDebounce(filters?.to_date),
		supplier: useDebounce(filters?.supplier),
		purchase_order: useDebounce(filters?.purchase_order),
		grn: useDebounce(filters?.grn),
		status: useDebounce(filters?.status),
		payment_status: useDebounce(filters?.payment_status),
		payment_approval_status: useDebounce(filters?.payment_approval_status),
		item: useDebounce(filters?.item),
		page: filters?.page,
		page_size: filters?.page_size
	};

	return useQuery<PurchaseInvoicesResponse<PurchaseInvoice[]>>({
		queryKey: [...PURCHASE_INVOICES_QUERY_KEY, debouncedFilters],
		queryFn: () => purchasesApi.getPurchaseInvoicesList(debouncedFilters)
	});
}
