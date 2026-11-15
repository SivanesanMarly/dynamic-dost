// hooks/useRoles.ts
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { Role } from '../types';

export const useRoles = () =>
	useQuery<Role[]>({
		queryKey: ['roles'],
		queryFn: () => usersApi.getRoles()
	});
