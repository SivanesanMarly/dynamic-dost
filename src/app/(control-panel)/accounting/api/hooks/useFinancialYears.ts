import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountingApi } from '../services/accountingApi';
import { CreateFinancialYearData, FinancialYear } from '../types';

export const FINANCIAL_YEARS_QUERY_KEY = ['financial-years'];

export function useFinancialYears() {
	return useQuery<FinancialYear[]>({
		queryKey: FINANCIAL_YEARS_QUERY_KEY,
		queryFn: accountingApi.getFinancialYears,
		staleTime: 5 * 60 * 1000,
	});
}

export function useCreateFinancialYear() {
	const qc = useQueryClient();
	return useMutation<FinancialYear, Error, CreateFinancialYearData>({
		mutationFn: accountingApi.createFinancialYear,
		onSuccess: () => qc.invalidateQueries({ queryKey: FINANCIAL_YEARS_QUERY_KEY }),
	});
}

export function useUpdateFinancialYear() {
	const qc = useQueryClient();
	return useMutation<FinancialYear, Error, { id: number; data: Partial<CreateFinancialYearData> }>({
		mutationFn: ({ id, data }) => accountingApi.updateFinancialYear(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: FINANCIAL_YEARS_QUERY_KEY }),
	});
}

export function useDeleteFinancialYear() {
	const qc = useQueryClient();
	return useMutation<void, Error, number>({
		mutationFn: accountingApi.deleteFinancialYear,
		onSuccess: () => qc.invalidateQueries({ queryKey: FINANCIAL_YEARS_QUERY_KEY }),
	});
}

export function useActivateFinancialYear() {
	const qc = useQueryClient();
	return useMutation<FinancialYear, Error, number>({
		mutationFn: accountingApi.activateFinancialYear,
		onSuccess: () => qc.invalidateQueries({ queryKey: FINANCIAL_YEARS_QUERY_KEY }),
	});
}

export function useCloseFinancialYear() {
	const qc = useQueryClient();
	return useMutation<FinancialYear, Error, number>({
		mutationFn: accountingApi.closeFinancialYear,
		onSuccess: () => qc.invalidateQueries({ queryKey: FINANCIAL_YEARS_QUERY_KEY }),
	});
}
