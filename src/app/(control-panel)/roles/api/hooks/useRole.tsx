import { useQuery } from '@tanstack/react-query';
import { Role } from '../types';
import { rolesApi } from '../services/rolesApi';

export const roleQueryKey = (roleId: string) => ['roles', 'role', roleId];

export const useRole = (roleId: string) => {
    return useQuery<Role>({
        queryFn: () => rolesApi.getRole(roleId),
        queryKey: roleQueryKey(roleId),
        enabled: !!roleId && roleId !== 'new'
    });
};
