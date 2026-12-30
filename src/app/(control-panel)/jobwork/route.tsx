// src/app/(control-panel)/jobwork/route.tsx

import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const JobWorkOverviewView = lazy(() => import('./components/views/JobWorkOverviewView'));
const JobWorkMastersView = lazy(() => import('./components/views/JobWorkMastersView'));
const JobWorkOrdersView = lazy(() => import('./components/views/JobWorkOrdersView'));
const JobWorkOrderCreateView = lazy(() => import('./components/views/JobWorkOrderCreateView'));
const JobWorkOrderDetailView = lazy(() => import('./components/views/JobWorkOrderDetailView'));
const JobWorkOperationsView = lazy(() => import('./components/views/JobWorkOperationsView'));
const JobWorkIssuePrintView = lazy(() => import('./components/views/JobWorkIssuePrintView'));
const JobWorkSheetPrintView = lazy(() => import('./components/views/JobWorkSheetPrintView'));
const JobWorkBillPrintView = lazy(() => import('./components/views/JobWorkBillPrintView'));
const JobWorkOrderStatementPrintView = lazy(() => import('./components/views/JobWorkOrderStatementPrintView'));

const route: FuseRouteItemType = {
	path: 'apps/jobwork',
	auth: ['admin', 'perm:jobwork.view', 'perm:accounts.view'],
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="overview" />
		},
		{
			path: 'overview',
			element: <JobWorkOverviewView />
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
			auth: ['admin', 'perm:jobwork.order.create'],
			element: <JobWorkOrderCreateView />
		},
		{
			path: 'orders/:orderId',
			element: <JobWorkOrderDetailView />
		},
		{
			path: 'print/issue/:issueId',
			element: <JobWorkIssuePrintView />
		},
		{
			path: 'print/sheet/:stageId',
			element: <JobWorkSheetPrintView />
		},
		{
			path: 'print/bill/:billId',
			element: <JobWorkBillPrintView />
		},
		{
			path: 'print/order-statement/:orderId',
			element: <JobWorkOrderStatementPrintView />
		}
	]
};

export default route;
