import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const UsersView = lazy(() => import('./components/views/UsersView'));
const UserView = lazy(() => import('./components/views/UserView'));

/**
 * The ContactsApp Route.
 */
const route: FuseRouteItemType = {
	path: 'apps/users',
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
					element: <UsersView />
				},
				{
					path: ':userId',
					element: <UserView />
				}
			]
		},
	]
};

export default route;
