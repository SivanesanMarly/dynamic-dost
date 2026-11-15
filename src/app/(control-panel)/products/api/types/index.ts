// api/types/index.ts
export interface Category {
	id: number;
	name: string;
	parent?: number | null;
	parent_name?: string | null;
	prefix?: string;
}

export interface UnitOfMeasure {
	id: number;
	code: string;
	name: string;
	is_weight_based: boolean;
}
export interface ProductImage {
	id: string;
	url: string;
	type?: string;
}
export interface ProductType {
	raw: string;
	semi: string;
	finished: string;
	packing: string;
	waste: string;
}
export interface ProductTypeChoice {
	value: string;
	label: string;
}
export interface Tax {
	id: number;
	name: string;
	tax_type: string;
	rate: number;
}

export interface Product {
	id: number;
	product_code: string;
	name: string;
	tally_ledger_name?: string;
	category?: number; // was string before — must match Zod schema
	category_detail?: Category;
	product_type?: string;
	product_type_display?: string;
	yarn_count?: string;
	ply?: number;
	twist?: number;
	composition?: string;
	quality?: string;
	shade?: string;
	base_uom: number;
	purchase_price: number;
	selling_price: number;
	taxes?: number[];
	taxes_detail?: Tax[];
	remarks?: string;
	// images?: string[];
	latest_image?: {
		id: number;
		image: string;
        thumbnail:string;
	};
	images?: {
		id: number;
		image: string;
        thumbnail:string;
	}[];
	uom_conversions?: ProductUOM[];
	minimum_stocks?: ProductMinimumStock[];
}

export interface ProductUOM {
	id: number;
	product: number;
	uom: number;
	uom_code: string;
	uom_name: string;
	conversion_factor: string;
	weight_grams: string;
	is_primary: boolean;
}

export interface ProductMinimumStock {
	id?: number;
	product?: number;
	uom: number;
	uom_name?: string;
	quantity: number;
}

export interface ProductUOMPayload {
	product: number;
	uom: number;
	conversion_factor: string;
	weight_grams: string;
	is_primary: boolean;
}

export interface ProductFormValues {
	id: string;
	product_code: string;
	name: string;
	category: number | null;
	product_type: string;
	yarn_count?: string;
	ply: number | null;
	twist: number | null;
	composition?: string;
	quality?: string;
	shade?: string;
	base_uom: number | null;
	purchase_price: number;
	selling_price: number;
	tax_rate: number;
	remarks?: string;
}
