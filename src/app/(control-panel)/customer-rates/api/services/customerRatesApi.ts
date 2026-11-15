import { api } from '@/utils/api';
import { CustomerRateMaster } from '../types';

export const customerRatesApi = {
	getRatesList: async (): Promise<CustomerRateMaster[]> => {
		const res = await api.get('customer-rates/rates/?page_size=10000').json<{ results: CustomerRateMaster[] }>();
		return res.results;
	},

	getRatesPage: async (
		page: number,
		pageSize: number,
		search?: string,
		customerId?: number,
		productId?: number,
		isActive?: 'true' | 'false',
		effectiveFrom?: string,
		effectiveTo?: string
	): Promise<{ count: number; results: CustomerRateMaster[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		if (customerId) params.append('customer', String(customerId));
		if (productId) params.append('product', String(productId));
		if (isActive) params.append('is_active', isActive);
		if (effectiveFrom) params.append('effective_from', effectiveFrom);
		if (effectiveTo) params.append('effective_to', effectiveTo);
		return api.get(`customer-rates/rates/?${params}`).json();
	},

	getRate: async (rateId: number): Promise<CustomerRateMaster> => {
		return api.get(`customer-rates/rates/${rateId}/`).json();
	},

	createRate: async (rate: Omit<CustomerRateMaster, 'id'>): Promise<CustomerRateMaster> => {
		return api.post('customer-rates/rates/', { json: rate }).json();
	},

	updateRate: async (rate: CustomerRateMaster): Promise<CustomerRateMaster> => {
		return api.put(`customer-rates/rates/${rate.id}/`, { json: rate }).json();
	},

	deleteRate: async (rateId: number): Promise<void> => {
		await api.delete(`customer-rates/rates/${rateId}/`);
	},

	getRateHistory: async (customerId: number, productId: number): Promise<CustomerRateMaster[]> => {
		const params = new URLSearchParams({
			customer: String(customerId),
			product: String(productId),
			page_size: '200',
			ordering: '-effective_date'
		});
		const res = await api.get(`customer-rates/rates/?${params}`).json<{ results: CustomerRateMaster[] }>();
		return res.results;
	},

	getActiveRates: async (customerId: number, productId: number, excludeId?: number): Promise<CustomerRateMaster[]> => {
		const params = new URLSearchParams({ customer: String(customerId), product: String(productId) });
		if (excludeId) params.append('exclude', String(excludeId));
		return api.get(`customer-rates/rates/active-rates/?${params}`).json<CustomerRateMaster[]>();
	},

	patchRate: async (rateId: number, data: Partial<CustomerRateMaster>): Promise<CustomerRateMaster> => {
		return api.patch(`customer-rates/rates/${rateId}/`, { json: data }).json();
	}
};
