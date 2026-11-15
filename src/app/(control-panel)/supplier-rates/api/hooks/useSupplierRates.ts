import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supplierRatesApi } from '../services/supplierRatesApi';
import { SupplierRateMaster } from '../types';

export const supplierRatesQueryKey = ['supplier-rates'];
export const supplierRateQueryKey = (rateId: number) => ['supplier-rates', rateId];

export const useSupplierRates = () =>
	useQuery<SupplierRateMaster[]>({
		queryKey: supplierRatesQueryKey,
		queryFn: supplierRatesApi.getRatesList
	});

export const useSupplierRate = (rateId: number) =>
	useQuery<SupplierRateMaster>({
		queryKey: supplierRateQueryKey(rateId),
		queryFn: () => supplierRatesApi.getRate(rateId),
		enabled: !!rateId
	});

export const useSupplierRatesPage = (
	pageIndex: number,
	pageSize: number,
	search?: string,
	supplierId?: number,
	productId?: number,
	isActive?: 'true' | 'false',
	effectiveFrom?: string,
	effectiveTo?: string
) =>
	useQuery<{ count: number; results: SupplierRateMaster[] }>({
		queryKey: ['supplier-rates', 'page', pageIndex, pageSize, search, supplierId, productId, isActive, effectiveFrom, effectiveTo],
		queryFn: () => supplierRatesApi.getRatesPage(pageIndex + 1, pageSize, search, supplierId, productId, isActive, effectiveFrom, effectiveTo)
	});

export const useCreateSupplierRate = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: supplierRatesApi.createRate,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierRatesQueryKey })
	});
};

export const useUpdateSupplierRate = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: supplierRatesApi.updateRate,
		onSuccess: (_, rate) => {
			queryClient.invalidateQueries({ queryKey: supplierRateQueryKey(rate.id!) });
			queryClient.invalidateQueries({ queryKey: supplierRatesQueryKey });
		}
	});
};

export const useDeleteSupplierRate = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: supplierRatesApi.deleteRate,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierRatesQueryKey })
	});
};

export const useSupplierRateHistory = (supplierId: number | undefined, productId: number | undefined) =>
	useQuery<SupplierRateMaster[]>({
		queryKey: ['supplier-rates', 'history', supplierId, productId],
		queryFn: () => supplierRatesApi.getRateHistory(supplierId!, productId!),
		enabled: !!supplierId && !!productId
	});

export const useToggleRateMasterActive = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ rateId, is_active }: { rateId: number; is_active: boolean }) =>
			supplierRatesApi.patchRate(rateId, { is_active }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierRatesQueryKey })
	});
};

export const useActiveSupplierRates = (
	supplierId: number | undefined,
	productId: number | undefined,
	excludeId?: number
) =>
	useQuery<SupplierRateMaster[]>({
		queryKey: ['supplier-rates', 'active', supplierId, productId, excludeId],
		queryFn: () => supplierRatesApi.getActiveRates(supplierId!, productId!, excludeId),
		enabled: !!supplierId && !!productId
	});
