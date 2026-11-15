import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const SalesOrdersView        = lazy(() => import('./components/views/SalesOrdersView'));
const SalesOrderView         = lazy(() => import('./components/views/SalesOrderView'));
const SalesOrderDetailView   = lazy(() => import('./components/views/SalesOrderDetailView'));
const SalesOrderPrintView    = lazy(() => import('./components/views/SalesOrderPrintView'));
const ProcurementPlanView    = lazy(() => import('./components/views/ProcurementPlanView'));
const CreatePOPreviewView    = lazy(() => import('./components/views/CreatePOPreviewView'));

const route: FuseRouteItemType = {
	path: 'apps/sales-orders',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="list" />
		},
		{
			path: 'list',
			element: <SalesOrdersView />
		},
		{
			path: ':orderId',
			element: <SalesOrderView />
		},
		{
			path: ':orderId/view',
			element: <SalesOrderDetailView />
		},
		{
			path: ':orderId/print',
			element: <SalesOrderPrintView />
		},
		{
			path: ':orderId/procurement-plan',
			element: <ProcurementPlanView />
		},
		{
			path: ':orderId/create-po',
			element: <CreatePOPreviewView />
		}
	]
};

export default route;
