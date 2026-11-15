import { api } from '@/utils/api';
import { AgingReportFilters, CreateFinancialYearData, DueBill, DueBillsReportFilters, FinancialYear, SupplierAging, SupplierOutstanding, Tax } from '../types';
import {
	PurchaseInvoice,
	PurchaseInvoiceFilters,
	PurchaseInvoicesResponse
} from '@/app/(control-panel)/purchases/api/types';

export const accountingApi = {
	getTaxes: async (active?: boolean): Promise<Tax[]> => {
		const params = new URLSearchParams({ page_size: '10000' });
		if (active !== undefined) params.append('active', String(active));
		const res = await api.get(`accounting/taxes/?${params}`).json<{ results: Tax[] }>();
		return res.results;
	},
	getApprovedPurchaseInvoices: async (
		filters?: PurchaseInvoiceFilters
	): Promise<PurchaseInvoicesResponse<PurchaseInvoice[]>> => {
		const params = new URLSearchParams();

		if (filters?.from_date) params.append('from_date', filters.from_date);

		if (filters?.to_date) params.append('to_date', filters.to_date);

		if (filters?.supplier) params.append('supplier', String(filters.supplier));

		if (filters?.purchase_order) params.append('purchase_order', filters.purchase_order);

		if (filters?.invoice_number) params.append('invoice_number', filters.invoice_number);

		if (filters?.grn) params.append('grn', filters.grn);

		if (filters?.status) params.append('status', filters.status);

		if (filters?.payment_approval_status) params.append('payment_approval_status', filters.payment_approval_status);

		if (filters?.unpaid_or_partial) params.append('unpaid_or_partial', 'true');

		if (filters?.item) params.append('item', String(filters.item));

		if (filters?.page) params.append('page', String(filters.page + 1)); // 0-based to 1-based

		if (filters?.page_size) params.append('page_size', String(filters.page_size));

		const queryString = params.toString();
		return api.get(`purchases/purchase-invoices/${queryString ? `?${queryString}` : ''}`).json();
	},
	getSupplierOutstandingReport: async (): Promise<SupplierOutstanding[]> => {
		return api.get('purchases/reports/supplier-outstanding/').json();
	},
	getAgingReport: async (filters?: AgingReportFilters): Promise<SupplierAging[]> => {
		const params = new URLSearchParams();

		if (filters?.from_date) params.append('from_date', filters.from_date);

		if (filters?.to_date) params.append('to_date', filters.to_date);

		if (filters?.supplier) params.append('supplier', String(filters.supplier));

		const queryString = params.toString();
		return api.get(`purchases/reports/aging/combined/${queryString ? `?${queryString}` : ''}`).json();
	},
	getDueBillsList: async (filters?: DueBillsReportFilters): Promise<DueBill[]> => {
		const params = new URLSearchParams();

		if (filters?.from_date) params.append('from_date', filters.from_date);

		if (filters?.to_date) params.append('to_date', filters.to_date);

		if (filters?.supplier) params.append('supplier', String(filters.supplier));

		if (filters?.po_number) params.append('po_number', filters.po_number);

		if (filters?.period) params.append('period', filters.period);

		const queryString = params.toString();
		return api.get(`purchases/reports/due-bills/${queryString ? `?${queryString}` : ''}`).json();
	},

	// ─── Financial Year ───────────────────────────────────────────────────────

	getFinancialYears: async (): Promise<FinancialYear[]> => {
		const res = await api.get('accounting/financial-years/?page_size=1000').json<{ results: FinancialYear[] }>();
		return res.results;
	},

	createFinancialYear: async (data: CreateFinancialYearData): Promise<FinancialYear> => {
		return api.post('accounting/financial-years/', { json: data }).json();
	},

	updateFinancialYear: async (id: number, data: Partial<CreateFinancialYearData>): Promise<FinancialYear> => {
		return api.patch(`accounting/financial-years/${id}/`, { json: data }).json();
	},

	deleteFinancialYear: async (id: number): Promise<void> => {
		return api.delete(`accounting/financial-years/${id}/`).json();
	},

	activateFinancialYear: async (id: number): Promise<FinancialYear> => {
		return api.post(`accounting/financial-years/${id}/activate/`).json();
	},

	closeFinancialYear: async (id: number): Promise<FinancialYear> => {
		return api.post(`accounting/financial-years/${id}/close/`).json();
	},
};
