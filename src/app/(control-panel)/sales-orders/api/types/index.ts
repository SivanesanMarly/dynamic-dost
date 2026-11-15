export type SalesOrderStatus =
	| 'draft'
	| 'pending_approval'
	| 'approved'
	| 'processing'
	| 'dispatched'
	| 'completed'
	| 'cancelled'
	| 'rejected';

export type SalesOrderPriority = 'low' | 'normal' | 'high' | 'urgent';

export type RateSource = 'customer_rate' | 'manual_override';

export interface SalesOrderItem {
	id?: number;
	item: number;
	item_name?: string;
	item_code?: string;
	item_variant?: number | null;
	item_variant_name?: string;
	item_variant_code?: string;
	quantity: number | string;
	uom: number;
	uom_code?: string;
	rate: number | string;
	rate_source?: RateSource;
	rate_source_display?: string;
	amount?: number | string;
	remarks?: string;
}

export interface SalesOrderCharge {
	id?: number;
	name: string;
	charge_type: 'addition' | 'deduction';
	calculation_type: 'fixed' | 'percentage';
	rate: number | string;
	amount?: number | string;
}

export interface SalesOrderTaxDetail {
	id: number;
	name: string;
	tax_type: string;
	rate: string;
}

export interface SalesOrder {
	id?: number;
	order_number?: string;
	customer: number;
	customer_name?: string;
	customer_code?: string;
	order_date?: string;
	delivery_date?: string | null;
	status?: SalesOrderStatus;
	status_display?: string;
	priority?: SalesOrderPriority;
	priority_display?: string;
	customer_po_ref?: string;
	sales_staff?: number | null;
	sales_staff_name?: string;
	sales_staff_designation?: string;
	remarks_customer?: string;
	remarks_sales_team?: string;
	total_amount?: number | string;
	tax_ids?: number[];
	tax_details?: SalesOrderTaxDetail[];
	tax_total?: number | string;
	charges_total?: number | string;
	round_off?: number | string;
	grand_total?: number | string;
	charges?: SalesOrderCharge[];
	// Approval
	approved_by?: number | null;
	approved_by_name?: string | null;
	approved_at?: string | null;
	approval_remarks?: string;
	// Rejection
	rejected_by?: number | null;
	rejected_by_name?: string | null;
	rejected_at?: string | null;
	rejection_reason?: string;
	// Audit
	created_by?: number | null;
	created_by_name?: string | null;
	created_at?: string;
	updated_at?: string;
	items: SalesOrderItem[];
}

export interface ProcurementResult {
	reservations_created: number;
	purchase_orders_created: { id: number; order_number: string }[];
	shortfalls_without_supplier: { product: string; uom: string; qty: string }[];
	items_without_bom: string[];
}

export interface ProcurementComponent {
	product_id: number;
	product_name: string;
	product_code: string;
	uom_id: number | null;
	uom_name: string;
	uom_code: string;
	required_qty: string;
	current_stock: string;
	so_reserved_qty: string;
	available_qty: string;
	to_reserve_qty: string;
	shortfall_qty: string;
	supplier_id: number | null;
	supplier_name: string | null;
	status: 'available' | 'partial' | 'shortfall';
	uom_not_found: boolean;
}

export interface ProcurementPreviewItem {
	so_item_id: number;
	product_name: string;
	quantity: string;
	uom_name: string;
	bom_code: string;
	components: ProcurementComponent[];
}

export interface ProcurementPreview {
	sales_order: { id: number; order_number: string; status: string };
	items: ProcurementPreviewItem[];
	items_without_bom: string[];
	already_generated: boolean;
	can_generate: boolean;
}

export interface SalesOrderFilters {
	page?: number;
	page_size?: number;
	search?: string;
	status?: SalesOrderStatus;
	customer?: number;
	priority?: SalesOrderPriority;
	date_from?: string;
	date_to?: string;
}

export interface SalesOrdersPage {
	count: number;
	next: string | null;
	previous: string | null;
	results: SalesOrder[];
}
