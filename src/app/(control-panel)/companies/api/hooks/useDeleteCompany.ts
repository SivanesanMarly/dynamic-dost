import { useMutation, useQueryClient } from '@tanstack/react-query';
import { companyQueryKey } from './useCompany';
import { companiesApi } from '../services/companiesApi';
import { companiesListQueryKey } from './useCompanies';

export const useDeleteCompany = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: companiesApi.deleteCompany,
		onSuccess: (_, companyId) => {
			// Refresh the companies list
			queryClient.invalidateQueries({ queryKey: companiesListQueryKey });
			// Refresh the deleted company cache
			queryClient.invalidateQueries({ queryKey: companyQueryKey(Number(companyId)) });
		}
	});
};
