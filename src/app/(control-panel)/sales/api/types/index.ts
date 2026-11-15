// ─── Customer Item Rate ──────────────────────────────────────
export interface CustomerItemRate {
	id: number;
	customer: number;
	customer_name: string;
	customer_code: string;
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_code: string;
	rate: string;
	effective_from: string;
	effective_to: string | null;
	remarks: string;
	status_label: 'active' | 'expired' | 'future';
	created_at: string;
	updated_at: string;
}

export interface ActiveRateResponse {
	rate: string;
	rate_id: number | null;
	source: 'customer_rate' | 'product_default';
}

// ─── Sales Invoice ───────────────────────────────────────────
export interface SalesInvoiceItem {
	id?: number;
	sales_invoice?: number;
	product: number;
	product_name?: string;
	product_code?: string;
	uom: number;
	uom_code?: string;
	quantity: string;
	rate: string;
	rate_source: 'customer_rate' | 'product_default' | 'manual_override';
	rate_source_display?: string;
	discount_percent: string;
	amount?: string;
	tax_amount: string;
	remarks: string;
	warehouse?: number | null;
	warehouse_name?: string | null;
	department?: number | null;
	department_name?: string | null;
	num_boxes?: number;
	customer_product_code?: string;
	customer_po_number?: string;
}

export interface UpdateInvoiceItemPayload {
	id: number;
	num_boxes: number;
	customer_product_code: string;
	customer_po_number: string;
}

export interface UpdateInvoicePayload {
	remarks?: string;
	items?: UpdateInvoiceItemPayload[];
}

export interface SalesInvoiceCharge {
	id?: number;
	name: string;
	charge_type: 'addition' | 'deduction';
	calculation_type: 'fixed' | 'percentage';
	rate: string;
	amount?: string;
	taxable: boolean;
	taxes: number[];
	tax_amount?: string;
	total_amount?: string;
}

export interface TaxBreakdownItem {
	id: number;
	name: string;
	rate: string;
	amount: string;
}

// Preview returned by from-deliveries/preview/
export interface DeliveryInvoicePreviewItem {
	cdc_item_id: number;
	dc_number: string;
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_code: string;
	quantity: string;
	rate: string;
	rate_source: 'customer_rate' | 'product_default';
	taxes: number[];
	remarks: string;
	num_boxes: number;
	customer_product_code: string;
	customer_po_number: string;
	warehouse: number | null;
	warehouse_name: string | null;
}

export interface DeliveryInvoicePreview {
	customer: number;
	customer_name: string;
	invoice_date: string;
	items: DeliveryInvoicePreviewItem[];
}

export interface SalesInvoice {
	id?: number;
	invoice_number?: string;
	invoice_date: string;
	due_date?: string | null;
	customer: number;
	customer_code?: string;
	customer_name?: string;
	customer_address?: string;
	customer_gstin?: string;
	status?: 'draft' | 'confirmed' | 'posted' | 'cancelled';
	status_display?: string;
	subtotal?: string;
	discount_amount: string;
	tax_total?: string;
	charges_total?: string;
	round_off?: string;
	grand_total?: string;
	tax_breakdown?: TaxBreakdownItem[];
	remarks: string;
	posted_by?: number | null;
	posted_by_name?: string;
	posted_at?: string | null;
	cancelled_by?: number | null;
	cancelled_by_name?: string;
	cancelled_at?: string | null;
	items: SalesInvoiceItem[];
	charges?: SalesInvoiceCharge[];
	created_at?: string;
	updated_at?: string;
}

export interface PaginatedResponse<T> {
	count: number;
	next: string | null;
	previous: string | null;
	results: T[];
}
