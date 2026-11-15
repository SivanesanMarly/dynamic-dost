import api from '@/utils/api';
import { ImagePreviewFile, ProductImage } from '../types';

export const productImagesApi = {
	// 📸 Get all images (optionally filter by product)
	getImages: (params?: { productId?: number; search?: string }): Promise<ProductImage[]> => {
		return api
			.get('products/images/', {
				searchParams: params
			})
			.json<{ results: ProductImage[] } | ProductImage[]>()
			.then((res) => (Array.isArray(res) ? res : res.results));
	},

	// 🔍 Get single image
	getImage: (id: number): Promise<ProductImage> => {
		return api.get(`products/image/${id}/`).json();
	},

	// 📦 Get images for a specific product (like folder)
	getProductImages: (productId: number): Promise<ProductImage[]> => {
		return api
			.get('products/images/', {
				searchParams: { product: productId }
			})
			.json();
	},

	// ⬆ Upload image
	uploadImage: (data: { product: number; files: ImagePreviewFile[]; caption?: string }): Promise<ProductImage> => {
		// const formData = new FormData();
		// formData.append('product', String(data.product));
		// formData.append('image', data.file);

		// if (data.caption) {
		// 	formData.append('caption', data.caption);
		// }

		return api.post('products/upload-image/', { json: data }).json();
	},

	// ❌ Delete single image
	deleteImage: (id: number): Promise<void> => {
		return api.delete(`products/${id}/delete-image/`).json();
	},

	// ❌ Bulk delete (optional backend support)
	deleteImages: (ids: number[]): Promise<void> => {
		return api
			.delete('products/images/bulk-delete/', {
				json: { ids }
			})
			.json();
	},

	// ✏ Update caption (or metadata)
	updateImage: ({ id, caption }: { id: number; caption?: string }): Promise<ProductImage> => {
		return api
			.patch(`products/images/${id}/`, {
				json: { caption }
			})
			.json();
	}
};
