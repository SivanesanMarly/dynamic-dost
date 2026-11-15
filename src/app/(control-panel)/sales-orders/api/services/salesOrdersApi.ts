import api from '@/utils/api';
import { ProcurementPreview, ProcurementResult, SalesOrder, SalesOrderFilters, SalesOrdersPage } from '../types';

const BASE = 'sales/sales-orders/';

function buildParams(filters: SalesOrderFilters): Record<string, string> {
	const params: Record<string, string> = {};
	if (filters.page)      params.page      = String(filters.page);
	if (filters.page_size) params.page_size = String(filters.page_size);
	if (filters.search)    params.search    = filters.search;
	if (filters.status)    params.status    = filters.status;
	if (filters.customer)  params.customer  = String(filters.customer);
	if (filters.priority)  params.priority  = filters.priority;
	if (filters.date_from) params.date_from = filters.date_from;
	if (filters.date_to)   params.date_to   = filters.date_to;
	return params;
}

export const salesOrdersApi = {
	getOrdersPage: (filters: SalesOrderFilters): Promise<SalesOrdersPage> =>
		api.get(BASE, { searchParams: buildParams(filters) }).json(),

	getOrder: (id: number): Promise<SalesOrder> =>
		api.get(`${BASE}${id}/`).json(),

	createOrder: (data: Partial<SalesOrder>): Promise<SalesOrder> =>
		api.post(BASE, { json: data }).json(),

	updateOrder: ({ id, data }: { id: number; data: Partial<SalesOrder> }): Promise<SalesOrder> =>
		api.patch(`${BASE}${id}/`, { json: data }).json(),

	deleteOrder: (id: number): Promise<void> =>
		api.delete(`${BASE}${id}/`).json(),

	// Status transitions
	submitForApproval: (id: number): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/submit-for-approval/`).json(),

	approve: (id: number, data: { approval_remarks?: string }): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/approve/`, { json: data }).json(),

	reject: (id: number, data: { rejection_reason: string }): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/reject/`, { json: data }).json(),

	markProcessing: (id: number): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/mark-processing/`).json(),

	markDispatched: (id: number): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/mark-dispatched/`).json(),

	markCompleted: (id: number): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/mark-completed/`).json(),

	cancel: (id: number): Promise<SalesOrder> =>
		api.post(`${BASE}${id}/cancel/`).json(),

	getProcurementPreview: (id: number): Promise<ProcurementPreview> =>
		api.get(`${BASE}${id}/procurement-preview/`).json(),

	generateProcurement: (id: number): Promise<ProcurementResult> =>
		api.post(`${BASE}${id}/generate-procurement/`).json(),

	bulkCancel: (ids: number[]): Promise<{ cancelled: number; skipped: number }> =>
		api.post(`${BASE}bulk-cancel/`, { json: { ids } }).json(),

	sendProformaEmail: (id: number, emails: string[], cc?: string[], note?: string): Promise<{ success: string }> =>
		api.post(`${BASE}${id}/email-proforma/`, { json: { emails, cc, note } }).json(),
};
