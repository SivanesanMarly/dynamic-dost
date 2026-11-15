import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { User } from '../types';

export const userQueryKey = (userId: string) => ['users', 'user', userId];

export const useUser = (userId: string) => {
	return useQuery<User>({
		queryFn: () => usersApi.getUser(userId),
		queryKey: userQueryKey(userId),
		enabled: !!userId && userId !== 'new'
	});
};
