import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { DebitNoteReportFilters } from '../types';

export const useDebitNoteReport = (filters?: DebitNoteReportFilters) => {
	return useQuery({
		queryKey: ['debit-note-report', filters],
		queryFn: () => purchasesApi.getDebitNoteReport(filters)
	});
};
