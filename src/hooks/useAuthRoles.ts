
import { AuthRoles } from '@auth/user';
import authRoles from '@auth/authRoles';
import useAuth from '@fuse/core/FuseAuthProvider/useAuth';

/**
 * Returns the dynamic authRoles map from the logged-in user.
 *
 * The backend serializer (get_auth_roles) builds this map from the
 * company's roles and returns it inside the user object as `auth_roles`.
 *
 * Example return value:
 * {
 *   admin:   ['admin'],
 *   manager: ['admin', 'manager'],
 *   staff:   ['admin', 'manager', 'staff'],
 *   onlyGuest: []
 * }
 *
 * Falls back to the static { onlyGuest: [] } object when no user is logged in.
 *
 * Usage in a route file:
 *   const authRoles = useAuthRoles();
 *   auth: authRoles.admin   // → ['admin']
 */
function useAuthRoles(): AuthRoles {
	const { authState } = useAuth();

	return (authState?.user?.auth_roles as AuthRoles) ?? authRoles;
}

export default useAuthRoles;
