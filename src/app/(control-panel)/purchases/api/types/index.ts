import { Product } from '@/app/(control-panel)/products/api/types';
import { Supplier } from '@/app/(control-panel)/suppliers/api/types';

export type PurchaseOrderStatus = 'draft' | 'approved' | 'ordered' | 'received' | 'cancelled';

export interface CreatePOFromSourceResult {
	purchase_orders_created: { id: number; order_number: string }[];
	items_without_bom: string[];
	items_without_supplier: string[];
}

export interface CreatePOPreviewItem {
	item_id: number;
	item_name: string;
	item_code: string;
	quantity: string;
	uom_name: string;
	rate: string;
	amount: string;
	supplier_source?: 'item' | 'bom';
}

export interface CreatePOPreviewGroup {
	supplier_id: number;
	supplier_name: string;
	items: CreatePOPreviewItem[];
}

export interface CreatePOPreview {
	source_info: { id: number; number: string; type: string; customer_name: string };
	supplier_groups: CreatePOPreviewGroup[];
	items_without_bom: string[];
	items_without_supplier: string[];
	items_without_rate?: string[];
	can_create: boolean;
}

export interface PurchaseOrderFilters {
	fromDate?: string;
	toDate?: string;
	status?: string;
	item?: number;
	poNumber?: string;
	supplier?: number;
	hasPendingQty?: boolean;
}
export interface StockReceivedInvoicedFilter {
	page?: number;
	page_size?: number;
    from_date?: string;
	to_date?: string;
	purchase_order?: string;
	product_id?: number;
	product_name?: string;

	ordered_quantity?: string;
	received_quantity?: string;
	invoiced_quantity?: string;

	pending_grn?: string;
	pending_invoice?: string;
}
export interface PurchaseInvoiceFilters {
	page?: number;
	page_size?: number;
	from_date?: string;
	to_date?: string;
	supplier?: number;
	purchase_order?: string;
	invoice_number?: string;
	grn?: string;
	status?: string;
	payment_approval_status?: string;
	payment_status?: string;
	unpaid_or_partial?: boolean;
	item?: number;
}

export type PurchaseOrdersResponse<T> = {
	count: number;
	next: string | null;
	previous: string | null;
	results: PurchaseOrder[];
};
export type PurchaseInvoicesResponse<T> = {
	count: number;
	next: string | null;
	previous: string | null;
	results: PurchaseInvoice[];
};

export interface PurchaseOrderItem {
	id?: number;
	product: number;
	product_detail: Product;
	quantity: number;
	received_quantity?: number;
	remaining_quantity?: number;
	uom: number;
	uom_detail?: {
		id: number;
		name: string;
	};
	rate: number;
	amount?: number;
	taxes?: number[];
	taxes_detail?: Tax[];
	tax_amount?: number;
	delivery_schedules?: {
		id: string;
		expected_date: string;
		quantity: string;
		remarks: string;
	}[];
}

export interface Address {
	name: string;
	address_line1: string;
	address_line2?: string;
	city: string;
	state: string;
	country: string;
	postal_code: string;
	gst_no?: string;
}
export interface Company {
	id: number;
	name: string;
	billing_address?: Address;
	shipping_address?: Address;
	is_default: boolean;
	is_active: boolean;
	created_at: string; // ISO datetime string
	updated_at: string; // ISO datetime string
}
export interface PurchaseOrder {
	id?: number;
	supplier: number;
	supplier_name?: string;
	supplier_detail?: Supplier;
	order_number: string;
	order_date?: string;
	expected_delivery?: string;
	total_ordered?: number;
	total_received?: number;
	status?: PurchaseOrderStatus;
	source?: 'manual' | 'sales_order';
	source_sales_order?: number | null;
	remarks?: string;
	items: PurchaseOrderItem[];
	total_amount?: number;
	total_tax_amount?: number;
	grand_total?: number;
	attachments?: Attachment[]; // 👈 add this
	billing_address_detail?: Address;
	shipping_address_detail?: Address;
	company?: Company;
}

export interface Attachment {
	id: string;
	// File information
	file: string; // URL to the uploaded file
	file_name: string;
	file_size: number; // in bytes
	description: number; // in bytes
	uploaded_by: string;
	uploaded_by_name: string; // ISO datetime string
	uploaded_at: string; // ISO datetime string
	url?: string;
}

export interface SendPOEmailPayload {
	purchaseOrderId: number;
	emails: string[];
	subject?: string;
	message?: string;
	template?: string;
}

