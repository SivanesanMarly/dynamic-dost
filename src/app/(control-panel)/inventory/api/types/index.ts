// inventory/api/types/index.ts

export type WarehouseType = 'internal' | 'external' | 'both';

export interface Warehouse {
	id: number;
	name: string;
	code: string;
	location: string;
	address?: string;
	phone?: string;
	contact_person?: string;
	warehouse_type?: WarehouseType;
	warehouse_type_display?: string;
	is_active: boolean;
	department_count?: number;
	created_at?: string;
	updated_at?: string;
}

export interface Department {
	id: number;
	warehouse: number;
	warehouse_name?: string;
	warehouse_code?: string;
	name: string;
	code: string;
	is_active: boolean;
	created_at?: string;
	updated_at?: string;
}

export interface EmployeeDepartmentAccess {
	id: number;
	user: number;
	username?: string;
	user_full_name?: string;
	department: number;
	department_name?: string;
	department_code?: string;
	warehouse_name?: string;
	can_view: boolean;
	can_create: boolean;
	can_edit: boolean;
	can_report: boolean;
	granted_at?: string;
}

export interface Stock {
	id: number;
	product: number;
	product_name: string;
	product_code: string;
	warehouse: number;
	warehouse_name: string;
	quantity: string;
	uom: number;
	uom_code: string;
}

export interface DepartmentStock {
	id: number;
	warehouse: number;
	warehouse_name: string;
	department: number;
	department_name: string;
	product: number;
	product_name: string;
	product_code: string;
	quantity: string;
	uom: number;
	uom_code: string;
}

export interface GRNEntry {
	id: number;
	grn_number: string;
	entry_date: string;
	warehouse: number;
	warehouse_name: string;
	department: number | null;
	department_name: string | null;
	supplier: number;
	supplier_name: string;
	product: number;
	product_name: string;
	product_code: string;
	batch_lot: string;
	qty: string;
	net_weight: string | null;
	uom: number;
	uom_code: string;
	grn_price: string | null;
	total_value: string | null;
	age_days: number;
	bucket?: string;
}

export interface StockTransferItem {
	id?: number;
	packing_box?: number | null;
	box_number?: string;
	product: number;
	product_name?: string;
	product_code?: string;
	quantity: string;
	net_weight?: string | null;
	uom: number;
	uom_code?: string;
	remarks?: string;
}

export interface StockTransfer {
	id: number;
	transfer_number: string;
	transfer_type: 'DEPT_TO_WH' | 'WH_TO_DEPT' | 'WH_TO_WH' | 'DEPT_TO_DEPT';
	delivery_mode: 'loose' | 'box';
	status: 'pending' | 'completed' | 'cancelled';
	warehouse: number;
	warehouse_name?: string;
	to_warehouse?: number | null;
	to_warehouse_name?: string | null;
	from_department: number | null;
	from_department_name?: string | null;
	to_department: number | null;
	to_department_name?: string | null;
	transfer_date: string;
	remarks: string;
	items: StockTransferItem[];
	created_at?: string;
	updated_at?: string;
}

export interface StockLedgerEntry {
	id: number;
	transaction_type: string;
	reference: string;
	product: number;
	product_name: string;
	product_code: string;
	warehouse: number;
	warehouse_name: string;
	department: number | null;
	department_name: string | null;
	quantity_in: string;
	quantity_out: string;
	unit_price: string | null;
	uom: number;
	uom_code: string;
	transaction_date: string | null;
	batch: string;
	created_at: string;
}

export interface AgingBucket {
	'0_30': number;
	'31_60': number;
	'61_90': number;
	'90_plus': number;
}

export interface AgingReport {
	summary: AgingBucket;
	count: number;
	next: string | null;
	previous: string | null;
	results: GRNEntry[];
}

export interface StockLedgerReport {
	rows: Array<StockLedgerEntry & { balance: string }>;
	closing_balance: string;
}

export interface PaginatedResponse<T> {
	count: number;
	next: string | null;
	previous: string | null;
	results: T[];
}

export interface AdvancedStockDeptRow {
	location_type: 'department' | 'warehouse';
	dept_id: number | null;
	dept_name: string | null;
	dept_code: string | null;
	warehouse_id: number | null;
	warehouse_name: string | null;
	qty: string;
	avg_price: string | null;
	value: string;
	oldest_entry_date: string | null;
	age_days: number | null;
	aging_bucket: '0_30' | '31_60' | '61_90' | '90_plus' | null;
}

export interface AdvancedStockItem {
	item_id: number;
	item_name: string;
	item_code: string;
	category: string | null;
	item_type: string | null;
	uom_code: string;
	total_qty: string;
	total_value: string;
	oldest_entry_date: string | null;
	age_days: number | null;
	aging_bucket: '0_30' | '31_60' | '61_90' | '90_plus' | null;
	aging_summary: AgingBucket;
	departments: AdvancedStockDeptRow[];
}

export interface AdvancedStockReport {
	grand_total_qty: string;
	grand_total_value: string;
	total_items: number;
	count: number;
	items: AdvancedStockItem[];
}

export interface StockOpeningItem {
	id?: number;
	product: number;
	product_name?: string;
	product_code?: string;
	quantity: string;
	unit_price?: string | null;
	uom: number;
	uom_code?: string;
}

export interface StockOpening {
	id: number;
	opening_number: string;
	status: 'draft' | 'posted';
	warehouse: number;
	warehouse_name?: string;
	department: number | null;
	department_name?: string | null;
	as_of_date: string;
	remarks: string;
	items: StockOpeningItem[];
	posted_by?: number | null;
	posted_by_name?: string | null;
	posted_at?: string | null;
	created_at?: string;
	updated_at?: string;
}

export interface LowStockItem {
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_name: string;
	uom_code: string;
	minimum_stock: string;
	current_stock: string;
	shortage: string;
}

export interface AdvancedStockFilters {
	product?: string;
	category?: string;
	product_type?: string;
	warehouse?: string;
	department?: string;
	date_from?: string;
	date_to?: string;
	age_below?: string;
	age_above?: string;
	stock_gt_zero?: '0' | '1';
	include_zero?: '0' | '1';
}
