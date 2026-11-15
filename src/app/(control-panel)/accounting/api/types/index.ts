export type TaxType = 'igst' | 'cgst' | 'sgst' | 'vat' | 'cess' | 'other';

export interface Tax {
	id: number;
	name: string;
	tax_type: TaxType;
	rate: number;
	is_compound: boolean;
	active: boolean;
}

export interface PaymentEntry {
	id: string;
}

export interface SupplierOutstanding {
	supplier_id: number;
	supplier_name: string;
	debit_total: string;
	credit_total: string;
	debit_note_total: string;
	outstanding: string;
}

export interface Invoice {
	invoice_number: string;
	invoice_date: string;
	due_date: string;
	outstanding_amount: number;
	aging_bucket: string;
}

export interface SupplierAging {
	supplier_name: string;
	total_outstanding: number;
	'0-30 days': number;
	'31-60 days': number;
	'61-90 days': number;
	'90+ days': number;
	invoices: Invoice[];
}

export interface AgingReportFilters {
	from_date?: string;
	to_date?: string;
	supplier?: string;
}

export interface DueBill {
    supplier_name: string;
    supplier_invoice_number: string;
    supplier_invoice_date: string; // ISO date string
    amount: number;
    due_amount?: number;
    due_date: string; // ISO date string
    company_po_number?: string | null;
    email: string;
}

export interface DueBillsReportFilters {
    from_date?: string;
    to_date?: string;
    supplier?: number;
    po_number?: string;
    period?: 'weekly' | 'monthly';
}

export interface FinancialYear {
	id: number;
	name: string;
	start_date: string;
	end_date: string;
	is_current: boolean;
	is_closed: boolean;
	closed_at: string | null;
	closed_by: number | null;
	created_at: string;
	updated_at: string;
}

export interface CreateFinancialYearData {
	name: string;
	start_date: string;
	end_date: string;
}
