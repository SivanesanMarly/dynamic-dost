import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function usePendingGRNSummary() {
	return useQuery<{ count: number; total_pending_qty: number }>({
		queryKey: ['pending-grn-summary'],
		queryFn: () => purchasesApi.getPendingGRNSummary(),
	});
}
