import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { ProductTypeChoice } from '../types';

export const productTypesQueryKey = ['products', 'product-types'];

export const useProductTypes = () => {
	return useQuery<ProductTypeChoice[]>({
		queryKey: productTypesQueryKey,
		queryFn: productsApi.getProductTypes
	});
};
