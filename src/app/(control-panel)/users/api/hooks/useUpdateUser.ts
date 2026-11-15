import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../services/usersApi';
import { usersQueryKey } from './useUsers';
import { userQueryKey } from './useUser';

export const useUpdateUser = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: usersApi.updateUser,
		onSuccess: (_, user) => {
			queryClient.invalidateQueries({ queryKey: usersQueryKey });
			queryClient.invalidateQueries({ queryKey: userQueryKey(String(user.id)) });
		}
	});
};
