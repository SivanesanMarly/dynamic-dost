import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const CustomerRatesView = lazy(() => import('./components/views/CustomerRatesView'));
const CustomerRateView = lazy(() => import('./components/views/CustomerRateView'));

const route: FuseRouteItemType = {
	path: 'apps/customer-rates',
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
					element: <CustomerRatesView />
				},
				{
					path: ':rateId',
					element: <CustomerRateView />
				}
			]
		}
	]
};

export default route;
