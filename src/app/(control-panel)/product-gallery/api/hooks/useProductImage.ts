import { useQuery } from '@tanstack/react-query';
import { productImagesApi } from '../services/productImagesApi';
import { ProductImage } from '../types';

export const useProductImage = (id?: number) => {
	return useQuery<ProductImage>({
		queryKey: ['product-image', id],
		queryFn: () => productImagesApi.getImage(id!),
		enabled: !!id // only runs when id is available
	});
};