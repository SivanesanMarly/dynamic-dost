import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { UnitOfMeasure } from '../types';

export const uomsQueryKey = ['products', 'uoms'];

export const useUoms = () => {
  return useQuery<UnitOfMeasure[]>({
    queryKey: uomsQueryKey,
    queryFn: productsApi.getUomsList
  });
};

export const useUom = (uomId: number) => {
  return useQuery<UnitOfMeasure>({
    queryKey: ['products', 'uoms', 'detail', uomId],
    queryFn: () => productsApi.getUom(uomId),
    enabled: !!uomId
  });
};

export const useUomsPage = (pageIndex: number, pageSize: number, search?: string) => {
  return useQuery<{ count: number; results: UnitOfMeasure[] }>({
    queryKey: ['products', 'uoms', 'page', pageIndex, pageSize, search],
    queryFn: () => productsApi.getUomsPage(pageIndex + 1, pageSize, search)
  });
};
