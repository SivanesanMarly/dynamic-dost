import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePreviewFile, ProductImage } from '../types';
import { productImagesApi } from '../services/productImagesApi';

type UploadProductImageInput = {
	product: number;
	files: ImagePreviewFile[];
	caption?: string;
};

export const useUploadProductImage = () => {
	const queryClient = useQueryClient();

	return useMutation<ProductImage, unknown, UploadProductImageInput>({
		mutationFn: productImagesApi.uploadImage,
		onSuccess: (_data, variables) => {
			// Invalidate the images query for this product
			queryClient.invalidateQueries({
				queryKey: ['product-images']
			});
		}
	});
};