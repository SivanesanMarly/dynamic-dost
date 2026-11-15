import { useQuery } from '@tanstack/react-query';
import { Tax } from '../types';
import { accountingApi } from '../services/accountingApi';

export const useTaxes = (active = true) => {
	return useQuery<Tax[]>({
		queryKey: ['taxes', { active }],
		queryFn: () => accountingApi.getTaxes(active),
		staleTime: 5 * 60 * 1000 // 5 minutes
	});
};
