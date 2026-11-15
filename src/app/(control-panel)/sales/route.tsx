import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const SalesInvoiceView                = lazy(() => import('./components/views/SalesInvoiceView'));
const CustomerItemRateView            = lazy(() => import('./components/views/CustomerItemRateView'));
const SalesInvoicePrintView           = lazy(() => import('./components/views/SalesInvoicePrintView'));
const PrintInvoiceView                = lazy(() => import('./components/views/PrintInvoiceView'));
const CreateInvoiceFromDeliveryView   = lazy(() => import('./components/views/CreateInvoiceFromDeliveryView'));
const SalesInvoicePreviewView         = lazy(() => import('./components/views/SalesInvoicePreviewView'));

const route: FuseRouteItemType = {
	path: 'apps/sales',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="invoices" />,
		},
		{
			path: 'invoices',
			element: <SalesInvoiceView />,
		},
		{
			path: 'invoices/:invoiceId/print',
			element: <SalesInvoicePrintView />,
		},
		{
			path: 'print-invoices',
			element: <PrintInvoiceView />,
		},
		{
			path: 'create-invoice-from-deliveries',
			element: <CreateInvoiceFromDeliveryView />,
		},
		{
			path: 'invoice-preview',
			element: <SalesInvoicePreviewView />,
		},
		{
			path: 'rates',
			element: <CustomerItemRateView />,
		},
	],
};

export default route;
