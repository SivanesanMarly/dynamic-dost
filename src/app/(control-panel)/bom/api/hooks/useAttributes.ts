import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bomApi } from '../services/bomApi';
import { ItemAttribute } from '../types';

export const attributesQueryKey = ['bom', 'attributes'];

export const useAttributes = () => {
	return useQuery<ItemAttribute[]>({
		queryKey: attributesQueryKey,
		queryFn: bomApi.getAttributesList
	});
};

export const useAttributesPage = (pageIndex: number, pageSize: number, search?: string) => {
	return useQuery<{ count: number; results: ItemAttribute[] }>({
		queryKey: [...attributesQueryKey, 'page', pageIndex, pageSize, search],
		queryFn: () => bomApi.getAttributesPage(pageIndex + 1, pageSize, search)
	});
};

export const useAttribute = (id: number) => {
	return useQuery<ItemAttribute>({
		queryKey: [...attributesQueryKey, id],
		queryFn: () => bomApi.getAttribute(id),
		enabled: !!id
	});
};

export const useCreateAttribute = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.createAttribute,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: attributesQueryKey });
		}
	});
};

export const useUpdateAttribute = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<ItemAttribute> }) =>
			bomApi.updateAttribute(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: attributesQueryKey });
		}
	});
};

export const useDeleteAttribute = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.deleteAttribute,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: attributesQueryKey });
		}
	});
};
