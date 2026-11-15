import { api } from '@/utils/api';
import { Permission, Role } from '../types';

export const rolesApi = {
	// Roles
	getRoles: async (): Promise<Role[]> => {
		const res = await api.get('users/roles/?page_size=10000').json<{ results: Role[] }>();
		return res.results;
	},

	getRolesPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: Role[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`users/roles/?${params}`).json();
	},

	getRole: async (roleId: string): Promise<Role> => {
		return api.get(`users/roles/${roleId}/`).json();
	},

	createRole: async (role: Omit<Role, 'id'>): Promise<Role> => {
		return api.post('users/roles/', { json: role }).json();
	},

	updateRole: async (role: Partial<Role> & { id: string }): Promise<Role> => {
		const { id, ...payload } = role;
		return api.patch(`users/roles/${id}/`, { json: payload }).json();
	},

	deleteRole: async (roleId: string) => {
		return api.delete(`users/roles/${roleId}/`);
	},

	// Permissions for roles
	getPermissions: async (): Promise<Permission[]> => {
		const res = await api.get('users/permissions/?page_size=10000').json<{ results: Permission[] }>();
		return res.results;
	},

	assignPermissions: async (roleId: string, permissionIds: string[]): Promise<Role> => {
		return api.post(`users/roles/${roleId}/assign-permissions/`, { json: { permissions: permissionIds } }).json();
	}
};
