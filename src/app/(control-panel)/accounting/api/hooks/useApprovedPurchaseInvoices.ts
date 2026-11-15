import { useQuery } from '@tanstack/react-query';
import { accountingApi } from '../services/accountingApi';
import { PurchaseInvoice, PurchaseInvoiceFilters, PurchaseInvoicesResponse } from '@/app/(control-panel)/purchases/api/types';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';

export const APPROVED_PURCHASE_INVOICES_QUERY_KEY = ['approved-purchase-invoices'];

export const useApprovedPurchaseInvoices = (filters?: PurchaseInvoiceFilters) => {
    // Debounce filters to avoid firing API on every keystroke
        const debouncedFilters = {
            from_date: useDebounce(filters?.from_date),
            to_date: useDebounce(filters?.to_date),
            supplier: useDebounce(filters?.supplier),
            purchase_order: useDebounce(filters?.purchase_order),
            invoice_number: useDebounce(filters?.invoice_number),
            grn: useDebounce(filters?.grn),
            status: useDebounce(filters?.status),
            payment_approval_status: useDebounce(filters?.payment_approval_status),
            unpaid_or_partial: useDebounce(filters?.unpaid_or_partial),
            item: useDebounce(filters?.item),
            page: filters?.page,
            page_size: filters?.page_size
        };
	return useQuery<PurchaseInvoicesResponse<PurchaseInvoice[]>>({
		queryKey: [...APPROVED_PURCHASE_INVOICES_QUERY_KEY, debouncedFilters],
		queryFn: () => accountingApi.getApprovedPurchaseInvoices(debouncedFilters),
		staleTime: 5 * 60 * 1000 // 5 minutes
	});
};
