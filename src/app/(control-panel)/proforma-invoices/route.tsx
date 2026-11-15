import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const ProformaInvoicesView     = lazy(() => import('./components/views/ProformaInvoicesView'));
const ProformaInvoiceView      = lazy(() => import('./components/views/ProformaInvoiceView'));
const ProformaInvoiceDetailView = lazy(() => import('./components/views/ProformaInvoiceDetailView'));
const ProformaInvoicePrintView  = lazy(() => import('./components/views/ProformaInvoicePrintView'));
const PICreatePOPreviewView     = lazy(() => import('./components/views/CreatePOPreviewView'));

const route: FuseRouteItemType = {
	path: 'apps/proforma-invoices',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="list" />
		},
		{
			path: 'list',
			element: <ProformaInvoicesView />
		},
		{
			path: ':piId',
			element: <ProformaInvoiceView />
		},
		{
			path: ':piId/view',
			element: <ProformaInvoiceDetailView />
		},
		{
			path: ':piId/print',
			element: <ProformaInvoicePrintView />
		},
		{
			path: ':piId/create-po',
			element: <PICreatePOPreviewView />
		},
	]
};

export default route;
