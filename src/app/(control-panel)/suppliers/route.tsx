import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const SuppliersView = lazy(() => import('./components/views/SuppliersView'));
const SupplierView = lazy(() => import('./components/views/SupplierView'));

/**
 * The Suppliers App Route.
 */
const route: FuseRouteItemType = {
	path: 'apps/suppliers',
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
					element: <SuppliersView />
				},
				{
					path: ':supplierId',
					element: <SupplierView />
				}
			]
		}
	]
};

export default route;
