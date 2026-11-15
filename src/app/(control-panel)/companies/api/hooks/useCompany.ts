import { useQuery } from '@tanstack/react-query';
import { companiesApi } from '../services/companiesApi';
import { Company } from '../types';

export const companyQueryKey = (companyId: number | null) => ['companies', 'item', companyId];

export const useCompany = (companyId: string | number | null) => {
	const numId = companyId !== null && companyId !== '' ? Number(companyId) : null;
	return useQuery<Company>({
		queryFn: () => companiesApi.getCompany(numId!),
		queryKey: companyQueryKey(numId),
		enabled: !!numId && !isNaN(numId as number)
	});
};
