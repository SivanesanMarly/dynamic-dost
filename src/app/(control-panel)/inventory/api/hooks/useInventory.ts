// inventory/api/hooks/useInventory.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../services/inventoryApi';
import type { Warehouse, Department, EmployeeDepartmentAccess, StockTransfer, StockOpening } from '../types';

// ── Query Keys ────────────────────────────────────────────────
export const warehouseKeys = {
	all: ['warehouses'] as const,
	list: (params?: Record<string, string>) => ['warehouses', 'list', params] as const,
	detail: (id: number) => ['warehouses', id] as const,
};
export const departmentKeys = {
	all: ['departments'] as const,
	list: (params?: Record<string, string>) => ['departments', 'list', params] as const,
	detail: (id: number) => ['departments', id] as const,
};
export const accessKeys = {
	all: ['dept-access'] as const,
	list: (params?: Record<string, string>) => ['dept-access', 'list', params] as const,
};
export const transferKeys = {
	all: ['stock-transfers'] as const,
	list: (params?: Record<string, string>) => ['stock-transfers', 'list', params] as const,
	detail: (id: number) => ['stock-transfers', id] as const,
};
export const grnEntryKeys = {
	list: (params?: Record<string, string>) => ['grn-entries', 'list', params] as const,
};
export const ledgerKeys = {
	list: (params?: Record<string, string>) => ['stock-ledger', 'list', params] as const,
};

// ── Warehouse Hooks ────────────────────────────────────────────
export const useWarehouses = (params?: Record<string, string>) =>
	useQuery({
		queryKey: warehouseKeys.list(params),
		queryFn: () => inventoryApi.getWarehouses(params),
	});

export const useWarehousesMinimal = (mode?: 'internal' | 'external') =>
	useQuery({
		queryKey: mode ? ['warehouses', 'minimal', mode] : ['warehouses', 'minimal'],
		queryFn: () => inventoryApi.getWarehousesMinimal(mode),
	});

export const useWarehouse = (id: number) =>
	useQuery({
		queryKey: warehouseKeys.detail(id),
		queryFn: () => inventoryApi.getWarehouse(id),
		enabled: !!id,
	});

export const useWarehouseStockSummary = (id: number | null) =>
	useQuery({
		queryKey: ['warehouses', id, 'stock-summary'],
		queryFn: () => inventoryApi.getWarehouseStockSummary(id!),
		enabled: !!id,
	});

export const useCreateWarehouse = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: Partial<Warehouse>) => inventoryApi.createWarehouse(data),
		onSuccess: () => qc.invalidateQueries({ queryKey: warehouseKeys.all }),
	});
};

export const useUpdateWarehouse = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<Warehouse> }) =>
			inventoryApi.updateWarehouse(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: warehouseKeys.all }),
	});
};

export const useDeleteWarehouse = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.deleteWarehouse(id),
		onSuccess: () => qc.invalidateQueries({ queryKey: warehouseKeys.all }),
	});
};

// ── Department Hooks ────────────────────────────────────────────
export const useDepartments = (params?: Record<string, string>) =>
	useQuery({
		queryKey: departmentKeys.list(params),
		queryFn: () => inventoryApi.getDepartments(params),
	});

export const useDepartmentsMinimal = (warehouseId?: number) =>
	useQuery({
		queryKey: ['departments', 'minimal', warehouseId],
		queryFn: () => inventoryApi.getDepartmentsMinimal(warehouseId),
	});

export const useDepartment = (id: number) =>
	useQuery({
		queryKey: departmentKeys.detail(id),
		queryFn: () => inventoryApi.getDepartment(id),
		enabled: !!id,
	});

export const useCreateDepartment = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: Partial<Department>) => inventoryApi.createDepartment(data),
		onSuccess: () => qc.invalidateQueries({ queryKey: departmentKeys.all }),
	});
};

export const useUpdateDepartment = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<Department> }) =>
			inventoryApi.updateDepartment(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: departmentKeys.all }),
	});
};

export const useDeleteDepartment = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.deleteDepartment(id),
		onSuccess: () => qc.invalidateQueries({ queryKey: departmentKeys.all }),
	});
};

// ── Employee Access Hooks ───────────────────────────────────────
export const useAccessList = (params?: Record<string, string>) =>
	useQuery({
		queryKey: accessKeys.list(params),
		queryFn: () => inventoryApi.getAccessList(params),
	});

export const useMyDepartments = () =>
	useQuery({
		queryKey: ['dept-access', 'my-departments'],
		queryFn: inventoryApi.getMyDepartments,
	});

export const useCreateAccess = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: Partial<EmployeeDepartmentAccess>) => inventoryApi.createAccess(data),
		onSuccess: () => qc.invalidateQueries({ queryKey: accessKeys.all }),
	});
};

export const useUpdateAccess = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<EmployeeDepartmentAccess> }) =>
			inventoryApi.updateAccess(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: accessKeys.all }),
	});
};

export const useDeleteAccess = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.deleteAccess(id),
		onSuccess: () => qc.invalidateQueries({ queryKey: accessKeys.all }),
	});
};

