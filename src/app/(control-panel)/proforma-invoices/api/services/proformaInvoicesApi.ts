import api from '@/utils/api';
import { ProformaInvoice, ProformaInvoiceFilters, ProformaInvoicesPage } from '../types';

const BASE = 'sales/proforma-invoices/';

function buildParams(filters: ProformaInvoiceFilters): Record<string, string> {
	const params: Record<string, string> = {};
	if (filters.page)      params.page      = String(filters.page);
	if (filters.page_size) params.page_size = String(filters.page_size);
	if (filters.search)    params.search    = filters.search;
	if (filters.status)    params.status    = filters.status;
	if (filters.customer)  params.customer  = String(filters.customer);
	if (filters.date_from) params.date_from = filters.date_from;
	if (filters.date_to)   params.date_to   = filters.date_to;
	return params;
}

export const proformaInvoicesApi = {
	getPage: (filters: ProformaInvoiceFilters): Promise<ProformaInvoicesPage> =>
		api.get(BASE, { searchParams: buildParams(filters) }).json(),

	getOne: (id: number): Promise<ProformaInvoice> =>
		api.get(`${BASE}${id}/`).json(),

	create: (data: Partial<ProformaInvoice>): Promise<ProformaInvoice> =>
		api.post(BASE, { json: data }).json(),

	update: ({ id, data }: { id: number; data: Partial<ProformaInvoice> }): Promise<ProformaInvoice> =>
		api.patch(`${BASE}${id}/`, { json: data }).json(),

	delete: (id: number): Promise<void> =>
		api.delete(`${BASE}${id}/`).json(),

	fromSalesOrder: (salesOrderId: number): Promise<ProformaInvoice> =>
		api.post(`${BASE}from-sales-order/`, { json: { sales_order_id: salesOrderId } }).json(),

	markSent: (id: number): Promise<ProformaInvoice> =>
		api.post(`${BASE}${id}/mark-sent/`).json(),

	customerApproved: (id: number, notes?: string): Promise<ProformaInvoice> =>
		api.post(`${BASE}${id}/customer-approved/`, { json: { notes: notes || '' } }).json(),

	customerRejected: (id: number, notes?: string): Promise<ProformaInvoice> =>
		api.post(`${BASE}${id}/customer-rejected/`, { json: { notes: notes || '' } }).json(),

	cancel: (id: number): Promise<ProformaInvoice> =>
		api.post(`${BASE}${id}/cancel/`).json(),

	sendEmail: (id: number, emails: string[], cc?: string[], note?: string): Promise<{ success: string }> =>
		api.post(`${BASE}${id}/send-email/`, { json: { emails, cc, note } }).json(),

	getSalesOrderPIs: (soId: number): Promise<ProformaInvoice[]> =>
		api.get(`sales/sales-orders/${soId}/proforma-invoices/`).json(),
};
