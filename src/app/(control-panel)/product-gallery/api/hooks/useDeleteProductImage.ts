import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productImagesApi } from '../services/productImagesApi';

export const useDeleteProductImage = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: productImagesApi.deleteImage,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['product-images'] });
		}
	});
};
