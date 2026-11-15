import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const ProductionEntriesView = lazy(() => import('./components/views/ProductionEntriesView'));
const ProductionEntryView = lazy(() => import('./components/views/ProductionEntryView'));

const route: FuseRouteItemType = {
	path: 'apps/production',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="entries" />,
		},
		{
			path: 'entries',
			children: [
				{
					path: '',
					element: <ProductionEntriesView />,
				},
				{
					path: ':entryId',
					element: <ProductionEntryView />,
				},
			],
		},
	],
};

export default route;
