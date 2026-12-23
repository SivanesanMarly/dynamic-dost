// src/app/(control-panel)/jobwork/route.tsx

import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const JobWorkMastersView = lazy(() => import('./components/views/JobWorkMastersView'));
const JobWorkOrdersView = lazy(() => import('./components/views/JobWorkOrdersView'));
const JobWorkOrderCreateView = lazy(() => import('./components/views/JobWorkOrderCreateView'));
const JobWorkOrderDetailView = lazy(() => import('./components/views/JobWorkOrderDetailView'));
const JobWorkOperationsView = lazy(() => import('./components/views/JobWorkOperationsView'));

const route: FuseRouteItemType = {
	path: 'apps/jobwork',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="orders" />
		},
		{
			path: 'masters',
			element: <JobWorkMastersView />
		},
		{
			path: 'orders',
			element: <JobWorkOrdersView />
		},
		{
			path: 'operations',
			element: <JobWorkOperationsView />
		},
		{
			// must stay above ':orderId' so "new" is not read as an id
			path: 'orders/new',
			element: <JobWorkOrderCreateView />
		},
		{
			path: 'orders/:orderId',
			element: <JobWorkOrderDetailView />
		}
	]
};

export default route;
