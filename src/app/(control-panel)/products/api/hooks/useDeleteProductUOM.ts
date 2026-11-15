import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { productUOMsQueryKey } from './useProductUOMs';

export const useDeleteProductUOM = (productId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: productsApi.deleteProductUOM,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productUOMsQueryKey(productId) });
    }
  });
};
