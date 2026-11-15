import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const SupplierRatesView = lazy(() => import('./components/views/SupplierRatesView'));
const SupplierRateView = lazy(() => import('./components/views/SupplierRateView'));

const route: FuseRouteItemType = {
	path: 'apps/supplier-rates',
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
					element: <SupplierRatesView />
				},
				{
					path: ':rateId',
					element: <SupplierRateView />
				}
			]
		}
	]
};

export default route;
