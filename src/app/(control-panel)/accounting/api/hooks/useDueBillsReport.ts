import { useQuery } from '@tanstack/react-query';
import { DueBill, DueBillsReportFilters } from '../types';
import { accountingApi } from '../services/accountingApi';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';

export const DUE_BILLS_REPORT_QUERY_KEY = ['due-bills-report'];

export function useDueBillsReport(filters?: DueBillsReportFilters) {
	// Debounce filters to prevent excessive API calls
	const debouncedFilters = {
		from_date: useDebounce(filters?.from_date),
		to_date: useDebounce(filters?.to_date),
		supplier: useDebounce(filters?.supplier),
		po_number: useDebounce(filters?.po_number),
		period: useDebounce(filters?.period) // weekly / monthly
	};

	return useQuery<DueBill[]>({
		queryKey: [...DUE_BILLS_REPORT_QUERY_KEY, debouncedFilters],
		queryFn: () => accountingApi.getDueBillsList(debouncedFilters)
	});
}
