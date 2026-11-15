import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const RolesView = lazy(() => import('./components/views/RolesView'));
const RoleView = lazy(() => import('./components/views/RoleView'));

/**
 * The ContactsApp Route.
 */
const route: FuseRouteItemType = {
	path: 'apps/roles',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="list" />
		},
		{
			path: 'list',
			children: [
				{
					path: '',
					element: <RolesView />
				},
				{
					path: ':roleId',
					element: <RoleView />
				}
			]
		}
	]
};

export default route;
