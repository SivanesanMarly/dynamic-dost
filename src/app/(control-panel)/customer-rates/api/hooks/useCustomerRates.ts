import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerRatesApi } from '../services/customerRatesApi';
import { CustomerRateMaster } from '../types';

export const customerRatesQueryKey = ['customer-rates'];
export const customerRateQueryKey = (rateId: number) => ['customer-rates', rateId];

export const useCustomerRates = () =>
	useQuery<CustomerRateMaster[]>({
		queryKey: customerRatesQueryKey,
		queryFn: customerRatesApi.getRatesList
	});

export const useCustomerRate = (rateId: number) =>
	useQuery<CustomerRateMaster>({
		queryKey: customerRateQueryKey(rateId),
		queryFn: () => customerRatesApi.getRate(rateId),
		enabled: !!rateId
	});

export const useCustomerRatesPage = (
	pageIndex: number,
	pageSize: number,
	search?: string,
	customerId?: number,
	productId?: number,
	isActive?: 'true' | 'false',
	effectiveFrom?: string,
	effectiveTo?: string
) =>
	useQuery<{ count: number; results: CustomerRateMaster[] }>({
		queryKey: ['customer-rates', 'page', pageIndex, pageSize, search, customerId, productId, isActive, effectiveFrom, effectiveTo],
		queryFn: () => customerRatesApi.getRatesPage(pageIndex + 1, pageSize, search, customerId, productId, isActive, effectiveFrom, effectiveTo)
	});

export const useCreateCustomerRate = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customerRatesApi.createRate,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customerRatesQueryKey })
	});
};

export const useUpdateCustomerRate = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customerRatesApi.updateRate,
		onSuccess: (_, rate) => {
			queryClient.invalidateQueries({ queryKey: customerRateQueryKey(rate.id!) });
			queryClient.invalidateQueries({ queryKey: customerRatesQueryKey });
		}
	});
};

export const useDeleteCustomerRate = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customerRatesApi.deleteRate,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customerRatesQueryKey })
	});
};

export const useCustomerRateHistory = (customerId: number | undefined, productId: number | undefined) =>
	useQuery<CustomerRateMaster[]>({
		queryKey: ['customer-rates', 'history', customerId, productId],
		queryFn: () => customerRatesApi.getRateHistory(customerId!, productId!),
		enabled: !!customerId && !!productId
	});

export const useToggleCustomerRateActive = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ rateId, is_active }: { rateId: number; is_active: boolean }) =>
			customerRatesApi.patchRate(rateId, { is_active }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customerRatesQueryKey })
	});
};

export const useActiveCustomerRates = (
	customerId: number | undefined,
	productId: number | undefined,
	excludeId?: number
) =>
	useQuery<CustomerRateMaster[]>({
		queryKey: ['customer-rates', 'active', customerId, productId, excludeId],
		queryFn: () => customerRatesApi.getActiveRates(customerId!, productId!, excludeId),
		enabled: !!customerId && !!productId
	});
