import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function useAutoPOSummary() {
	return useQuery({
		queryKey: ['purchases', 'auto-po-summary'],
		queryFn: purchasesApi.getAutoPODashboardSummary,
		staleTime: 0,
	});
}
