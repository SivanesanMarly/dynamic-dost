import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bomApi } from '../services/bomApi';
import {
	BOM,
	BOMCreatePayload,
	BOMFilters,
	BOMUpdatePayload,
	CopyToItemPayload,
	CopyToVariantPayload,
	CopyWithSupplierPayload,
	PaginatedResponse
} from '../types';

export const bomsQueryKey = ['bom', 'boms'];

export const useBOMs = (filters?: BOMFilters) => {
	return useQuery<PaginatedResponse<BOM>>({
		queryKey: [...bomsQueryKey, filters],
		queryFn: () => bomApi.getBOMsList(filters)
	});
};

export const useBOM = (id: number) => {
	return useQuery<BOM>({
		queryKey: [...bomsQueryKey, id],
		queryFn: () => bomApi.getBOM(id),
		enabled: !!id
	});
};

export const useNextBOMCode = (enabled = true) => {
	return useQuery<{ bom_code: string }>({
		queryKey: [...bomsQueryKey, 'next-code'],
		queryFn: () => bomApi.getNextBOMCode(),
		enabled
	});
};

export const useCreateBOM = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: BOMCreatePayload) => bomApi.createBOM(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useUpdateBOM = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: BOMUpdatePayload }) => bomApi.updateBOM(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useDeleteBOM = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.deleteBOM,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useActivateBOM = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.activateBOM,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useDeactivateBOM = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.deactivateBOM,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useDuplicateBOM = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.duplicateBOM,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useCopyBOMToVariant = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: CopyToVariantPayload }) =>
			bomApi.copyBOMToVariant(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useCopyBOMToItem = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: CopyToItemPayload }) =>
			bomApi.copyBOMToItem(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};

export const useCopyBOMWithSupplier = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: CopyWithSupplierPayload }) =>
			bomApi.copyBOMWithSupplier(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: bomsQueryKey });
		}
	});
};
