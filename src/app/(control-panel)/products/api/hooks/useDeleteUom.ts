import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../services/productsApi';
import { uomsQueryKey } from './useUoms';

export const useDeleteUom = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uomId: number) => productsApi.deleteUom(uomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: uomsQueryKey });
    }
  });
};
