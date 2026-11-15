import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const CompaniesView = lazy(() => import('./components/views/CompaniesView'));
const CompanyView = lazy(() => import('./components/views/CompanyView'));

const route: FuseRouteItemType = {
	path: 'apps/companies',
	auth: ['superuser'],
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
					element: <CompaniesView />
				},
				{
					path: ':companyId',
					element: <CompanyView />
				}
			]
		}
	]
};

export default route;
