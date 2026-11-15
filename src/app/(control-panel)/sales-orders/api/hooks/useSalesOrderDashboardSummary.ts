import { useQuery } from '@tanstack/react-query';
import api from '@/utils/api';

export interface SalesOrderDashboardSummary {
	pending: { count: number; total_value: string };
	approved: { count: number; total_value: string };
}

const fetchSummary = (): Promise<SalesOrderDashboardSummary> =>
	api.get('sales/sales-orders/dashboard-summary/').json();

export const useSalesOrderDashboardSummary = () =>
	useQuery<SalesOrderDashboardSummary>({
		queryKey: ['sales-orders', 'dashboard-summary'],
		queryFn: fetchSummary,
		staleTime: 5 * 60 * 1000,
	});
