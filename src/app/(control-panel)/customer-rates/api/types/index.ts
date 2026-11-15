export interface CustomerRateMaster {
	id?: number;
	customer: number;
	customer_name?: string;
	customer_code?: string;
	product: number;
	product_name?: string;
	product_code?: string;
	uom: number;
	uom_name?: string;
	uom_symbol?: string;
	rate: number;
	minimum_order_quantity: number;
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
