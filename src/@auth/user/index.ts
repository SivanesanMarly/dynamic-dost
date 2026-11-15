import { FuseSettingsConfigType } from '@fuse/core/FuseSettings/FuseSettings';
import { FuseAuthUser } from '@fuse/core/FuseAuthProvider/types/FuseAuthUser';
import { PartialDeep } from 'type-fest';

/**
 * The type definition for a user object.
 */
export type AuthRoles = Record<string, string[]>;

export type User = FuseAuthUser & {
	id: string;
	role: string[] | string | null;
	auth_role: string[] | string | null;
    auth_roles?: AuthRoles; // dynamic roles from backend e.g. { admin: ['admin'], manager: ['admin','manager'], onlyGuest: [] }
	displayName: string;
	photoURL?: string;
	email?: string;
	shortcuts?: string[];
	settings?: PartialDeep<FuseSettingsConfigType>;
	loginRedirectUrl?: string; // The URL to redirect to after login.
	is_superuser?: boolean;
	default_company?: {
		id: number;
		name: string;
		gst_no?: string;
	};
	companies?: {
		id: number;
		name: string;
	}[];
    permissions?: Record<string, boolean>;
};
