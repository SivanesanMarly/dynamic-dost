import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { ProductMinimumStock } from '../types';

export function useProductMinimumStocks(productId: number) {
	return useQuery({
		queryKey: ['product-minimum-stocks', productId],
		queryFn: () => productsApi.getProductMinimumStocks(productId),
		enabled: !!productId && productId > 0,
	});
}

export function useCreateProductMinimumStock() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: ProductMinimumStock) => productsApi.createProductMinimumStock(data),
		onSuccess: (_, vars) =>
			qc.invalidateQueries({ queryKey: ['product-minimum-stocks', vars.product] }),
	});
}

export function useUpdateProductMinimumStock() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<ProductMinimumStock> & { product?: number } }) =>
			productsApi.updateProductMinimumStock(id, data),
		onSuccess: (res) =>
			qc.invalidateQueries({ queryKey: ['product-minimum-stocks', res.product] }),
	});
}

export function useDeleteProductMinimumStock(productId: number) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => productsApi.deleteProductMinimumStock(id),
		onSuccess: () =>
			qc.invalidateQueries({ queryKey: ['product-minimum-stocks', productId] }),
	});
}
