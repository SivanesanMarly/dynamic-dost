import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { uomsQueryKey } from './useUoms';
import { UnitOfMeasure } from '../types';

export const useCreateUom = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<UnitOfMeasure, 'id'>) =>
      productsApi.createUom(data.code, data.name, data.is_weight_based),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: uomsQueryKey });
    }
  });
};
