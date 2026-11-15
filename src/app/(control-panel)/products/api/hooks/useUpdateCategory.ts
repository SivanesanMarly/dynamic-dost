import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { categoriesQueryKey } from './useCategories';
import { Category } from '../types';

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (category: Category) => productsApi.updateCategory(category),
    onSuccess: (_, category) => {
      queryClient.invalidateQueries({ queryKey: categoriesQueryKey });
      queryClient.invalidateQueries({ queryKey: ['products', 'categories', 'detail', category.id] });
    }
  });
};
