import { api } from '@/utils/api';
import {
	ItemAttribute,
	ItemAttributeValue,
	ItemVariant,
	BOM,
	PaginatedResponse,
	BOMFilters,
	VariantFilters,
	BOMCreatePayload,
	BOMUpdatePayload,
	VariantCreatePayload,
	CopyToVariantPayload,
	CopyToItemPayload,
	CopyWithSupplierPayload
} from '../types';

export const bomApi = {
	// ----------------------------------------------------------------
	// Attributes
	// ----------------------------------------------------------------

	getAttributesList: async (): Promise<ItemAttribute[]> => {
		const res = await api.get('bom/attributes/?page_size=10000').json<{ results: ItemAttribute[] }>();
		return res.results;
	},

	getAttributesPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: ItemAttribute[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`bom/attributes/?${params}`).json();
	},

	getAttribute: async (id: number): Promise<ItemAttribute> => {
		return api.get(`bom/attributes/${id}/`).json();
	},

	createAttribute: async (data: Omit<ItemAttribute, 'id' | 'value_count' | 'created_at' | 'updated_at'>): Promise<ItemAttribute> => {
		return api.post('bom/attributes/', { json: data }).json();
	},

	updateAttribute: async (id: number, data: Partial<ItemAttribute>): Promise<ItemAttribute> => {
		return api.put(`bom/attributes/${id}/`, { json: data }).json();
	},

	deleteAttribute: async (id: number): Promise<void> => {
		await api.delete(`bom/attributes/${id}/`);
	},

	getAttributeValues: async (attributeId: number): Promise<ItemAttributeValue[]> => {
		return api.get(`bom/attributes/${attributeId}/values/`).json();
	},

	// ----------------------------------------------------------------
	// Attribute Values
	// ----------------------------------------------------------------

	getAttributeValuesList: async (filters?: { attribute?: number }): Promise<ItemAttributeValue[]> => {
		const params: Record<string, string | number> = { page_size: 10000 };
		if (filters?.attribute) params.attribute = filters.attribute;
		const res = await api.get('bom/attribute-values/', { searchParams: params }).json<{ results: ItemAttributeValue[] }>();
		return res.results;
	},

	createAttributeValue: async (
		data: Omit<ItemAttributeValue, 'id' | 'attribute_name' | 'attribute_code' | 'created_at' | 'updated_at'>
	): Promise<ItemAttributeValue> => {
		return api.post('bom/attribute-values/', { json: data }).json();
	},

	updateAttributeValue: async (id: number, data: Partial<ItemAttributeValue>): Promise<ItemAttributeValue> => {
		return api.put(`bom/attribute-values/${id}/`, { json: data }).json();
	},

	deleteAttributeValue: async (id: number): Promise<void> => {
		await api.delete(`bom/attribute-values/${id}/`);
	},

	// ----------------------------------------------------------------
	// Variants
	// ----------------------------------------------------------------

	getVariantsList: async (filters?: VariantFilters): Promise<PaginatedResponse<ItemVariant>> => {
		const params: Record<string, string | number> = {};
		if (filters?.page) params.page = filters.page;
		if (filters?.page_size) params.page_size = filters.page_size;
		if (filters?.product) params.product = filters.product;
		if (filters?.is_active !== undefined) params.is_active = String(filters.is_active);
		if (filters?.search) params.search = filters.search;
		return api.get('bom/variants/', { searchParams: params }).json();
	},

	getVariant: async (id: number): Promise<ItemVariant> => {
		return api.get(`bom/variants/${id}/`).json();
	},

	createVariant: async (data: VariantCreatePayload): Promise<ItemVariant> => {
		return api.post('bom/variants/', { json: data }).json();
	},

	updateVariant: async (id: number, data: VariantCreatePayload): Promise<ItemVariant> => {
		return api.put(`bom/variants/${id}/`, { json: data }).json();
	},

	deleteVariant: async (id: number): Promise<void> => {
		await api.delete(`bom/variants/${id}/`);
	},

	getVariantActiveBOM: async (id: number): Promise<BOM | null> => {
		return api.get(`bom/variants/${id}/bom/`).json();
	},

	// ----------------------------------------------------------------
	// BOMs
	// ----------------------------------------------------------------

	getBOMsList: async (filters?: BOMFilters): Promise<PaginatedResponse<BOM>> => {
		const params: Record<string, string | number> = {};
		if (filters?.page) params.page = filters.page;
		if (filters?.page_size) params.page_size = filters.page_size;
		if (filters?.item) params.item = filters.item;
		if (filters?.is_active !== undefined) params.is_active = String(filters.is_active);
		if (filters?.search) params.search = filters.search;
		return api.get('bom/boms/', { searchParams: params }).json();
	},

	getBOM: async (id: number): Promise<BOM> => {
		return api.get(`bom/boms/${id}/`).json();
	},

	getNextBOMCode: async (): Promise<{ bom_code: string }> => {
		return api.get('bom/boms/next-code/').json();
	},

	createBOM: async (data: BOMCreatePayload): Promise<BOM> => {
		return api.post('bom/boms/', { json: data }).json();
	},

	updateBOM: async (id: number, data: BOMUpdatePayload): Promise<BOM> => {
		return api.put(`bom/boms/${id}/`, { json: data }).json();
	},

	deleteBOM: async (id: number): Promise<void> => {
		await api.delete(`bom/boms/${id}/`);
	},

	activateBOM: async (id: number): Promise<BOM> => {
		return api.post(`bom/boms/${id}/activate/`).json();
	},

	deactivateBOM: async (id: number): Promise<BOM> => {
		return api.post(`bom/boms/${id}/deactivate/`).json();
	},

	duplicateBOM: async (id: number): Promise<BOM> => {
		return api.post(`bom/boms/${id}/duplicate/`).json();
	},

	copyBOMToVariant: async (id: number, data: CopyToVariantPayload): Promise<BOM> => {
		return api.post(`bom/boms/${id}/copy-to-variant/`, { json: data }).json();
	},

	copyBOMToItem: async (id: number, data: CopyToItemPayload): Promise<BOM> => {
		return api.post(`bom/boms/${id}/copy-to-item/`, { json: data }).json();
	},

	copyBOMWithSupplier: async (id: number, data: CopyWithSupplierPayload): Promise<BOM> => {
		return api.post(`bom/boms/${id}/copy-with-supplier/`, { json: data }).json();
	}
};
