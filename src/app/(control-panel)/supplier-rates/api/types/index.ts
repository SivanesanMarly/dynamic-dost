export interface SupplierRateTier {
	id?: number;
	from_qty: number;
	to_qty?: number | null;
	rate: number;
	uom: number;
	uom_name?: string;
	uom_symbol?: string;
}

export interface SupplierRateMaster {
	id?: number;
	supplier: number;
	supplier_name?: string;
	supplier_code?: string;
	product: number;
	product_name?: string;
	product_code?: string;
	tiers: SupplierRateTier[];
	is_active: boolean;
	effective_date: string;
	expiry_date?: string | null;
	notes?: string;
	is_currently_active?: boolean;
	/** UI-only flag: when true the backend closes overlapping active rates on create */
	deactivate_existing?: boolean;
	created_by_name?: string | null;
	created_at?: string;
	updated_at?: string;
}
