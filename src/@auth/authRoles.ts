// /**
//  * The authRoles object defines the authorization roles for the Fuse application.
//  */
// const authRoles = {
// 	/**
// 	 * The admin role grants access to users with the 'admin' role.
// 	 */
// 	admin: ['admin'],

// 	/**
// 	 * The staff role grants access to users with the 'admin' or 'staff' role.
// 	 */
// 	purchase: ['admin', 'purchase'],

// 	/**
// 	 * The user role grants access to users with the 'admin', 'staff', or 'user' role.
// 	 */
// 	user: ['admin', 'staff', 'user'],

// 	/**
// 	 * The onlyGuest role grants access to unauthenticated users.
// 	 */
// 	onlyGuest: []
// };

// export default authRoles;

import { AuthRoles } from './user';
/**
 * Fallback static authRoles used before the user logs in
 * (e.g. to mark sign-in/sign-up routes as onlyGuest).
 *
 * After login, use `useAuthRoles()` to get the dynamic roles
 * that come from the backend via user.auth_roles.
 */
const authRoles: AuthRoles = {
	onlyGuest: []
};
console.log('authRoles - static fallback:', authRoles);
export default authRoles;
