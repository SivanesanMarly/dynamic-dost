export type ProformaInvoiceStatus = 'draft' | 'sent' | 'cancelled';
export type CustomerApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ProformaInvoiceItem {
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
	amount?: number | string;
	remarks?: string;
}

export interface ProformaInvoiceCharge {
	id?: number;
	name: string;
	charge_type: 'addition' | 'deduction';
	calculation_type: 'fixed' | 'percentage';
	rate: number | string;
	amount?: number | string;
}

export interface ProformaInvoiceTaxDetail {
	id: number;
	name: string;
	tax_type: string;
	rate: string;
}

export interface ProformaInvoice {
	id?: number;
	pi_number?: string;
	sales_order?: number | null;
	sales_order_number?: string | null;
	customer: number;
	customer_name?: string;
	customer_code?: string;
	pi_date?: string;
	valid_until?: string | null;
	status?: ProformaInvoiceStatus;
	status_display?: string;
	customer_approval_status?: CustomerApprovalStatus;
	customer_approval_status_display?: string;
	customer_approval_notes?: string;
	customer_approved_at?: string | null;
	tax_ids?: number[];
	tax_details?: ProformaInvoiceTaxDetail[];
	total_amount?: number | string;
	tax_total?: number | string;
	charges_total?: number | string;
	round_off?: number | string;
	grand_total?: number | string;
	remarks_customer?: string;
	remarks_internal?: string;
	created_by_name?: string | null;
	created_at?: string;
	updated_at?: string;
	items: ProformaInvoiceItem[];
	charges?: ProformaInvoiceCharge[];
}

export interface ProformaInvoiceFilters {
	page?: number;
	page_size?: number;
	search?: string;
	status?: ProformaInvoiceStatus;
	customer?: number;
	date_from?: string;
	date_to?: string;
}

export interface ProformaInvoicesPage {
	count: number;
	next: string | null;
	previous: string | null;
	results: ProformaInvoice[];
}
