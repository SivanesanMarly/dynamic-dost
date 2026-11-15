import { useQuery } from '@tanstack/react-query';
import { Permission } from '../types';
import { rolesApi } from '../services/rolesApi';

export const permissionsQueryKey = ['permissions'];

export const usePermissions = () => {
	return useQuery<Permission[]>({
		queryFn: rolesApi.getPermissions,
		queryKey: permissionsQueryKey
	});
};
