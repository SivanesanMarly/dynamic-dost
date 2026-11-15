import { useQuery } from '@tanstack/react-query';
import { ProductImage } from '../types';
import { productImagesApi } from '../services/productImagesApi';

type Params = {
	productId?: number;
	search?: string;
};

export const useProductImages = (params?: Params) => {
	return useQuery<ProductImage[]>({
		queryKey: ['product-images', params],
		queryFn: () => productImagesApi.getImages(params)
	});
};