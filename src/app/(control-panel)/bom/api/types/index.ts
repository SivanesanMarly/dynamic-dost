import { Product } from '@/app/(control-panel)/products/api/types';

// ============================================================
// ItemAttribute
// ============================================================

export interface ItemAttribute {
	id: number;
	name: string;
	code: string;
	sort_order: number;
	description: string;
	is_active: boolean;
	value_count: number;
	created_at: string;
	updated_at: string;
}

// ============================================================
// ItemAttributeValue
// ============================================================

export interface ItemAttributeValue {
	id: number;
	attribute: number;
	attribute_name: string;
	attribute_code: string;
	value: string;
	code: string;
	sort_order: number;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

// ============================================================
// ItemVariant
// ============================================================

export interface ItemVariantValue {
	id: number;
	attribute_value: number;
	attribute_id: number;
	attribute_name: string;
	attribute_code: string;
	value: string;
	value_code: string;
}

export interface ItemVariant {
	id: number;
	product: number;
	product_name: string;
	product_code: string;
	variant_code: string;
	variant_name: string;
	sort_order: number;
	notes: string;
	is_active: boolean;
	attributes: ItemVariantValue[];
	active_bom_code: string | null;
	created_at: string;
	updated_at: string;
}

// ============================================================
// BOM
// ============================================================

export interface BOMItem {
	id?: number;
	raw_material: number;
	raw_material_name?: string;
	raw_material_code?: string;
	raw_material_type?: string;
	supplier?: number | null;
	supplier_name?: string;
	supplier_code?: string;
	input_qty?: string | number;
	output_pieces?: string | number;
	wastage_percent?: string | number;
	weight_grams: string | number;
	uom: string;
	weight_percentage?: string;
	pieces_per_unit?: string;
	units_per_1000?: string;
	remarks: string;
}

export interface BOM {
	id?: number;
	bom_code?: string;
	version?: number;
	item: number;
	item_name?: string;
	item_code?: string;
	item_type?: string;
	item_variant?: number | null;
	item_variant_name?: string;
	item_variant_code?: string;
	variant_attributes?: { attribute: string; value: string }[];
	supplier?: number | null;
	supplier_name?: string;
	supplier_code?: string;
	customers?: number[];
	customer_details?: { id: number; name: string; customer_code: string }[];
	total_weight_grams?: string;
	raw_material_count?: number;
	bom_items: BOMItem[];
	remarks: string;
	is_active?: boolean;
	created_at?: string;
	updated_at?: string;
	created_by?: number;
	created_by_name?: string;
	updated_by?: number;
	updated_by_name?: string;
}

// ============================================================
// Filters
// ============================================================

export interface BOMFilters {
	page?: number;
	page_size?: number;
	item?: number;
	is_active?: boolean;
	search?: string;
}

export interface VariantFilters {
	page?: number;
	page_size?: number;
	product?: number;
	is_active?: boolean;
	search?: string;
}

export interface AttributeFilters {
	page?: number;
	page_size?: number;
	search?: string;
}

// ============================================================
// Paginated responses
// ============================================================

export type PaginatedResponse<T> = {
	count: number;
	next: string | null;
	previous: string | null;
	results: T[];
};

// ============================================================
// Write payloads (match DRF write serializers)
// ============================================================

export interface BOMItemWrite {
	raw_material_id: number;
	supplier_id?: number | null;
	input_qty?: number | string;
	output_pieces?: number | string;
	wastage_percent?: number | string;
	weight_grams?: number | string;
	uom: string;
	remarks?: string;
}

export interface BOMCreatePayload {
	item_id: number;
	item_variant_id?: number | null;
	supplier_id?: number | null;
	customer_ids?: number[];
	bom_items: BOMItemWrite[];
	remarks?: string;
}

export interface BOMUpdatePayload {
	item_variant_id?: number | null;
	supplier_id?: number | null;
	customer_ids?: number[];
	bom_items?: BOMItemWrite[];
	remarks?: string;
}

export interface CopyWithSupplierPayload {
	supplier_id?: number | null;
}

export interface VariantCreatePayload {
	product: number;
	variant_code: string;
	sort_order?: number;
	notes?: string;
	attribute_values: { attribute_value_id: number }[];
}

export interface CopyToVariantPayload {
	target_variant_id: number;
}

export interface CopyToItemPayload {
	target_item_id: number;
	target_variant_id?: number | null;
}
