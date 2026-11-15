import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { ProductUOM } from '../types';

export const productUOMsQueryKey = (productId: number) => ['products', 'uom-conversions', productId];

export const useProductUOMs = (productId: number) => {
  return useQuery<ProductUOM[]>({
    queryKey: productUOMsQueryKey(productId),
    queryFn: () => productsApi.getProductUOMs(productId),
    enabled: !!productId && productId > 0
  });
};