// ── Stock Transfer Hooks ────────────────────────────────────────
export const useTransfers = (params?: Record<string, string>) =>
	useQuery({
		queryKey: transferKeys.list(params),
		queryFn: () => inventoryApi.getTransfers(params),
	});

export const useTransfer = (id: number) =>
	useQuery({
		queryKey: transferKeys.detail(id),
		queryFn: () => inventoryApi.getTransfer(id),
		enabled: !!id,
	});

export const useCreateTransfer = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: Partial<StockTransfer>) => inventoryApi.createTransfer(data),
		onSuccess: () => qc.invalidateQueries({ queryKey: transferKeys.all }),
	});
};

export const useExecuteTransfer = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.executeTransfer(id),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: transferKeys.all });
			qc.invalidateQueries({ queryKey: ['inventory', 'warehouse-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'dept-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'item-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'advanced-stock'] });
		},
	});
};

export const useCancelTransfer = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.cancelTransfer(id),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: transferKeys.all });
			qc.invalidateQueries({ queryKey: ['inventory', 'warehouse-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'dept-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'item-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'advanced-stock'] });
		},
	});
};

// ── Opening Stock Hooks ─────────────────────────────────────────
export const openingStockKeys = {
	all:    ['opening-stock'] as const,
	list:   (params?: Record<string, string>) => ['opening-stock', 'list', params] as const,
	detail: (id: number) => ['opening-stock', id] as const,
};

export const useOpeningStocks = (params?: Record<string, string>) =>
	useQuery({
		queryKey: openingStockKeys.list(params),
		queryFn:  () => inventoryApi.getOpeningStocks(params),
	});

export const useCreateOpeningStock = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: Partial<StockOpening>) => inventoryApi.createOpeningStock(data),
		onSuccess:  () => qc.invalidateQueries({ queryKey: openingStockKeys.all }),
	});
};

export const useUpdateOpeningStock = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<StockOpening> }) =>
			inventoryApi.updateOpeningStock(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: openingStockKeys.all }),
	});
};

export const useDeleteOpeningStock = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.deleteOpeningStock(id),
		onSuccess:  () => qc.invalidateQueries({ queryKey: openingStockKeys.all }),
	});
};

export const usePostOpeningStock = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => inventoryApi.postOpeningStock(id),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: openingStockKeys.all });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'dept-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'item-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'advanced-stock'] });
			qc.invalidateQueries({ queryKey: ['inventory-dashboard-summary'] });
		},
	});
};

// ── Inventory Dashboard Summary ─────────────────────────────────
export const useInventoryDashboardSummary = () =>
	useQuery({
		queryKey: ['inventory-dashboard-summary'],
		queryFn:  () => inventoryApi.getInventoryDashboardSummary(),
		staleTime: 5 * 60 * 1000, // 5 min — dashboard card, no need to refetch constantly
	});

// ── Low Stock Items ──────────────────────────────────────────────
export const useLowStockItems = () =>
	useQuery({
		queryKey: ['inventory', 'low-stock'],
		queryFn:  () => inventoryApi.getLowStockItems(),
		staleTime: 2 * 60 * 1000,
	});

// ── GRN Entries & Ledger ────────────────────────────────────────
export const useGRNEntries = (params?: Record<string, string>) =>
	useQuery({
		queryKey: grnEntryKeys.list(params),
		queryFn: () => inventoryApi.getGRNEntries(params),
	});

export const useStockLedger = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ledgerKeys.list(params),
		queryFn: () => inventoryApi.getLedger(params),
	});

// ── Reports ────────────────────────────────────────────────────
export const useAgingReport = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'aging', params],
		queryFn: () => inventoryApi.getAgingReport(params),
	});

export const useDepartmentStockReport = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'dept-stock', params],
		queryFn: () => inventoryApi.getDepartmentStockReport(params),
	});

export const useWarehouseStockReport = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'wh-stock', params],
		queryFn: () => inventoryApi.getWarehouseStockReport(params),
		staleTime: 0,
	});

export const useItemStockReport = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'item-stock', params],
		queryFn: () => inventoryApi.getItemStockReport(params),
	});

export const useGRNRegister = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'grn-register', params],
		queryFn: () => inventoryApi.getGRNRegister(params),
	});

export const useStockLedgerReport = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'stock-ledger', params],
		queryFn: () => inventoryApi.getStockLedgerReport(params),
	});

export const useTransferHistory = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'transfer-history', params],
		queryFn: () => inventoryApi.getTransferHistory(params),
	});

export const useDeadStock = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'dead-stock', params],
		queryFn: () => inventoryApi.getDeadStock(params),
	});

export const useAdvancedStockReport = (params?: Record<string, string>, enabled = true) =>
	useQuery({
		queryKey: ['reports', 'advanced-stock', params],
		queryFn: () => inventoryApi.getAdvancedStockReport(params),
		enabled,
	});

export const usePackingStockReport = (params?: Record<string, string>) =>
	useQuery({
		queryKey: ['reports', 'packing-stock', params],
		queryFn: () => inventoryApi.getPackingStockReport(params),
	});
