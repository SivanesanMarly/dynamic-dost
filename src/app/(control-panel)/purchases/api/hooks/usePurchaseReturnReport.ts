import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { PurchaseReturnReportFilters } from '../types';

export const usePurchaseReturnReport = (filters?: PurchaseReturnReportFilters) => {
	return useQuery({
		queryKey: ['purchase-return-report', filters],
		queryFn: () => purchasesApi.getPurchaseReturnReport(filters)
	});
};