export interface PurchaseInvoiceItem {
	id?: number;
	product: number;
	product_detail?: Product;
	quantity: number;
	uom: number;
	uom_detail?: {
		id: string;
		name: string;
	};
	rate: number;
	amount?: number;
	taxes?: number[];
	taxes_detail?: Tax[];
	tax_amount?: number;
}

export interface PurchaseInvoice {
	id?: number;
	invoice_number: string;
	supplier: number;
	supplier_detail?: {
		id: number;
		name: string;
		address: string;
	};
	supplier_name?: string;
	purchase_order?: number;
	purchase_order_detail?: PurchaseOrder;
	invoice_date?: string;
	total_amount?: number;
	tax_amount?: number;
	grand_total?: number;
	paid_amount?: number;
	pending_amount?: number;
	outstanding_amount?: number;
	remarks?: string;
	status?: string;
	payment_status?: string;
	items: PurchaseInvoiceItem[];
	tax_breakdown_detail?: {
		name: string;
		rate: string;
		amount: string;
	}[];
	charges?: {
		id: number;
		name: string;
		charge_type: string;
		calculation_type: string;
		rate: string;
		amount: string;
		taxable: boolean;
		taxes_detail: {
			id: number;
			name: string;
		}[];
	}[];
	payment_approval_status: string;
	payment_approved_by_name: string;
	payment_approved_at: string;
	payment_approval_remarks: string;
	reapproval_remarks?: string;
	reapproved_by_name?: string;
	reapproved_at?: string;
	supplier_invoice_number?: string;
	supplier_invoice_date?: string;
	supplier_invoice_amount?: string;
	attachments?: Attachment[];
	round_off?: string;
	charges_total?: string;
	verified_remarks?: string;
	company?: Company;
}

export interface PurchasePayment {
	id?: number;
	supplier: number;
	supplier_name?: string;
	invoice?: number;
	debit_note?: number;
	debit_note_number?: string;
	payment_date?: string;
	payment_mode: 'cash' | 'bank' | 'debit_note';
	amount: number;
	tds_amount: number;
	reference_number?: string;
	remarks?: string;
}

export interface DebitNoteMinimal {
	id: number;
	debit_note_number: string;
	date: string;
	grand_total: number;
	available_amount: number;
}

export interface Tax {
	id: number;
	name: string;
	tax_type: string;
	rate: number;
}

export interface GRNItem {
	id: number; // GRN Item ID
	item_id: number; // Corresponding PurchaseOrderItem ID
	product_id: number;
	product_name: string;
	uom_id: number;
	uom_name: string;
	ordered_qty: number;
	received_qty: number;
	pending_qty: number; // remaining qty to receive
	product_detail?: {
		id: string;
		name: string;
	};
	uom_detail?: {
		id: string;
		name: string;
	};
	quantity_received?: number;
}

export interface GRNCharge {
	id: number;
	name: string;
	charge_type: 'fixed' | 'percentage';
	rate: number;
	amount: number;
	taxable: boolean;
}

export interface GRN {
	id: number;
	grn_number: string;
	purchase_order_id: number;
	purchase_order_detail?: {
		id: number;
		order_number: string;
		status: string;
	};
	supplier_id: number;
	supplier?: number;
	warehouse?: number;
	purchase_order?: number;
	supplier_detail: {
		id: number;
		name: string;
	};
	grn_date: string; // ISO string
	status: 'draft' | 'received' | 'approved' | 'cancelled' | 'invoiced';
	total_items: number; // total items in PO
	received_items_count: number; // how many items received in this GRN
	items: GRNItem[];
	charges?: GRNCharge[];
	remarks?: string;
	created_by?: {
		id: number;
		username: string;
	};
	created_at?: string;
	updated_at?: string;
	received_date?: string;
	total_ordered?: number;
	total_received?: number;
	approved_by_name?: string;
	approved_at?: string;
	attachments?: Attachment[]; // 👈 add this
}

export interface GRNFilters {
	page?: number;
	page_size?: number;
	status?: string;
	supplier?: number;
	purchase_order?: number | string;
	from_date?: string;
	to_date?: string;
	item?: number;
}

export interface DeliveryScheduleSummary {
	id: number;
	expected_date: string;
	quantity: string;
	uom_name: string;
	remarks?: string;
	po_id: number;
	po_number: string;
	po_status: string;
	supplier_name: string;
	product_name: string;
}

export interface StockReceivedInvoiced {
	po_number: string;
	product_id: number;
	product_name: string;
	uom: string;
	ordered_quantity: string;
	received_quantity: string;
	invoiced_quantity: string;
	pending_grn: string;
	pending_invoice: string;
}

