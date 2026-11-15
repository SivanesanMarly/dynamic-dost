import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bomApi } from '../services/bomApi';
import { ItemAttributeValue } from '../types';

export const attributeValuesQueryKey = ['bom', 'attribute-values'];

export const useAttributeValues = (attributeId?: number) => {
	return useQuery<ItemAttributeValue[]>({
		queryKey: [...attributeValuesQueryKey, { attribute: attributeId }],
		queryFn: () => bomApi.getAttributeValuesList({ attribute: attributeId }),
		enabled: true
	});
};

export const useAttributeValuesByAttribute = (attributeId: number) => {
	return useQuery<ItemAttributeValue[]>({
		queryKey: [...attributeValuesQueryKey, 'by-attribute', attributeId],
		queryFn: () => bomApi.getAttributeValues(attributeId),
		enabled: !!attributeId
	});
};

export const useCreateAttributeValue = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.createAttributeValue,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: attributeValuesQueryKey });
		}
	});
};

export const useUpdateAttributeValue = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<ItemAttributeValue> }) =>
			bomApi.updateAttributeValue(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: attributeValuesQueryKey });
		}
	});
};

export const useDeleteAttributeValue = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: bomApi.deleteAttributeValue,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: attributeValuesQueryKey });
		}
	});
};
