import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const CustomersView = lazy(() => import('./components/views/CustomersView'));
const CustomerView = lazy(() => import('./components/views/CustomerView'));

const route: FuseRouteItemType = {
	path: 'apps/customers',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="list" />,
		},
		{
			path: 'list',
			children: [
				{
					path: '',
					element: <CustomersView />,
				},
				{
					path: ':customerId',
					element: <CustomerView />,
				},
			],
		},
	],
};

export default route;
