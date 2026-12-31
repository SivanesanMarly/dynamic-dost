// delivery/api/types/index.ts

export interface PackingBoxItem {
	id?: number;
	packing_box?: number;
	product: number;
	product_name?: string;
	product_code?: string;
	quantity: string;
	uom: number;
	uom_code?: string;
	remarks: string;
	dispatched_qty?: string;
	pending_qty?: string;
	balance_qty?: string;
}

export interface PackingBox {
	id: number;
	box_number: string;
	barcode: string;
	category: number | null;
	category_name: string | null;
	warehouse: number;
	warehouse_name: string;
	department: number | null;
	department_name: string | null;
	status: 'open' | 'packed' | 'partial_dispatch' | 'dispatched' | 'delivered';
	delivery_status?: 'open' | 'packed' | 'pending_dc' | 'part_delivered' | 'partial_dispatch' | 'dispatched' | 'fully_dispatched' | 'delivered';
	remarks: string;
	packed_by: number | null;
	packed_by_name: string | null;
	packed_at: string | null;
	item_count: number;
	items: PackingBoxItem[];
	created_at: string;
	updated_at: string;
}

export interface PackingBoxMinimal {
	id: number;
	box_number: string;
	barcode: string;
	status: string;
	warehouse: number;
	warehouse_name: string;
	item_count: number;
}

// ─── Customer Delivery Challan ────────────────────────────────

export interface CustomerDCItem {
	id?: number;
	challan?: number;
	packing_box: number | null;
	box_number?: string;
	product: number;
	product_name?: string;
	product_code?: string;
	uom: number;
	uom_code?: string;
	packed_quantity: string;
	dc_quantity: string;
	remarks: string;
	num_boxes?: number;
	customer_product_code?: string;
	customer_po_number?: string;
}

export interface InventoryBrowseItem {
	stock_id: number;
	source: 'warehouse' | 'department';
	product: number;
	product_name: string;
	product_code: string;
	category: number | null;
	category_name: string | null;
	warehouse: number;
	warehouse_name: string;
	department: number | null;
	department_name: string | null;
	available: string;
	uom: number;
	uom_code: string;
}

export interface CreditCheckResult {
	allowed: boolean;
	reason: string;
	credit_limit: string;
	outstanding: string;
	doc_amount: string;
	available_credit: string;
}

export interface CustomerDeliveryChallan {
	id?: number;
	dc_number?: string;
	dc_date: string;
	warehouse: number;
	warehouse_name?: string;
	department: number | null;
	department_name?: string;
	customer: number;
	customer_name?: string;
	customer_code?: string;
	delivery_address: number | null;
	delivery_address_text?: string;
	delivery_address_detail?: { id: number; name: string; city: string; state: string; text: string } | null;
	status?: 'draft' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';
	dispatch_type?: 'own' | 'outside';
	transport_name: string;
	lr_number: string;
	driver_name: string;
	mbl_number: string;
	remarks: string;
	sales_invoice?: number | null;
	sales_invoice_number?: string;
	sales_invoice_date?: string | null;
	invoice_status?: 'invoice_generated' | 'pending_invoice' | 'not_applicable';
	created_by?: number | null;
	created_by_name?: string;
	dispatched_by?: number | null;
	dispatched_by_name?: string;
	dispatched_at?: string | null;
	delivered_at?: string | null;
	items: CustomerDCItem[];
	created_at?: string;
	updated_at?: string;
}

// ─── Job Work Challan ─────────────────────────────────────────

export interface JobWorkItem {
	id?: number;
	challan?: number;
	product: number;
	product_name?: string;
	product_code?: string;
	uom: number;
	uom_code?: string;
	quantity_sent: string;
	quantity_received?: string;
	pending_quantity?: string;
	remarks: string;
}

export interface JobWorkChallan {
	id?: number;
	dc_number?: string;
	dc_date: string;
	warehouse: number;
	warehouse_name?: string;
	department: number | null;
	department_name?: string;
	supplier: number;
	supplier_name?: string;
	job_work_order?: number | null;
	job_work_order_number?: string | null;
	job_work_assignment?: number | null;
	job_work_worker_name?: string | null;
	status?: 'draft' | 'sent' | 'partially_received' | 'received' | 'cancelled';
	transport_name: string;
	lr_number: string;
	driver_name: string;
	mbl_number: string;
	remarks: string;
	sent_by?: number | null;
	sent_by_name?: string;
	sent_at?: string | null;
	items: JobWorkItem[];
	created_at?: string;
	updated_at?: string;
}

// ─── Job Work Receipt ─────────────────────────────────────────

export interface JobWorkReceiptItem {
	id?: number;
	receipt?: number;
	job_work_item: number;
	product_name?: string;
	product_code?: string;
	uom_code?: string;
	quantity_sent?: string;
	already_received?: string;
	quantity_received: string;
	remarks: string;
}

export interface JobWorkReceipt {
	id?: number;
	receipt_number?: string;
	challan: number;
	challan_number?: string;
	receipt_date: string;
	remarks: string;
	items: JobWorkReceiptItem[];
	created_at?: string;
	updated_at?: string;
}

export interface PaginatedResponse<T> {
	count: number;
	next: string | null;
	previous: string | null;
	results: T[];
}

export interface SalesPipelineSection {
	count: number;
	item_count: number;
	qty_by_uom: { uom_code: string; total_qty: string }[];
}

export interface SalesPipelineSummary {
	pre_delivery: SalesPipelineSection;
	delivery: SalesPipelineSection;
	sales_invoice: SalesPipelineSection;
}

export interface DeliveryDashboardSummary {
	packing: {
		box_count: number;
		item_count: number;
		total_qty: string;
		qty_by_uom: { uom_code: string; uom_name: string; qty: string }[];
		packed_box_count: number;
		status_counts: {
			open: number;
			packed: number;
			partial_dispatch: number;
		};
	};
	cdc: {
		draft: number;
		confirmed: number;
		confirmed_not_dispatched: number;
	};
}
