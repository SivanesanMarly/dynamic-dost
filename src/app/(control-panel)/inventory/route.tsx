// inventory/route.tsx
import { lazy } from 'react';
import { Navigate, Outlet } from 'react-router';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';

const WarehousesView          = lazy(() => import('./components/views/WarehousesView'));
const DepartmentsView         = lazy(() => import('./components/views/DepartmentsView'));
const EmployeeAccessView      = lazy(() => import('./components/views/EmployeeAccessView'));
const StockTransferView       = lazy(() => import('./components/views/StockTransferView'));
const StockTransferCreateView = lazy(() => import('./components/views/StockTransferCreateView'));
const StockTransferDetailView = lazy(() => import('./components/views/StockTransferDetailView'));
const InventoryReportsView    = lazy(() => import('./components/views/InventoryReportsView'));
const AdvancedStockReportView = lazy(() => import('./components/views/AdvancedStockReportView'));
const OpeningStockView        = lazy(() => import('./components/views/OpeningStockView'));

const AgingReportPage       = lazy(() => import('./components/views/reports/AgingReportPage'));
const DeptStockReportPage   = lazy(() => import('./components/views/reports/DeptStockReportPage'));
const WhStockReportPage     = lazy(() => import('./components/views/reports/WhStockReportPage'));
const PackingStockReportPage = lazy(() => import('./components/views/reports/PackingStockReportPage'));
const BoxWiseReportPage     = lazy(() => import('./components/views/reports/BoxWiseReportPage'));
const GRNRegisterPage       = lazy(() => import('./components/views/reports/GRNRegisterPage'));
const StockLedgerPage       = lazy(() => import('./components/views/reports/StockLedgerPage'));
const DeadStockReportPage   = lazy(() => import('./components/views/reports/DeadStockReportPage'));

const route: FuseRouteItemType = {
	path: 'apps/inventory',
	element: <Outlet />,
	children: [
		{ path: '', element: <Navigate to="warehouses" /> },
		{ path: 'warehouses',       element: <WarehousesView /> },
		{ path: 'departments',      element: <DepartmentsView /> },
		{ path: 'access',           element: <EmployeeAccessView /> },
		{ path: 'transfers',        element: <StockTransferView /> },
		{ path: 'transfers/new',    element: <StockTransferCreateView /> },
		{ path: 'transfers/:id',    element: <StockTransferDetailView /> },
		{ path: 'opening-stock',    element: <OpeningStockView /> },
		{ path: 'reports',          element: <Navigate to="/apps/inventory/reports/wh-stock" /> },
		{ path: 'reports/aging',      element: <AgingReportPage /> },
		{ path: 'reports/dept-stock', element: <DeptStockReportPage /> },
		{ path: 'reports/wh-stock',   element: <WhStockReportPage /> },
		{ path: 'reports/packing',    element: <PackingStockReportPage /> },
		{ path: 'reports/box-wise',   element: <BoxWiseReportPage /> },
		{ path: 'reports/grn',        element: <GRNRegisterPage /> },
		{ path: 'reports/ledger',     element: <StockLedgerPage /> },
		{ path: 'reports/dead-stock', element: <DeadStockReportPage /> },
		{ path: 'advanced-stock',   element: <AdvancedStockReportView /> },
	],
};

export default route;
