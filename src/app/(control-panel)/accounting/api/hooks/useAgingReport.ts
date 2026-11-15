import { useQuery } from '@tanstack/react-query';
import { accountingApi } from '../services/accountingApi';
import { AgingReportFilters, SupplierAging } from '../types';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';

export const AGING_REPORT_QUERY_KEY = ['aging-report'];

export function useAgingReport(filters?: AgingReportFilters) {
	const debouncedFilters = {
		from_date: useDebounce(filters?.from_date),
		to_date: useDebounce(filters?.to_date),
		supplier: useDebounce(filters?.supplier)
	};

	return useQuery<SupplierAging[]>({
		queryKey: [...AGING_REPORT_QUERY_KEY, debouncedFilters],
		queryFn: () => accountingApi.getAgingReport(debouncedFilters),
		// keepPreviousData: true
	});
}
