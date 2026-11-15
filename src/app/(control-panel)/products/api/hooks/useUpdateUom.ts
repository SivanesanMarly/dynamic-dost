import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { uomsQueryKey } from './useUoms';
import { UnitOfMeasure } from '../types';

export const useUpdateUom = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uom: UnitOfMeasure) =>
      productsApi.updateUom(uom.id, uom.code, uom.name, uom.is_weight_based),
    onSuccess: (_, uom) => {
      queryClient.invalidateQueries({ queryKey: uomsQueryKey });
      queryClient.invalidateQueries({ queryKey: ['products', 'uoms', 'detail', uom.id] });
    }
  });
};
