import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const FinancialYearView = lazy(() => import('./components/views/FinancialYearView'));
const PaymentReportView = lazy(() => import('./components/views/PaymentReportView'));
const PaymentEntriesView = lazy(() => import('./components/views/PaymentEntriesView'));
const SupplierOutstandingReport = lazy(() => import('./components/views/SupplierOutstandingReportView'));
const SupplierOutstandingDetailView = lazy(() => import('./components/views/SupplierOutstandingDetailView'));
const DueBillsReportView = lazy(() => import('./components/views/DueBillsReportView'));
const DueBillsPrintView = lazy(() => import('./components/views/DueBillsPrintView'));
const AgingReportView = lazy(() => import('./components/views/AgingReportView'));
const PaymentRegisterView = lazy(() => import('./components/views/PaymentRegisterView'));
const JobWorkAccountsView = lazy(() => import('./components/views/JobWorkAccountsView'));

/**
 * The Purchase Orders Route.
 */
const route: FuseRouteItemType = {
	path: 'apps/accounting',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="payment-report" />
		},
		{
			path: 'payment-report',
			children: [
				{
					path: '',
					element: <PaymentReportView />
				}
			]
		},
		{
			path: 'approved-purchase-invoices',
			children: [
				{
					path: '',
					element: <PaymentEntriesView />
				}
			]
		},
		{
			path: 'supplier-outstanding-report',
			children: [
				{
					path: '',
					element: <SupplierOutstandingReport />
				},
				{
					path: ':supplierId',
					element: <SupplierOutstandingDetailView />
				}
			]
		},
		{
			path: 'due-bills-report',
			children: [
				{
					path: '',
					element: <DueBillsReportView />
				}
			]
		},
		{
			path: 'due-bills-print',
			children: [
				{
					path: '',
					element: <DueBillsPrintView />
				}
			]
		},
		{
			path: 'aging-report',
			children: [
				{
					path: '',
					element: <AgingReportView />
				}
			]
		},
		{
			path: 'payment-register',
			children: [
				{
					path: '',
					element: <PaymentRegisterView />
				}
			]
		},
		{
			path: 'jobwork-payments',
			children: [
				{
					path: '',
					element: <JobWorkAccountsView />
				}
			]
		},
		{
			path: 'financial-years',
			element: <FinancialYearView />
		}
	]
};

export default route;
