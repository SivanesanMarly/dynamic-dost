import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { ProductUOMPayload } from '../types';
import { productUOMsQueryKey } from './useProductUOMs';

export const useUpdateProductUOM = (productId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ProductUOMPayload> }) =>
      productsApi.updateProductUOM(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productUOMsQueryKey(productId) });
    }
  });
};
