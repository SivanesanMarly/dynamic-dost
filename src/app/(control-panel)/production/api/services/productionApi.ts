import api from '@/utils/api';
import {
	ProductionEntry,
	ProductionEntriesResponse,
	ProductionEntryFilters,
	LinkSalesOrderPayload,
} from '../types';

export const productionApi = {
	getEntries: (filters?: ProductionEntryFilters): Promise<ProductionEntriesResponse> => {
		const params = new URLSearchParams();
		if (filters?.page) params.set('page', String(filters.page));
		if (filters?.page_size) params.set('page_size', String(filters.page_size));
		if (filters?.status) params.set('status', filters.status);
		if (filters?.product) params.set('product', String(filters.product));
		if (filters?.sales_order) params.set('sales_order', String(filters.sales_order));
		if (filters?.from_date) params.set('from_date', filters.from_date);
		if (filters?.to_date) params.set('to_date', filters.to_date);
		if (filters?.search) params.set('search', filters.search);
		const query = params.toString();
		return api.get(`production/entries/${query ? `?${query}` : ''}`).json();
	},

	getEntry: (id: number): Promise<ProductionEntry> =>
		api.get(`production/entries/${id}/`).json(),

	createEntry: (data: Partial<ProductionEntry>): Promise<ProductionEntry> =>
		api.post('production/entries/', { json: data }).json(),

	updateEntry: (id: number, data: Partial<ProductionEntry>): Promise<ProductionEntry> =>
		api.put(`production/entries/${id}/`, { json: data }).json(),

	deleteEntry: (id: number): Promise<void> =>
		api.delete(`production/entries/${id}/`).json(),

	duplicateEntry: (id: number): Promise<ProductionEntry> =>
		api.post(`production/entries/${id}/duplicate/`).json(),

	linkSalesOrder: (payload: LinkSalesOrderPayload): Promise<{ updated: number }> =>
		api.post('production/entries/link-sales-order/', { json: payload }).json(),
};
