import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { User } from '../types';

export const usersQueryKey = ['users'];

export const useUsers = () => {
	return useQuery<User[]>({
		queryFn: usersApi.getUsers,
		queryKey: usersQueryKey
	});
};

export const useUsersPage = (pageIndex: number, pageSize: number, search?: string) => {
	return useQuery<{ count: number; results: User[] }>({
		queryKey: ['users', 'page', pageIndex, pageSize, search],
		queryFn: () => usersApi.getUsersPage(pageIndex + 1, pageSize, search)
	});
};
