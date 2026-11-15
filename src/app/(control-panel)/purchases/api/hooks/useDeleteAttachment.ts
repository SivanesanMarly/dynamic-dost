import { useMutation } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
// import { productQueryKey } from './useProduct';
// import { productsQueryKey } from './useProducts';

export const useDeleteAttachment = () => {

	return useMutation({
		mutationFn: purchasesApi.deleteAttachment,
		onSuccess: (_) => {
			// queryClient.invalidateQueries({ queryKey: productsQueryKey });
			// queryClient.invalidateQueries({ queryKey: productQueryKey(productId) });
		}
	});
};
