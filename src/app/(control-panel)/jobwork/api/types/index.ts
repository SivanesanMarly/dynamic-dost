export type Decimal = string | number;

export interface JobWorkCategory {
	id?: number;
	name: string;
	code: string;
	sequence: number;
	description?: string;
	is_active: boolean;
	type_count?: number;
}

export interface JobWorkType {
	id?: number;
	category: number;
	category_name?: string;
	category_sequence?: number;
	name: string;
	code: string;
	uom: number;
	uom_code?: string;
	default_rate: Decimal;
	description?: string;
	is_active: boolean;
}

export interface JobWorker {
	id?: number;
	worker_code?: string;
	name: string;
	contact_person?: string;
	phone: string;
	alternate_phone?: string;
	email?: string;
	address?: string;
	city?: string;
	state?: string;
	pincode?: string;
	gst_number?: string;
	pan_number?: string;
	bank_name?: string;
	bank_account_number?: string;
	bank_ifsc?: string;
	categories: number[];
	category_names?: string[];
	remarks?: string;
	is_active: boolean;
}

export interface JobWorkerRate {
	id?: number;
	worker: number;
	worker_name?: string;
	worker_code?: string;
	job_type: number;
	job_type_name?: string;
	category_name?: string;
	uom_code?: string;
	rate: Decimal;
	effective_date: string;
	expiry_date?: string | null;
	notes?: string;
	is_active: boolean;
	is_currently_active?: boolean;
}

export interface ItemRollSpec {
	id?: number;
	product: number;
	product_name?: string;
	product_code?: string;
	inches_per_roll: Decimal;
	open_end_margin_inches: Decimal;
	close_end_margin_inches: Decimal;
	extra_percent: Decimal;
	remarks?: string;
	is_active: boolean;
}

/* ───────────────────────── Phase 2 ───────────────────────── */
export type StageStatus = 'locked' | 'ready' | 'in_progress' | 'completed' | 'skipped';
export type OrderStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type DeliveryMode = 'partial' | 'full';
export type SkipReasonType = 'not_required' | 'already_finished' | 'other';
export type StockStatus = 'fully_planned' | 'in_stock' | 'partial' | 'needs_job_work';

export interface JobWorkStage {
	id: number;
	category: number;
	category_name: string;
	category_code: string;
	sequence: number;
	status: StageStatus;
	status_display: string;
	planned_qty: Decimal | null;
	uom: number | null;
	uom_code: string | null;
	completed_qty: Decimal | null;
	due_date: string | null;
	notes: string;
	started_at: string | null;
	completed_by_name: string | null;
	completed_at: string | null;
	completion_remarks: string;
	skipped_by_name: string | null;
	skipped_at: string | null;
	skip_reason_type: SkipReasonType | '';
	skip_reason_type_display: string;
	skip_reason: string;
}

export interface JobWorkLogEntry {
	id: number;
	action: string;
	message: string;
	stage: number | null;
	stage_name: string | null;
	performed_by_name: string | null;
	performed_at: string;
}

export interface JobWorkOrder {
	id: number;
	order_number: string;
	sales_order: number;
	sales_order_number: string;
	sales_order_status: string;
	customer_name: string;
	customer_po_ref: string;
	sales_order_item: number;
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_code: string;
	ordered_qty: Decimal;
	qty_from_stock: Decimal;
	qty_for_job_work: Decimal;
	stock_available_at_creation: Decimal;
	delivery_mode: DeliveryMode;
	delivery_mode_display: string;
	due_date: string | null;
	status: OrderStatus;
	status_display: string;
	remarks: string;
	stages: JobWorkStage[];
	total_stages: number;
	done_stages: number;
	current_stage: string | null;
	created_by_name: string | null;
	created_at: string;
	cancelled_by_name: string | null;
	cancelled_at: string | null;
	cancel_reason: string;
	logs?: JobWorkLogEntry[];
	released_count?: number;
}

export interface StockWarehouseRow {
	warehouse: number;
	warehouse_name: string;
	warehouse_code: string;
	quantity: Decimal;
	selected: boolean;
}

export interface StockCheckLine {
	sales_order_item: number;
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_code: string;
	ordered_qty: Decimal;
	planned_qty: Decimal;
	remaining_qty: Decimal;
	on_hand_total: Decimal;
	on_hand_selected: Decimal;
	reserved_qty: Decimal;
	available_qty: Decimal;
	warehouses: StockWarehouseRow[];
	suggested_from_stock: Decimal;
	suggested_job_work_qty: Decimal;
	stock_status: StockStatus;
	job_work_orders: {
		id: number;
		order_number: string;
		status: OrderStatus;
		qty_from_stock: Decimal;
		qty_for_job_work: Decimal;
	}[];
}

export interface StockCheckResult {
	sales_order: number;
	sales_order_number: string;
	sales_order_status: string;
	customer_name: string;
	customer_po_ref: string;
	delivery_date: string | null;
	can_create_job_work: boolean;
	lines: StockCheckLine[];
}

export interface StageInput {
	category: number;
	planned_qty?: Decimal | null;
	uom?: number | null;
	due_date?: string | null;
	notes?: string;
	skip?: boolean;
	skip_reason_type?: SkipReasonType | '';
	skip_reason?: string;
}

export interface CreateJobWorkOrderInput {
	sales_order_item: number;
	qty_from_stock: Decimal;
	qty_for_job_work: Decimal;
	delivery_mode: DeliveryMode;
	due_date?: string | null;
	remarks?: string;
	stages: StageInput[];
}

export interface JobWorkReservation {
	id: number;
	product: number;
	product_name: string;
	product_code: string;
	uom_code: string;
	reserved_qty: Decimal;
	is_released: boolean;
	released_at: string | null;
	notes: string;
}

export interface SalesOrderOption {
	id: number;
	order_number: string;
	customer_name: string;
	customer_po_ref: string;
	status: string;
	delivery_date: string | null;
}

/* ───────────────────────── Setup / status ───────────────────────── */
export interface JobWorkStatus {
	is_admin: boolean;
	permissions_ready: boolean;
	missing_permissions: string[];
	categories_count: number;
	access: Record<string, boolean>;
}

export interface JobWorkSetupResult {
	permissions_created: string[];
	categories_created: string[];
	admin_roles_updated: number;
}

export interface JobWorkAssignment { id: number; stage: number; worker: number; worker_name: string; job_type: number; job_type_name: string; assigned_qty: Decimal; received_qty: Decimal; rate: Decimal; status: string; due_date: string | null; notes: string; }
export interface JobWorkIssue { id: number; issue_number: string; assignment: number; warehouse: number; issue_date: string; status: string; remarks: string; }
export interface JobWorkReceipt { id: number; receipt_number: string; assignment: number; warehouse: number; output_product: number; uom: number; receipt_date: string; good_qty: Decimal; waste_qty: Decimal; rejected_qty: Decimal; rolls_used: Decimal; pullers_used: Decimal; remarks: string; }
export interface JobWorkShortage { id: number; assignment: number; receipt: number | null; material_name: string; issued_qty: Decimal; used_qty: Decimal; shortage_qty: Decimal; deduction_rate: Decimal; deduction_amount: Decimal; }
export interface JobWorkBill { id: number; bill_number: string; worker: number; bill_date: string; gross_amount: Decimal; deduction_amount: Decimal; payable_amount: Decimal; status: string; remarks: string; }
