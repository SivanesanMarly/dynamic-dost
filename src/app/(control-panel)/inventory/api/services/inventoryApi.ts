// inventory/api/services/inventoryApi.ts
import { api } from '@/utils/api';
import type {
	Warehouse, Department, EmployeeDepartmentAccess,
	Stock, DepartmentStock, GRNEntry,
	StockTransfer, StockLedgerEntry,
	StockOpening,
	AgingReport, StockLedgerReport, PaginatedResponse,
	AdvancedStockReport,
} from '../types';

const BASE = 'inventory';

// ──────────────────────────────────────────────
// Warehouse
// ──────────────────────────────────────────────
export const inventoryApi = {
	// --- Warehouse ---
	getWarehouses: (params?: Record<string, string>): Promise<PaginatedResponse<Warehouse>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/warehouses/?${q}`).json();
	},
	getWarehousesMinimal: async (mode?: 'internal' | 'external'): Promise<Warehouse[]> => {
		const q = mode ? `?mode=${mode}` : '';
		const res = await api.get(`${BASE}/warehouses/minimal/${q}`).json<Warehouse[] | { results?: Warehouse[] }>();
		const list = Array.isArray(res) ? res : (res?.results ?? []);
		if (mode) {
			const strict = list.filter((w) => w.warehouse_type === mode);
			if (strict.length > 0) return strict;
		}
		return list;
	},

	getWarehouse: (id: number): Promise<Warehouse> =>
		api.get(`${BASE}/warehouses/${id}/`).json(),

	createWarehouse: (data: Partial<Warehouse>): Promise<Warehouse> =>
		api.post(`${BASE}/warehouses/`, { json: data }).json(),

	updateWarehouse: (id: number, data: Partial<Warehouse>): Promise<Warehouse> =>
		api.put(`${BASE}/warehouses/${id}/`, { json: data }).json(),

	deleteWarehouse: (id: number): Promise<void> =>
		api.delete(`${BASE}/warehouses/${id}/`).json(),

	getWarehouseStockSummary: async (id: number): Promise<Stock[]> => {
		const res = await api.get(`${BASE}/warehouses/${id}/stock-summary/`).json<Stock[] | { results?: Stock[] }>();
		return Array.isArray(res) ? res : (res?.results ?? []);
	},

	// --- Department ---
	getDepartments: (params?: Record<string, string>): Promise<PaginatedResponse<Department>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/departments/?${q}`).json();
	},
	getDepartmentsMinimal: (warehouseId?: number): Promise<Department[]> => {
		const q = warehouseId ? `?warehouse=${warehouseId}` : '';
		return api.get(`${BASE}/departments/minimal/${q}`).json();
	},

	getDepartment: (id: number): Promise<Department> =>
		api.get(`${BASE}/departments/${id}/`).json(),

	createDepartment: (data: Partial<Department>): Promise<Department> =>
		api.post(`${BASE}/departments/`, { json: data }).json(),

	updateDepartment: (id: number, data: Partial<Department>): Promise<Department> =>
		api.put(`${BASE}/departments/${id}/`, { json: data }).json(),

	deleteDepartment: (id: number): Promise<void> =>
		api.delete(`${BASE}/departments/${id}/`).json(),

	getDepartmentStock: (id: number): Promise<DepartmentStock[]> =>
		api.get(`${BASE}/departments/${id}/stock/`).json(),

	// --- Employee Department Access ---
	getAccessList: (params?: Record<string, string>): Promise<EmployeeDepartmentAccess[]> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/access/?${q}`).json();
	},
	getMyDepartments: (): Promise<Department[]> =>
		api.get(`${BASE}/access/my-departments/`).json(),

	createAccess: (data: Partial<EmployeeDepartmentAccess>): Promise<EmployeeDepartmentAccess> =>
		api.post(`${BASE}/access/`, { json: data }).json(),

	updateAccess: (id: number, data: Partial<EmployeeDepartmentAccess>): Promise<EmployeeDepartmentAccess> =>
		api.put(`${BASE}/access/${id}/`, { json: data }).json(),

	deleteAccess: (id: number): Promise<void> =>
		api.delete(`${BASE}/access/${id}/`).json(),

	// --- Stock Transfer ---
	getTransfers: (params?: Record<string, string>): Promise<PaginatedResponse<StockTransfer>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/transfers/?${q}`).json();
	},

	getTransfer: (id: number): Promise<StockTransfer> =>
		api.get(`${BASE}/transfers/${id}/`).json(),

	createTransfer: (data: Partial<StockTransfer>): Promise<StockTransfer> =>
		api.post(`${BASE}/transfers/`, { json: data }).json(),

	updateTransfer: (id: number, data: Partial<StockTransfer>): Promise<StockTransfer> =>
		api.put(`${BASE}/transfers/${id}/`, { json: data }).json(),

	executeTransfer: (id: number): Promise<StockTransfer> =>
		api.post(`${BASE}/transfers/${id}/execute/`).json(),

	cancelTransfer: (id: number): Promise<StockTransfer> =>
		api.post(`${BASE}/transfers/${id}/cancel/`).json(),

	// --- GRN Entries ---
	getGRNEntries: (params?: Record<string, string>): Promise<PaginatedResponse<GRNEntry>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/grn-entries/?${q}`).json();
	},

	// --- Stock Ledger ---
	getLedger: (params?: Record<string, string>): Promise<PaginatedResponse<StockLedgerEntry>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/ledger/?${q}`).json();
	},

	// --- Opening Stock ---
	getOpeningStocks: (params?: Record<string, string>): Promise<PaginatedResponse<StockOpening>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/opening-stock/?${q}`).json();
	},

	getOpeningStock: (id: number): Promise<StockOpening> =>
		api.get(`${BASE}/opening-stock/${id}/`).json(),

	createOpeningStock: (data: Partial<StockOpening>): Promise<StockOpening> =>
		api.post(`${BASE}/opening-stock/`, { json: data }).json(),

	updateOpeningStock: (id: number, data: Partial<StockOpening>): Promise<StockOpening> =>
		api.put(`${BASE}/opening-stock/${id}/`, { json: data }).json(),

	deleteOpeningStock: (id: number): Promise<void> =>
		api.delete(`${BASE}/opening-stock/${id}/`).json(),

	postOpeningStock: (id: number): Promise<StockOpening> =>
		api.post(`${BASE}/opening-stock/${id}/post/`).json(),

	// --- Reports ---
	getWarehouseStockReport: (params?: Record<string, string>) => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/warehouse-stock/?${q}`).json<unknown[]>();
	},

	getDepartmentStockReport: (params?: Record<string, string>) => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/department-stock/?${q}`).json<unknown[]>();
	},

	getItemStockReport: (params?: Record<string, string>) => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/item-stock/?${q}`).json<unknown[]>();
	},

	getAgingReport: (params?: Record<string, string>): Promise<AgingReport> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/aging/?${q}`).json();
	},

	getStockLedgerReport: (params?: Record<string, string>): Promise<StockLedgerReport> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/stock-ledger/?${q}`).json();
	},

	getGRNRegister: (params?: Record<string, string>): Promise<PaginatedResponse<GRNEntry>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/grn-register/?${q}`).json();
	},

	getTransferHistory: (params?: Record<string, string>): Promise<StockTransfer[]> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/transfer-history/?${q}`).json();
	},

	getDeadStock: (params?: Record<string, string>) => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/dead-stock/?${q}`).json<{ dead_stock_threshold_days: number; rows: unknown[] }>();
	},

	getAdvancedStockReport: (params?: Record<string, string>): Promise<AdvancedStockReport> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/advanced-stock/?${q}`).json();
	},

	getAdvancedStockExportUrl: (params: Record<string, string>, format: 'excel' | 'csv'): string => {
		const q = new URLSearchParams({ ...params, format });
		return `${BASE}/reports/advanced-stock/export/?${q}`;
	},

	getInventoryDashboardSummary: (): Promise<{
		stock_in_hand_value: string;
		stock_item_count: number;
		old_stock_value: string;
		old_stock_item_count: number;
		warehouse_stock_qty: string;
		warehouse_stock_value: string;
		warehouse_stock_item_count: number;
		department_stock_qty: string;
		department_stock_value: string;
		department_stock_item_count: number;
		transfers: {
			pending: number;
			completed: number;
			cancelled: number;
			total: number;
		};
	}> => api.get(`${BASE}/reports/dashboard-summary/`).json(),

	getPackingStockReport: (params?: Record<string, string>): Promise<{
		overall: unknown[];
		packing: unknown[];
		unpacked: unknown[];
	}> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/reports/packing-stock/?${q}`).json();
	},

	getLowStockItems: (): Promise<import('../types').LowStockItem[]> =>
		api.get(`${BASE}/reports/low-stock/`).json(),
};
