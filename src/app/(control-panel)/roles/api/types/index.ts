// roles/types/index.ts

export interface Permission {
	id: string;
	code: string; // e.g. 'users.view', 'roles.create'
	name: string; // human-readable name
	module?: string; // module name, e.g. 'users', 'roles'
	action?: string; // action type, e.g. 'view', 'edit', 'delete'
	group?: string | null; // optional grouping for UI
	description?: string | null;
	parent?: string | null; // parent permission ID if hierarchical
	is_active?: boolean;
	is_system?: boolean;
	order?: number;
	created_at?: string;
	updated_at?: string;
}

export interface Role {
	id: string;
	name: string;
	display_name?: string | null;
	description?: string | null;
	is_active: boolean;
	permissions?: Permission[]; // assigned permissions
	created_at?: string;
}

export type RoleFormValues = {
	id: string;
	name: string;
	display_name?: string;
	description?: string;
	is_active: boolean;
	permissions: Permission[]; // list of permission IDs
	permission_ids: string[]; // list of permission IDs
};
