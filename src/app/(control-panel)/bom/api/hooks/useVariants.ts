import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bomApi } from '../services/bomApi';
import { ItemVariant, PaginatedResponse, VariantCreatePayload, VariantFilters } from '../types';

export const variantsQueryKey = ['bom', 'variants'];

export const useVariants = (filters?: VariantFilters, options?: { enabled?: boolean }) => {
	return useQuery<PaginatedResponse<ItemVariant>>({
		queryKey: [...variantsQueryKey, filters],
		queryFn: () => bomApi.getVariantsList(filters),
		enabled: options?.enabled ?? true
	});
};

export const useVariant = (id: number) => {
	return useQuery<ItemVariant>({
		queryKey: [...variantsQueryKey, id],
		queryFn: () => bomApi.getVariant(id),
		enabled: !!id
	});
};

export const useCreateVariant = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: VariantCreatePayload) => bomApi.createVariant(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: variantsQueryKey });
		}
	});
};

export const useUpdateVariant = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: VariantCreatePayload }) =>
			bomApi.updateVariant(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: variantsQueryKey });
		}
	});
};

export const useDeleteVariant = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.deleteVariant,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: variantsQueryKey });
		}
	});
};
