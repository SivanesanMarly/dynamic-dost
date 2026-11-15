import { api } from '@/utils/api';
import { SupplierRateMaster } from '../types';

export const supplierRatesApi = {
	getRatesList: async (): Promise<SupplierRateMaster[]> => {
		const res = await api.get('supplier-rates/rates/?page_size=10000').json<{ results: SupplierRateMaster[] }>();
		return res.results;
	},

	getRatesPage: async (
		page: number,
		pageSize: number,
		search?: string,
		supplierId?: number,
		productId?: number,
		isActive?: 'true' | 'false',
		effectiveFrom?: string,
		effectiveTo?: string
	): Promise<{ count: number; results: SupplierRateMaster[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		if (supplierId) params.append('supplier', String(supplierId));
		if (productId) params.append('product', String(productId));
		if (isActive) params.append('is_active', isActive);
		if (effectiveFrom) params.append('effective_from', effectiveFrom);
		if (effectiveTo) params.append('effective_to', effectiveTo);
		return api.get(`supplier-rates/rates/?${params}`).json();
	},

	getRate: async (rateId: number): Promise<SupplierRateMaster> => {
		return api.get(`supplier-rates/rates/${rateId}/`).json();
	},

	createRate: async (rate: Omit<SupplierRateMaster, 'id'>): Promise<SupplierRateMaster> => {
		return api.post('supplier-rates/rates/', { json: rate }).json();
	},

	updateRate: async (rate: SupplierRateMaster): Promise<SupplierRateMaster> => {
		return api.put(`supplier-rates/rates/${rate.id}/`, { json: rate }).json();
	},

	deleteRate: async (rateId: number): Promise<void> => {
		await api.delete(`supplier-rates/rates/${rateId}/`);
	},

	getRateHistory: async (supplierId: number, productId: number): Promise<SupplierRateMaster[]> => {
		const params = new URLSearchParams({
			supplier: String(supplierId),
			product: String(productId),
			page_size: '200',
			ordering: '-effective_date'
		});
		const res = await api.get(`supplier-rates/rates/?${params}`).json<{ results: SupplierRateMaster[] }>();
		return res.results;
	},

	getActiveRates: async (supplierId: number, productId: number, excludeId?: number): Promise<SupplierRateMaster[]> => {
		const params = new URLSearchParams({ supplier: String(supplierId), product: String(productId) });
		if (excludeId) params.append('exclude', String(excludeId));
		return api.get(`supplier-rates/rates/active-rates/?${params}`).json<SupplierRateMaster[]>();
	},

	patchRate: async (rateId: number, data: Partial<SupplierRateMaster>): Promise<SupplierRateMaster> => {
		return api.patch(`supplier-rates/rates/${rateId}/`, { json: data }).json();
	}
};
