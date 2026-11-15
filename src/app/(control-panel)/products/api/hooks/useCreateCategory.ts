import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { categoriesQueryKey } from './useCategories';

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; parent?: number | null; prefix?: string }) => productsApi.createCategory(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesQueryKey })
  });
};
