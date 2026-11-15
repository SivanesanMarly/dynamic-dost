import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { productUOMsQueryKey } from './useProductUOMs';

export const useCreateProductUOM = (productId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: productsApi.createProductUOM,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productUOMsQueryKey(productId) });
    }
  });
};
