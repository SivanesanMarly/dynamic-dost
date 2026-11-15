import { api } from '@/utils/api';
import { BusinessType, Region, Role, User } from '../types';

export const usersApi = {
	// Users
	getRoles: async (companyId?: number): Promise<Role[]> => {
		const params = new URLSearchParams({ page_size: '10000' });
		if (companyId) params.append('company_id', String(companyId));
		const res = await api.get(`users/roles/?${params}`).json<{ results: Role[] }>();
		return res.results;
	},
	getRegions: async (): Promise<Region[]> => {
		const res = await api.get('users/regions/?page_size=10000').json<{ results: Region[] }>();
		return res.results;
	},
	getBusinessTypes: async (): Promise<BusinessType[]> => {
		const res = await api.get('users/business-types/?page_size=10000').json<{ results: BusinessType[] }>();
		return res.results;
	},
	getUsers: async (): Promise<User[]> => {
		const res = await api.get('users/users/?page_size=10000').json<{ results: User[] }>();
		return res.results;
	},

	getUsersPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: User[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`users/users/?${params}`).json();
	},
	getUser: async (userId: string): Promise<User> => {
		return api.get(`users/users/${userId}/`).json();
	},
	createUser: async (user: Omit<User, 'id'>): Promise<User> => {
		return api
			.post('users/users/', {
				json: user
			})
			.json();
	},

	updateUser: async (user: Partial<User> & { id: string }): Promise<User> => {
		const { id, ...payload } = user;
		return api
			.patch(`users/users/${id}/`, {
				json: payload
			})
			.json();
	},

	deleteUser: async (userId: string) => {
		return api.delete(`users/users/${userId}/`);
	}
};
