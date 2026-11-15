// hooks/useRoles.ts
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { BusinessType } from '../types';

export const useBusinessTypes = () =>
	useQuery<BusinessType[]>({
		queryKey: ['businessTypes'],
		queryFn: () => usersApi.getBusinessTypes()
	});
