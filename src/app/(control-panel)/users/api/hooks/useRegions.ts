// hooks/useRegions.ts
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { Region } from '../types';

export const useRegions = () =>
	useQuery<Region[]>({
		queryKey: ['regions'],
		queryFn: () => usersApi.getRegions()
	});
