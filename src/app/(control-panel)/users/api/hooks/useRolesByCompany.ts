import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { Role } from '../types';

export const useRolesByCompany = (companyId: number | undefined) =>
	useQuery<Role[]>({
		queryKey: ['roles', 'company', companyId],
		queryFn: () => usersApi.getRoles(companyId),
		enabled: !!companyId
	});
