import { useMutation, useQueryClient } from '@tanstack/react-query';
import { rolesApi } from '../services/rolesApi';
import { Role } from '../types';
import { rolesQueryKey } from './useRoles';

export const useCreateRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (role: Omit<Role, 'id'>) => rolesApi.createRole(role),
        onSuccess: () => {
            // Invalidate roles list to refetch after creating
            queryClient.invalidateQueries({ queryKey: rolesQueryKey });
        }
    });
};