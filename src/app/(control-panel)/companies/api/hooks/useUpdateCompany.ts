import { useMutation, useQueryClient } from '@tanstack/react-query';
import { companyQueryKey } from './useCompany';
import { Company, CompanyUpdateInput } from '../types';
import { companiesApi } from '../services/companiesApi';
import { companiesListQueryKey } from './useCompanies';

export const useUpdateCompany = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CompanyUpdateInput): Promise<Company> => companiesApi.updateCompany(data),
		onSuccess: (_, input) => {
			queryClient.invalidateQueries({ queryKey: companiesListQueryKey });
			queryClient.invalidateQueries({ queryKey: companyQueryKey(input.id) });
		}
	});
};
