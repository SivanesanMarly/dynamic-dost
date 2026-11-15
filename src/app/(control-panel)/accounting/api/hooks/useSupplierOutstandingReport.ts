import { useQuery } from '@tanstack/react-query';
import { accountingApi } from '../services/accountingApi';

export const useSupplierOutstandingReport = () => {
	return useQuery({
		queryKey: ['supplier-outstanding-report'],
		queryFn: accountingApi.getSupplierOutstandingReport
	});
};