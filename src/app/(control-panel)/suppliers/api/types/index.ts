// src/types/suppliers.ts

// ----------------------------
// Supplier Contact
// ----------------------------
export interface SupplierContact {
	id?: string;
	supplier?: number; // Supplier ID
	name: string;
	designation?: string;
	email?: string;
	phone: string;
	is_primary?: boolean;
	created_at?: string;
	updated_at?: string;
}

// ----------------------------
// Supplier Ledger Entry
// ----------------------------
export interface SupplierLedgerEntry {
	id?: number;
	ledger: number; // Ledger ID
	supplier_id?: number; // Optional for create
	entry_type: 'invoice' | 'payment' | 'credit_note' | 'debit_note' | 'opening';
	entry_type_display?: string; // Human-readable
	reference_id?: number | null;
	reference_number?: string;
	entry_date: string;
	description?: string;
	debit_amount: number;
	credit_amount: number;
	created_at?: string;
	updated_at?: string;
}

// ----------------------------
// Supplier Ledger
// ----------------------------
export interface SupplierLedger {
	id: number;
	supplier: number; // Supplier ID
	opening_balance: number;
	current_balance?: number;
	entries?: SupplierLedgerEntry[];
	created_at?: string;
	updated_at?: string;
}

export interface SupplierAddress {
  id?: number; // optional if creating a new address
  supplier_id?: number; // link to supplier
  address_type: 'billing' | 'shipping';
  name: string;           // company name / contact name
  address_line1: string;
  address_line2?: string; // optional
  city: string;
  state: string;
  country: string;
  postal_code: string;
  gst_no?: string;
  is_default?: boolean;
}

// ----------------------------
// Supplier
// ----------------------------
export interface Supplier {
	id?: number;
	supplier_code: string;
	name: string;
	legal_name?: string;
	email?: string;
	phone: string;
	website?: string;
	address_line1: string;
	address_line2?: string;
	city: string;
	state: string;
	country: string;
	postal_code: string;
	is_tax_registered?: boolean;
	tax_number?: string;
	bank_name?: string;
	bank_account_number?: string;
	bank_ifsc_swift?: string;
	credit_limit?: number;
	payment_terms_days?: number;
	status?: 'active' | 'inactive' | 'blocked';
	notes?: string;

	// Relations
	contacts?: SupplierContact[];
	addresses?: SupplierAddress[];
	ledger?: SupplierLedger;

	created_at?: string;
	updated_at?: string;
}
