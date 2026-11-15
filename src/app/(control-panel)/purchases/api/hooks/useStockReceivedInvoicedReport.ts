import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { StockReceivedInvoicedFilter } from '../types';

export const useStockReceivedInvoicedReport = (filters?: StockReceivedInvoicedFilter) => {
	return useQuery({
		queryKey: ['stock-received-invoiced-report', filters],
		queryFn: () => purchasesApi.getStockReceivedInvoicedReport(filters)
	});
};