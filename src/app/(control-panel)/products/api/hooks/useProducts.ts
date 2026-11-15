import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { Product } from '../types';

export const productsQueryKey = ['products', 'list'];

export const useProducts = () => {
	return useQuery<Product[]>({
		queryKey: productsQueryKey,
		queryFn: productsApi.getProductsList
	});
};

export const useProduct = (productId: number) => {
	return useQuery<Product>({
		queryKey: ['products', 'detail', productId],
		queryFn: () => productsApi.getProduct(productId),
		enabled: !!productId
	});
};

export const useProductsPage = (pageIndex: number, pageSize: number, search?: string) => {
	return useQuery<{ count: number; results: Product[] }>({
		queryKey: ['products', 'page', pageIndex, pageSize, search],
		queryFn: () => productsApi.getProductsPage(pageIndex + 1, pageSize, search)
	});
};

export const useNextProductCode = (enabled: boolean) => {
	return useQuery<string>({
		queryKey: ['products', 'next-code'],
		queryFn: productsApi.getNextProductCode,
		enabled,
		staleTime: 0,
		gcTime: 0
	});
};
