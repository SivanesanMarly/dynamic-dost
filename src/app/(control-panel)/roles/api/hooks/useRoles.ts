import { useQuery } from '@tanstack/react-query';
import { rolesApi } from '../services/rolesApi';
import { Role } from '../types';

export const rolesQueryKey = ['roles'];

export const useRoles = () => {
    return useQuery<Role[]>({
        queryFn: rolesApi.getRoles,
        queryKey: rolesQueryKey
    });
};

export const useRolesPage = (pageIndex: number, pageSize: number, search?: string) => {
    return useQuery<{ count: number; results: Role[] }>({
        queryKey: ['roles', 'page', pageIndex, pageSize, search],
        queryFn: () => rolesApi.getRolesPage(pageIndex + 1, pageSize, search)
    });
};