import { useMutation, useQueryClient } from '@tanstack/react-query';
import { rolesApi } from '../services/rolesApi';
import { rolesQueryKey } from './useRoles';

export const useDeleteRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (roleId: string) => rolesApi.deleteRole(roleId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: rolesQueryKey });
        }
    });
};