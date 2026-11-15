export interface CustomerContact {
	id?: string;
	customer?: number;
	name: string;
	designation?: string;
	email?: string;
	phone: string;
	is_primary?: boolean;
}

export interface CustomerLedgerEntry {
	id?: number;
	ledger: number;
	customer_id?: number;
	entry_type: 'invoice' | 'payment' | 'credit_note' | 'debit_note' | 'opening';
	entry_type_display?: string;
	reference_id?: number | null;
	reference_number?: string;
	entry_date: string;
	description?: string;
	debit_amount: number;
	credit_amount: number;
	created_at?: string;
	updated_at?: string;
}

export interface CustomerLedger {
	id: number;
	customer: number;
	opening_balance: number;
	current_balance?: number;
	entries?: CustomerLedgerEntry[];
}

export interface CustomerAddress {
	id?: number;
	customer_id?: number;
	address_type: 'billing' | 'shipping';
	name: string;
	address_line1: string;
	address_line2?: string;
	city: string;
	state: string;
	country: string;
	postal_code: string;
	gst_no?: string;
	is_default?: boolean;
}

export interface Customer {
	id?: number;
	customer_code: string;
	name: string;
	legal_name?: string;
	email?: string;
	phone: string;
	website?: string;
	is_tax_registered?: boolean;
	tax_number?: string;
	credit_limit?: number;
	payment_terms_days?: number;
	status?: 'active' | 'inactive' | 'blocked';
	status_display?: string;
	notes?: string;
	contacts?: CustomerContact[];
	addresses?: CustomerAddress[];
	ledger?: CustomerLedger;
	created_at?: string;
	updated_at?: string;
}

export interface CustomerMinimal {
	id: number;
	name: string;
	customer_code: string;
}
