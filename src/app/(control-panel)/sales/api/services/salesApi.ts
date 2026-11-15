import { api } from '@/utils/api';
import {
	ActiveRateResponse,
	CustomerItemRate,
	DeliveryInvoicePreview,
	PaginatedResponse,
	SalesInvoice,
	SalesInvoiceCharge,
	UpdateInvoicePayload,
} from '../types';

export const salesApi = {
	// ─── Customer Item Rates ─────────────────────────────────────
	getCustomerItemRatesPage: async (
		page: number,
		pageSize: number,
		params?: Record<string, string>
	): Promise<PaginatedResponse<CustomerItemRate>> => {
		const p = new URLSearchParams({ page: String(page), page_size: String(pageSize), ...params });
		return api.get(`sales/customer-item-rates/?${p}`).json();
	},

	createCustomerItemRate: async (data: Partial<CustomerItemRate>): Promise<CustomerItemRate> => {
		return api.post('sales/customer-item-rates/', { json: data }).json();
	},

	updateCustomerItemRate: async (data: CustomerItemRate): Promise<CustomerItemRate> => {
		return api.put(`sales/customer-item-rates/${data.id}/`, { json: data }).json();
	},

	deleteCustomerItemRate: async (id: number): Promise<void> => {
		await api.delete(`sales/customer-item-rates/${id}/`);
	},

	getActiveRate: async (
		customerId: number,
		productId: number,
		uomId: number,
		date?: string
	): Promise<ActiveRateResponse> => {
		const p = new URLSearchParams({
			customer: String(customerId),
			product: String(productId),
			uom: String(uomId),
		});
		if (date) p.append('date', date);
		return api.get(`sales/customer-item-rates/active-rate/?${p}`).json();
	},

	// ─── Sales Invoices ──────────────────────────────────────────
	getSalesInvoicesPage: async (
		page: number,
		pageSize: number,
		params?: Record<string, string>
	): Promise<PaginatedResponse<SalesInvoice>> => {
		const p = new URLSearchParams({ page: String(page), page_size: String(pageSize), ...params });
		return api.get(`sales/sales-invoices/?${p}`).json();
	},

	getSalesInvoice: async (id: number): Promise<SalesInvoice> => {
		return api.get(`sales/sales-invoices/${id}/`).json();
	},

	createSalesInvoice: async (data: Partial<SalesInvoice>): Promise<SalesInvoice> => {
		return api.post('sales/sales-invoices/', { json: data }).json();
	},

	updateSalesInvoice: async (data: SalesInvoice): Promise<SalesInvoice> => {
		return api.put(`sales/sales-invoices/${data.id}/`, { json: data }).json();
	},

	deleteSalesInvoice: async (id: number): Promise<void> => {
		await api.delete(`sales/sales-invoices/${id}/`);
	},

	confirmInvoice: async (id: number): Promise<SalesInvoice> => {
		return api.post(`sales/sales-invoices/${id}/confirm/`).json();
	},

	postInvoice: async (id: number): Promise<SalesInvoice> => {
		return api.post(`sales/sales-invoices/${id}/post/`).json();
	},

	cancelInvoice: async (id: number): Promise<SalesInvoice> => {
		return api.post(`sales/sales-invoices/${id}/cancel/`).json();
	},

	updateInvoiceDetails: async (id: number, data: UpdateInvoicePayload): Promise<SalesInvoice> => {
		return api.patch(`sales/sales-invoices/${id}/update-invoice/`, { json: data }).json();
	},

	previewFromDeliveries: async (payload: {
		cdc_ids: number[];
		invoice_date: string;
	}): Promise<DeliveryInvoicePreview> => {
		return api.post('sales/sales-invoices/from-deliveries/preview/', { json: payload }).json();
	},

	createFromDeliveries: async (payload: {
		cdc_ids: number[];
		invoice_date: string;
		remarks: string;
		discount_amount?: string;
		round_off?: string;
		item_taxes?: Record<string, number[]>;
		charges?: Omit<SalesInvoiceCharge, 'id' | 'amount' | 'tax_amount' | 'total_amount'>[];
	}): Promise<SalesInvoice> => {
		return api.post('sales/sales-invoices/from-deliveries/', { json: payload }).json();
	},
};
