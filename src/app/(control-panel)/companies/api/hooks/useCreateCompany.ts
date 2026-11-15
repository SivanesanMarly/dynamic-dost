import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Company, CompanyCreateInput } from '../types';
import { companiesApi } from '../services/companiesApi';
import { companiesListQueryKey } from './useCompanies';

export const useCreateCompany = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CompanyCreateInput): Promise<Company> => companiesApi.createCompany(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: companiesListQueryKey });
		}
	});
};