// --------------------------
// Purchase Return
// --------------------------
export interface PurchaseReturnItem {
	id?: number;
	product: number;
	product_detail?: Product;
	product_name?: string;
	uom_name?: string;
	grn_item?: number;
	quantity: number;
	uom: number;
	uom_detail?: { id: number; name: string };
	rate: number;
	amount?: number;
}

export interface PurchaseReturn {
	id?: number;
	return_number?: string;
	supplier: number;
	supplier_detail?: Supplier;
	supplier_name?: string;
	grn?: number;
	grn_number?: string;
	invoice?: number;
	invoice_number?: string;
	warehouse?: number;
	warehouse_name?: string;
	return_date: string;
	reason?: string;
	status?: 'draft' | 'confirmed' | 'cancelled';
	remarks?: string;
	total_amount?: number;
	items: PurchaseReturnItem[];
	confirmed_by_name?: string;
	confirmed_at?: string;
	created_at?: string;
	updated_at?: string;
}

export interface PurchaseReturnFilters {
	page?: number;
	page_size?: number;
	status?: string;
	supplier?: number;
	from_date?: string;
	to_date?: string;
	search?: string;
}

// --------------------------
// Debit Note
// --------------------------
export interface DebitNoteCharge {
	id?: number;
	name: string;
	charge_type: 'addition' | 'deduction';
	calculation_type: 'fixed' | 'percentage';
	rate: number;
	amount?: number;
	taxable: boolean;
	taxes?: number[];
	tax_amount?: number;
	total_amount?: number;
}

export interface DebitNoteItem {
	id?: number;
	product?: number;
	product_detail?: Product;
	product_name?: string;
	description?: string;
	quantity: number;
	uom?: number;
	uom_detail?: { id: number; name: string };
	uom_name?: string;
	rate: number;
	amount?: number;
	taxes?: number[];
	taxes_detail?: Tax[];
	tax_amount?: number;
}

export interface DebitNote {
	id?: number;
	debit_note_number?: string;
	supplier: number;
	supplier_detail?: Supplier;
	supplier_name?: string;
	purchase_return?: number;
	purchase_return_number?: string;
	invoice?: number;
	invoice_number?: string;
	date: string;
	reason?: string;
	status?: 'draft' | 'approved' | 'cancelled';
	debit_note_type?: 'standard' | 'price_adjustment';
	remarks?: string;
	total_amount?: number;
	tax_amount?: number;
	charges_total?: number;
	grand_total?: number;
	items: DebitNoteItem[];
	charges?: DebitNoteCharge[];
	approved_by_name?: string;
	approved_at?: string;
	created_at?: string;
	updated_at?: string;
}

export interface DebitNoteFilters {
	page?: number;
	page_size?: number;
	status?: string;
	supplier?: number;
	from_date?: string;
	to_date?: string;
	search?: string;
}

// --------------------------
// Purchase Return Report
// --------------------------
export interface PurchaseReturnReport {
	return_number: string;
	supplier_name: string;
	grn_number: string;
	invoice_number: string;
	return_date: string;
	status: string;
	reason: string;
	total_items: number;
	total_quantity: string;
	total_amount: string;
	confirmed_by: string;
	confirmed_at: string | null;
}

export interface PurchaseReturnReportFilters {
	from_date?: string;
	to_date?: string;
	supplier?: number;
	status?: string;
	grn?: string;
	item?: number;
	search?: string;
}

// --------------------------
// Debit Note Report
// --------------------------
export interface DebitNoteReport {
	debit_note_number: string;
	supplier_name: string;
	purchase_return_number: string;
	invoice_number: string;
	date: string;
	status: string;
	reason: string;
	total_amount: string;
	tax_amount: string;
	grand_total: string;
	approved_by: string;
	approved_at: string | null;
}

export interface DebitNoteReportFilters {
	from_date?: string;
	to_date?: string;
	supplier?: number;
	status?: string;
	purchase_return?: string;
	item?: number;
	search?: string;
}


export interface AutoPOSummaryEntry {
	po_count: number;
	item_count: number;
	total_value: string;
}

export interface AutoPODashboardSummary {
	pending: AutoPOSummaryEntry;
	approved: AutoPOSummaryEntry;
}

export interface PurchaseInvoiceDashboardSummary {
	status_counts: {
		draft: number;
		verified: number;
		approved: number;
		rejected: number;
		cancelled: number;
	};
	total: number;
	payment_status_counts: {
		unpaid: number;
		partially_paid: number;
		paid: number;
	};
}
