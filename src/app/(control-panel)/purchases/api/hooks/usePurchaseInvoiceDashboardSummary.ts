import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function usePurchaseInvoiceDashboardSummary() {
	return useQuery({
		queryKey: ['purchases', 'invoice-dashboard-summary'],
		queryFn: purchasesApi.getPurchaseInvoiceDashboardSummary,
	});
}
