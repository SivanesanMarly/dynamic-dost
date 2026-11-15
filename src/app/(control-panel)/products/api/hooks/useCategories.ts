import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { Category } from '../types';

export const categoriesQueryKey = ['products', 'categories'];

export const useCategories = () => {
  return useQuery<Category[]>({
    queryKey: categoriesQueryKey,
    queryFn: productsApi.getCategoriesList
  });
};

export const useCategory = (categoryId: number) => {
  return useQuery<Category>({
    queryKey: ['products', 'categories', 'detail', categoryId],
    queryFn: () => productsApi.getCategory(categoryId),
    enabled: !!categoryId
  });
};

export const useCategoriesPage = (pageIndex: number, pageSize: number, search?: string) => {
  return useQuery<{ count: number; results: Category[] }>({
    queryKey: ['products', 'categories', 'page', pageIndex, pageSize, search],
    queryFn: () => productsApi.getCategoriesPage(pageIndex + 1, pageSize, search)
  });
};
