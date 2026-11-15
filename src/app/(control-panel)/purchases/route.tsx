// import { lazy } from 'react';
// import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
// import { Navigate, Outlet } from 'react-router';

// const PurchaseOrdersView = lazy(() => import('./components/views/PurchaseOrdersView'));
// const PurchaseOrderView = lazy(() => import('./components/views/PurchaseOrderView'));
// const PurchaseInvoicesView = lazy(() => import('./components/views/PurchaseInvoicesView'));
// const PurchaseInvoiceView = lazy(() => import('./components/views/PurchaseInvoiceView'));
// const PurchasePaymentsView = lazy(() => import('./components/views/PurchasePaymentsView'));
// const PurchasePaymentView = lazy(() => import('./components/views/PurchasePaymentView'));

// const route: FuseRouteItemType = {
//   path: 'apps/purchases',
//   element: <Outlet />,
//   children: [
//     { path: '', element: <Navigate to="orders" /> },
//     {
//       path: 'orders',
//       children: [
//         { path: '', element: <PurchaseOrdersView /> },
//         { path: ':id', element: <PurchaseOrderView /> },
//       ],
//     },
//     {
//       path: 'invoices',
//       children: [
//         { path: '', element: <PurchaseInvoicesView /> },
//         { path: ':id', element: <PurchaseInvoiceView /> },
//       ],
//     },
//     {
//       path: 'payments',
//       children: [
//         { path: '', element: <PurchasePaymentsView /> },
//         { path: ':id', element: <PurchasePaymentView /> },
//       ],
//     },
//   ],
// };

// export default route;

import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const PurchaseOrdersView = lazy(() => import('./components/views/PurchaseOrdersView'));
const PurchaseOrderView = lazy(() => import('./components/views/PurchaseOrderView'));
const PurchaseInvoicesView = lazy(() => import('./components/views/PurchaseInvoicesView'));
const PurchaseInvoiceView = lazy(() => import('./components/views/PurchaseInvoiceView'));
const PurchaseInvoicePrintView = lazy(() => import('./components/views/PurchaseInvoicePrintView'));
const GoodsReceiptView = lazy(() => import('./components/views/GoodsReceiptView'));
const GoodsReceiptListView = lazy(() => import('./components/views/GoodsReceiptListView'));
const GoodsReceiptPrintView = lazy(() => import('./components/views/GoodsReceiptPrintView'));
const StockReceivedInvoicedReport = lazy(() => import('./components/views/StockReceivedInvoicedReportView'));
const PurchaseOrderPrintView = lazy(() => import('./components/views/PurchaseOrderPrintView'));
const PurchaseReturnsListView = lazy(() => import('./components/views/PurchaseReturnsListView'));
const PurchaseReturnView = lazy(() => import('./components/views/PurchaseReturnView'));
const DebitNotesListView = lazy(() => import('./components/views/DebitNotesListView'));
const DebitNoteView = lazy(() => import('./components/views/DebitNoteView'));
const PurchaseReturnReportView = lazy(() => import('./components/views/PurchaseReturnReportView'));
const DebitNoteReportView = lazy(() => import('./components/views/DebitNoteReportView'));
const RejectedPaymentsView = lazy(() => import('./components/views/RejectedPaymentsView'));

/**
 * The Purchase Orders Route.
 */
const route: FuseRouteItemType = {
	path: 'apps/purchases',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="orders" />
		},
		{
			path: 'orders',
			children: [
				{
					path: '',
					element: <PurchaseOrdersView />
				},
				{
					path: ':purchaseOrderId',
					element: <PurchaseOrderView />
				},
                {
					path: ':purchaseOrderId/print',
					element: <PurchaseOrderPrintView />
				},
			]
		},
		{
			path: 'goods-receipt',
			children: [
				{
					path: '',
					element: <GoodsReceiptListView />
				},
				{
					path: ':purchaseOrderId/create',
					element: <GoodsReceiptView />
				},
				{
					path: ':grnId/print',
					element: <GoodsReceiptPrintView />
				}
			]
		},
		// ----------------------------
		// Purchase Invoices
		// ----------------------------
		{
			path: 'invoices',
			children: [
				{
					path: '',
					element: <PurchaseInvoicesView />
				},
				{
					path: ':purchaseInvoiceId',
					element: <PurchaseInvoiceView />
				},
				{
					path: ':purchaseInvoiceId/edit',
					element: <PurchaseInvoiceView />
				},
				{
					path: ':purchaseInvoiceId/print',
					element: <PurchaseInvoicePrintView />
				}
			]
		},
		{
			path: 'stock-received-invoice-report',
			children: [
				{
					path: '',
					element: <StockReceivedInvoicedReport />
				}
			]
		},
		// ----------------------------
		// Purchase Returns
		// ----------------------------
		{
			path: 'purchase-returns',
			children: [
				{
					path: '',
					element: <PurchaseReturnsListView />
				},
				{
					path: ':returnId',
					element: <PurchaseReturnView />
				}
			]
		},
		// ----------------------------
		// Debit Notes
		// ----------------------------
		{
			path: 'debit-notes',
			children: [
				{
					path: '',
					element: <DebitNotesListView />
				},
				{
					path: ':debitNoteId',
					element: <DebitNoteView />
				}
			]
		},
		// ----------------------------
		// Purchase Return Report
		// ----------------------------
		{
			path: 'purchase-return-report',
			children: [
				{
					path: '',
					element: <PurchaseReturnReportView />
				}
			]
		},
		// ----------------------------
		// Debit Note Report
		// ----------------------------
		{
			path: 'debit-note-report',
			children: [
				{
					path: '',
					element: <DebitNoteReportView />
				}
			]
		},
		// ----------------------------
		// Rejected Payments
		// ----------------------------
		{
			path: 'rejected-payments',
			children: [
				{
					path: '',
					element: <RejectedPaymentsView />
				}
			]
		}
	]
};

export default route;
