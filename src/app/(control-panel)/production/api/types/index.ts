import { Product } from '@/app/(control-panel)/products/api/types';

export type ProductionEntryStatus = 'draft' | 'in_progress' | 'completed' | 'cancelled';

export interface ProductionEntryItem {
	id?: number;
	product: number;
	product_name?: string;
	product_code?: string;
	quantity: number;
	uom: number;
	uom_name?: string;
	remarks?: string;
}

export interface ProductionEntry {
	id?: number;
	entry_number?: string;
	product: number;
	product_name?: string;
	product_code?: string;
	quantity: number;
	uom: number;
	uom_name?: string;
	production_date: string;
	sales_order?: number | null;
	sales_order_number?: string | null;
	sales_order_detail?: {
		id: number;
		order_number: string;
		status: string;
	} | null;
	status?: ProductionEntryStatus;
	remarks?: string;
	items: ProductionEntryItem[];
	created_at?: string;
	updated_at?: string;
}

export interface ProductionEntryFilters {
	page?: number;
	page_size?: number;
	status?: string;
	product?: number;
	sales_order?: number;
	from_date?: string;
	to_date?: string;
	search?: string;
}

export interface ProductionEntriesResponse {
	count: number;
	next: string | null;
	previous: string | null;
	results: ProductionEntry[];
}

export interface LinkSalesOrderPayload {
	entry_ids: number[];
	sales_order_id: number | null;
}
