import { useMutation, useQueryClient } from '@tanstack/react-query';
import { rolesApi } from '../services/rolesApi';
import { Role } from '../types';
import { rolesQueryKey } from './useRoles';

export const useUpdateRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (role: Partial<Role> & { id: string }) => rolesApi.updateRole(role),
        onSuccess: () => {
            // Refresh roles after updating
            queryClient.invalidateQueries({ queryKey: rolesQueryKey });
        }
    });
};