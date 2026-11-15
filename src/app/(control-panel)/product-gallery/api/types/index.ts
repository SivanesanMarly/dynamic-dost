export interface Product {
  id: number;
  product_code: string;
  name: string;
}

export interface ProductImage {
  id: number;
  image: string;
  thumbnail: string;
  caption: string;
  image_size: number;
  uploaded_at: string;
  product: Product;
  product_detail: Product;
}

export type ImagePreviewFile = {
	id?: string;
	url?: string;
	type?: 'image' | 'file';
	file_name?: string;
	file_size?: number;
	file?: File;
};