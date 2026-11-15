// delivery/route.tsx
import { lazy } from 'react';
import { Navigate, Outlet } from 'react-router';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';

const PackingBoxView           = lazy(() => import('./components/views/PackingBoxView'));
const CustomerDCView           = lazy(() => import('./components/views/CustomerDCView'));
const CustomerDCFormView       = lazy(() => import('./components/views/CustomerDCFormView'));
const CustomerDCPrintView      = lazy(() => import('./components/views/CustomerDCPrintView'));
const JobWorkChallanView       = lazy(() => import('./components/views/JobWorkChallanView'));
const JobWorkChallanPrintView  = lazy(() => import('./components/views/JobWorkChallanPrintView'));
const PreDeliveryListView      = lazy(() => import('./components/views/PreDeliveryListView'));
const PreDeliveryFormView      = lazy(() => import('./components/views/PreDeliveryFormView'));

const route: FuseRouteItemType = {
	path: 'apps/delivery',
	element: <Outlet />,
	children: [
		{ path: '', element: <Navigate to="customer-dc" /> },
		{ path: 'packing-boxes', element: <PackingBoxView /> },
		{
			path: 'customer-dc',
			children: [
				{ path: '',              element: <CustomerDCView /> },
				{ path: 'new',           element: <CustomerDCFormView /> },
				{ path: ':dcId/edit',    element: <CustomerDCFormView /> },
				{ path: ':dcId/print',   element: <CustomerDCPrintView /> },
			],
		},
		{
			path: 'pre-delivery',
			children: [
				{ path: '',            element: <PreDeliveryListView /> },
				{ path: 'new',         element: <PreDeliveryFormView /> },
				{ path: ':dcId/edit',  element: <PreDeliveryFormView /> },
			],
		},
		{
			path: 'job-work',
			children: [
				{ path: '',            element: <JobWorkChallanView /> },
				{ path: ':jwcId/print', element: <JobWorkChallanPrintView /> },
			],
		},
	],
};

export default route;
