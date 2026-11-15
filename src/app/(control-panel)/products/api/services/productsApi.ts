import { api } from '@/utils/api';
import { Category, Product, ProductMinimumStock, ProductTypeChoice, ProductUOM, ProductUOMPayload, UnitOfMeasure } from '../types';

// ----------------------------
// Product-related types
// ----------------------------

export const productsApi = {
	// ----------------------------
	// Products
	// ----------------------------
    getProductTypes: async (): Promise<ProductTypeChoice[]> => {
		return api.get('products/product-types/').json();
	},
	getProductsList: async (): Promise<Product[]> => {
		const res = await api.get('products/products/?page_size=10000').json<{ results: Product[] }>();
		return res.results;
	},

	getProductsPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: Product[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`products/products/?${params}`).json();
	},

	getProduct: async (productId: number): Promise<Product> => {
		return api.get(`products/products/${productId}/`).json();
	},

	getNextProductCode: async (): Promise<string> => {
		const res = await api.get('products/products/next-code/').json<{ product_code: string }>();
		return res.product_code;
	},

	createProduct: async (product: Omit<Product, 'id'>): Promise<Product> => {
		return api.post('products/products/', { json: product }).json();
	},

	updateProduct: async (product: Product): Promise<Product> => {
		return api.put(`products/products/${product.id}/`, { json: product }).json();
	},

	deleteProduct: async (productId: number): Promise<void> => {
		await api.delete(`products/products/${productId}/`);
	},

	// ----------------------------
	// Product Minimum Stocks
	// ----------------------------
	getProductMinimumStocks: async (productId: number): Promise<ProductMinimumStock[]> => {
		const res = await api.get(`products/product-minimum-stocks/?product=${productId}`).json<{ results: ProductMinimumStock[] }>();
		return res.results;
	},
	createProductMinimumStock: async (data: ProductMinimumStock): Promise<ProductMinimumStock> => {
		return api.post('products/product-minimum-stocks/', { json: data }).json();
	},
	updateProductMinimumStock: async (id: number, data: Partial<ProductMinimumStock>): Promise<ProductMinimumStock> => {
		return api.put(`products/product-minimum-stocks/${id}/`, { json: data }).json();
	},
	deleteProductMinimumStock: async (id: number): Promise<void> => {
		await api.delete(`products/product-minimum-stocks/${id}/`);
	},

	// ----------------------------
	// Categories
	// ----------------------------
	getCategoriesList: async (): Promise<Category[]> => {
		const res = await api.get('products/product-categories/?page_size=10000').json<{ results: Category[] }>();
		return res.results;
	},

	getCategoriesPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: Category[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`products/product-categories/?${params}`).json();
	},

	getCategory: async (categoryId: number): Promise<Category> => {
		return api.get(`products/product-categories/${categoryId}/`).json();
	},

	createCategory: async (data: { name: string; parent?: number | null; prefix?: string }): Promise<Category> => {
		return api
			.post('products/product-categories/', { json: { ...data, parent: data.parent || null } })
			.json();
	},

	updateCategory: async (category: Category): Promise<Category> => {
		const { id, name, parent, prefix } = category;
		return api
			.put(`products/product-categories/${id}/`, { json: { name, parent: parent || null, prefix } })
			.json();
	},

	deleteCategory: async (categoryId: number): Promise<void> => {
		await api.delete(`products/product-categories/${categoryId}/`);
	},

	// ----------------------------
	// Units of Measure (UOM)
	// ----------------------------
	getUomsList: async (): Promise<UnitOfMeasure[]> => {
		const res = await api.get('products/units-of-measure/?page_size=10000').json<{ results: UnitOfMeasure[] }>();
		return res.results;
	},

	getUomsPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: UnitOfMeasure[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`products/units-of-measure/?${params}`).json();
	},

	getUom: async (uomId: number): Promise<UnitOfMeasure> => {
		return api.get(`products/units-of-measure/${uomId}/`).json();
	},

	createUom: async (code: string, name: string, is_weight_based = true): Promise<UnitOfMeasure> => {
		return api.post('products/units-of-measure/', { json: { code, name, is_weight_based } }).json();
	},

	updateUom: async (uomId: number, code: string, name: string, is_weight_based: boolean): Promise<UnitOfMeasure> => {
		return api.put(`products/units-of-measure/${uomId}/`, { json: { code, name, is_weight_based } }).json();
	},

	deleteUom: async (uomId: number): Promise<void> => {
		await api.delete(`products/units-of-measure/${uomId}/`);
	},

	// ----------------------------
	// Product UOM Conversions
	// ----------------------------
	getProductUOMs: async (productId: number): Promise<ProductUOM[]> => {
		const res = await api.get(`products/product-uoms/?product=${productId}`).json<{ results: ProductUOM[] }>();
		return res.results;
	},

	createProductUOM: async (data: ProductUOMPayload): Promise<ProductUOM> => {
		return api.post('products/product-uoms/', { json: data }).json();
	},

	updateProductUOM: async (id: number, data: Partial<ProductUOMPayload>): Promise<ProductUOM> => {
		return api.patch(`products/product-uoms/${id}/`, { json: data }).json();
	},

	deleteProductUOM: async (id: number): Promise<void> => {
		await api.delete(`products/product-uoms/${id}/`);
	}
};
