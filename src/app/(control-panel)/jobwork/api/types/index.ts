export type Decimal = string | number;

export interface JobWorkCategory {
	id?: number;
	name: string;
	code: string;
	sequence: number;
	description?: string;
	is_active: boolean;
	type_count?: number;
	created_at?: string;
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
	created_at?: string;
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
	warehouse?: number | null;
	warehouse_code?: string | null;
	warehouse_name?: string | null;
	categories: number[];
	category_names?: string[];
	remarks?: string;
	is_active: boolean;
	created_at?: string;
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
	created_at?: string;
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
	created_at?: string;
}

export interface JobWorkMemberRef {
	id: number;
	username: string;
	name: string;
	email?: string;
}

export interface JobWorkCompanyMember extends JobWorkMemberRef {
	is_superuser?: boolean;
	roles?: string[];
}

/* ───────────────────────── Phase 2 ───────────────────────── */
export type JobWorkMode = 'external' | 'internal';
export type StageStatus = 'locked' | 'ready' | 'in_progress' | 'completed' | 'skipped';
export type OrderStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type WarehouseStatus = 'pending' | 'material_ready' | 'dispatched' | 'partial_received' | 'received';
export type ManagerStatus = 'not_started' | 'assigned' | 'in_progress' | 'qc_pending' | 'completed' | 'on_hold';
export type DeliveryMode = 'partial' | 'full';
export type SkipReasonType = 'not_required' | 'already_finished' | 'other';
export type StockStatus = 'fully_planned' | 'in_stock' | 'partial' | 'needs_job_work';
export type AllocationRole = 'admin' | 'warehouse' | 'manager' | 'member';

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
	assigned_total?: Decimal;
	received_total?: Decimal;
	available_from_prev_stage?: number;
	ready_to_start_qty?: number;
	prev_stage_name?: string | null;
	has_job_sheet?: boolean;
	assignments?: JobWorkAssignment[];
	job_sheet?: JobWorkJobSheet | null;
	start_date: string | null;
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

export interface JobWorkDeliveryChallanRef {
	id: number;
	dc_number: string;
	dc_date: string;
	status: string;
	supplier_name: string;
	warehouse_name: string;
	assignment: number | null;
	worker_name: string | null;
}

export interface JobWorkMigratedOrderRef {
	id: number;
	order_number: string;
	job_work_mode: JobWorkMode;
	job_work_mode_display: string;
	qty_for_job_work: Decimal;
	uom_code: string;
	status: OrderStatus;
	status_display: string;
}

export interface MigrateJobWorkModeInput {
	target_mode: JobWorkMode;
	migration_type: 'switch' | 'split';
	migrate_qty?: string | number | null;
	warehouse?: number | null;
	department?: number | null;
	reason?: string;
}

export interface MigrateJobWorkModeResult {
	order: JobWorkOrder;
	migrated_order: JobWorkOrder | null;
	migration_type: 'switch' | 'split';
}

export interface JobWorkAssignedWorkerRef {
	assignment_id: number;
	worker_id: number;
	worker_code: string;
	name: string;
	contact_person: string;
	phone: string;
	address: string;
	city: string;
	gst_number: string;
	stage_name: string;
	job_type_name: string;
	assigned_qty: number;
	rate: number;
	estimated_cost: number;
	status: string;
}

export interface JobWorkOrder {
	id: number;
	order_number: string;
	job_work_mode: JobWorkMode;
	job_work_mode_display: string;
	warehouse?: number | null;
	warehouse_name?: string | null;
	warehouse_code?: string | null;
	warehouse_location?: string;
	warehouse_address?: string;
	warehouse_phone?: string;
	warehouse_contact_person?: string;
	warehouse_type?: 'internal' | 'external' | 'both' | null;
	warehouse_type_display?: string | null;
	department: number | null;
	department_name: string | null;
	assigned_workers_detail?: JobWorkAssignedWorkerRef[];
	order_date: string;
	sales_order: number | null;
	sales_order_number: string | null;
	sales_order_status: string | null;
	customer_name: string;
	customer_po_ref: string;
	sales_order_item: number | null;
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
	assigned_members: number[];
	assigned_members_detail: JobWorkMemberRef[];
	warehouse_members: number[];
	warehouse_members_detail: JobWorkMemberRef[];
	manager_members: number[];
	manager_members_detail: JobWorkMemberRef[];
	warehouse_status: WarehouseStatus;
	warehouse_status_display: string;
	warehouse_status_note: string;
	warehouse_updated_by_name: string | null;
	warehouse_updated_at: string | null;
	manager_status: ManagerStatus;
	manager_status_display: string;
	manager_status_note: string;
	manager_updated_by_name: string | null;
	manager_updated_at: string | null;
	is_forced_order: boolean;
	force_reason: string;
	forced_by_name: string | null;
	forced_at: string | null;
	is_highlighted?: boolean;
	highlight_note?: string;
	migrated_from_order: number | null;
	migrated_from_order_number: string | null;
	migrated_from_mode: JobWorkMode | '';
	migrated_from_mode_display: string | null;
	migrated_at: string | null;
	migrated_by_name: string | null;
	migration_reason: string;
	migrated_orders: JobWorkMigratedOrderRef[];
	my_allocation_roles: AllocationRole[];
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
	delivery_challans?: JobWorkDeliveryChallanRef[];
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
	start_date?: string | null;
	due_date?: string | null;
	notes?: string;
	skip?: boolean;
	skip_reason_type?: SkipReasonType | '';
	skip_reason?: string;
}

export interface CreateJobWorkOrderInput {
	job_work_mode?: JobWorkMode;
	warehouse?: number | null;
	department?: number | null;
	sales_order_item?: number | null;
	product?: number | null;
	uom?: number | null;
	qty_from_stock: Decimal;
	qty_for_job_work: Decimal;
	delivery_mode: DeliveryMode;
	order_date?: string | null;
	due_date?: string | null;
	assigned_members?: number[];
	warehouse_members?: number[];
	manager_members?: number[];
	initial_worker?: number | null;
	initial_job_type?: number | null;
	initial_rate?: Decimal | null;
	initial_assignment_notes?: string;
	force_order?: boolean;
	force_reason?: string;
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
	can_view_client_details?: boolean;
	permissions_ready: boolean;
	missing_permissions: string[];
	categories_count: number;
	access: Record<string, boolean>;
	allocation_roles?: {
		is_warehouse_member: boolean;
		is_manager_member: boolean;
		is_allocated: boolean;
		allocated_order_count: number;
	};
}

export interface JobWorkSetupResult {
	permissions_created: string[];
	categories_created: string[];
	admin_roles_updated: number;
}

/* ───────────────────────── Phases 3-7 Operational Types ───────────────────────── */
export type AssignmentStatus = 'open' | 'partial' | 'received' | 'cancelled';
export type BillStatus = 'draft' | 'approved' | 'partially_paid' | 'paid' | 'cancelled';
export type ZipEndType = 'none' | 'open_end' | 'close_end';
export type PaymentType = 'advance' | 'installment' | 'final';
export type PaymentStatus = 'posted' | 'cancelled';
export type PaymentTermStatus = 'pending' | 'partial' | 'paid';

export interface JobWorkAssignment {
	id: number;
	stage: number;
	stage_name: string;
	stage_status: StageStatus;
	order_id: number;
	order_number: string;
	customer_name: string;
	job_work_mode?: JobWorkMode;
	order_warehouse?: number | null;
	order_warehouse_name?: string | null;
	order_warehouse_code?: string | null;
	order_warehouse_type?: 'internal' | 'external' | 'both' | null;
	is_forced_order?: boolean;
	product_id: number;
	product_name: string;
	product_code: string;
	order_uom_id: number;
	order_uom_code: string;
	worker: number;
	worker_name: string;
	worker_code: string;
	worker_phone: string;
	job_type: number;
	job_type_name: string;
	job_type_code: string;
	uom_code: string;
	assigned_qty: Decimal;
	received_qty: Decimal;
	damaged_qty?: Decimal;
	missing_qty?: Decimal;
	pending_qty: Decimal;
	rate: Decimal;
	estimated_cost: Decimal;
	status: AssignmentStatus;
	assigned_date: string;
	due_date: string | null;
	notes: string;
	issues_count: number;
	issue_dcs?: { id: number; issue_number: string; issue_date: string }[];
	receipts_count: number;
	can_receive_output?: boolean;
	cancelled_at: string | null;
	cancel_reason: string;
	created_at: string;
	updated_at: string;
}

export interface JobWorkIssueLine {
	id: number;
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_code: string;
	qty: Decimal;
	shortage_qty?: Decimal;
	rolls_issued: Decimal;
	pullers_issued: Decimal;
	deduction_rate: Decimal;
}

export interface JobWorkIssue {
	id: number;
	issue_number: string;
	assignment: number;
	order_id: number;
	order_number: string;
	sales_order_number: string | null;
	product_name: string;
	stage_id: number;
	stage_name: string;
	job_type_name: string;
	worker_id: number;
	worker_name: string;
	worker_code: string;
	worker_phone: string;
	worker_address: string;
	worker_city: string;
	worker_state: string;
	worker_pincode: string;
	worker_gst: string;
	warehouse: number;
	warehouse_name: string;
	warehouse_code: string;
	issue_date: string;
	expected_return_date: string | null;
	status: string;
	transport_name: string;
	lr_number: string;
	vehicle_number: string;
	driver_name: string;
	delivery_challan: number | null;
	delivery_challan_number: string | null;
	is_forced?: boolean;
	force_reason?: string;
	forced_by_name?: string | null;
	remarks: string;
	posted_by_name: string | null;
	posted_at: string | null;
	lines: JobWorkIssueLine[];
	created_at: string;
}

export interface JobWorkReceipt {
	id: number;
	receipt_number: string;
	split_number?: number;
	assignment: number;
	order_id: number;
	order_number: string;
	stage_id: number;
	stage_name: string;
	worker_id: number;
	worker_name: string;
	worker_code: string;
	job_type_name: string;
	rate: Decimal;
	warehouse: number;
	warehouse_name: string;
	output_product: number;
	output_product_name: string;
	output_product_code: string;
	uom: number;
	uom_code: string;
	receipt_date: string;
	good_qty: Decimal;
	damaged_qty?: Decimal;
	missing_qty?: Decimal;
	waste_qty: Decimal;
	rejected_qty: Decimal;
	damage_deduction_rate?: Decimal;
	missing_deduction_rate?: Decimal;
	damage_notes?: string;
	damage_report?: string;
	damage_photo?: string | null;
	damage_photo_url?: string | null;
	yield_percent: number;
	rolls_used: Decimal;
	pullers_used: Decimal;
	gross_value: Decimal;
	shortage_deduction: Decimal;
	net_billable_value?: Decimal;
	is_billed: boolean;
	bill_number: string | null;
	remarks: string;
	received_by_name: string | null;
	created_at: string;
}

export interface JobWorkShortage {
	id: number;
	assignment: number;
	receipt: number | null;
	receipt_number: string | null;
	order_id: number;
	order_number: string;
	stage_name: string;
	worker_id: number;
	worker_name: string;
	shortage_date: string;
	material_name: string;
	issued_qty: Decimal;
	used_qty: Decimal;
	shortage_qty: Decimal;
	deduction_rate: Decimal;
	deduction_amount: Decimal;
	is_waived: boolean;
	waive_reason: string;
	waived_by_name: string | null;
	waived_at: string | null;
}

export interface JobWorkJobSheetLine {
	id: number;
	product: number;
	product_name: string;
	product_code: string;
	uom: string;
	qty_per_unit: Decimal;
	required_qty: Decimal;
}

export interface JobWorkJobSheet {
	id: number;
	stage: number;
	stage_name: string;
	stage_planned_qty: Decimal | null;
	stage_uom_code: string;
	order_id: number;
	order_number: string;
	sales_order_number: string;
	customer_name: string;
	product_name: string;
	product_code: string;
	bom: number | null;
	bom_code: string | null;
	sheet_date: string;
	zip_end_type: ZipEndType;
	zip_end_type_display: string;
	margin_inches: Decimal;
	cut_length_inches: Decimal;
	total_inches: Decimal;
	inches_per_roll: Decimal;
	rolls_required: Decimal;
	extra_percent: Decimal;
	rolls_with_extra: Decimal;
	generated_by: number | null;
	generated_by_name: string | null;
	generated_at: string;
	lines: JobWorkJobSheetLine[];
}

export interface JobWorkBillLine {
	id: number;
	assignment: number;
	receipt: number;
	receipt_number: string;
	receipt_date: string;
	order_number: string;
	stage_name: string;
	job_type_name: string;
	output_product_name: string;
	uom_code: string;
	qty: Decimal;
	damaged_qty?: Decimal;
	missing_qty?: Decimal;
	damage_notes?: string;
	rate: Decimal;
	amount: Decimal;
	deduction: Decimal;
	net: Decimal;
}

export interface JobWorkBillPaymentRef {
	id: number;
	payment_number: string;
	payment_type: PaymentType;
	payment_type_display: string;
	term_label: string;
	payment_date: string;
	amount: Decimal;
	tds_amount: Decimal;
	total_settled: Decimal;
	payment_mode: string;
	payment_reference: string;
	status: PaymentStatus;
	remarks: string;
	recorded_by_name: string | null;
}

export interface JobWorkBill {
	id: number;
	bill_number: string;
	worker: number;
	worker_name: string;
	worker_code: string;
	worker_phone: string;
	worker_address: string;
	worker_city: string;
	worker_state: string;
	worker_gst: string;
	worker_pan: string;
	worker_bank_name: string;
	worker_bank_account: string;
	worker_bank_ifsc: string;
	bill_date: string;
	gross_amount: Decimal;
	deduction_amount: Decimal;
	gst_percent: Decimal;
	gst_amount: Decimal;
	tds_percent: Decimal;
	tds_amount: Decimal;
	payable_amount: Decimal;
	paid_amount: Decimal;
	balance_amount: Decimal;
	status: BillStatus;
	status_display: string;
	approved_by_name: string | null;
	approved_at: string | null;
	paid_by_name: string | null;
	paid_at: string | null;
	payment_mode: string;
	payment_reference: string;
	payments_count: number;
	payments: JobWorkBillPaymentRef[];
	cancel_reason: string;
	remarks: string;
	created_by_name: string | null;
	created_at: string;
	lines: JobWorkBillLine[];
}

export interface JobWorkPaymentTerm {
	id: number;
	job_order: number;
	worker: number | null;
	worker_name: string | null;
	sequence: number;
	term_label: string;
	percentage: Decimal;
	planned_amount: Decimal;
	paid_amount: Decimal;
	balance_amount: Decimal;
	due_date: string | null;
	status: PaymentTermStatus;
	status_display: string;
	notes: string;
}

export interface JobWorkPayment {
	id: number;
	payment_number: string;
	job_order: number | null;
	order_number: string | null;
	bill: number | null;
	bill_number: string | null;
	payment_term: number | null;
	worker: number | null;
	worker_name: string | null;
	worker_code: string | null;
	payment_type: PaymentType;
	payment_type_display: string;
	term_label: string;
	payment_date: string;
	amount: Decimal;
	tds_amount: Decimal;
	total_settled: Decimal;
	payment_mode: string;
	payment_reference: string;
	status: PaymentStatus;
	status_display: string;
	cancel_reason: string;
	remarks: string;
	recorded_by_name: string | null;
	created_at: string;
}

export interface JobWorkPayableBreakdownRow {
	assignment_id: number;
	is_estimated_stage?: boolean;
	stage_name: string;
	worker_id: number | null;
	worker_name: string;
	worker_code: string;
	worker_phone: string;
	worker_city: string;
	job_type_name: string;
	uom_code: string;
	assigned_qty: number;
	good_qty: number;
	damaged_qty: number;
	missing_qty: number;
	rate: number;
	estimated_amount: number;
	earned_gross: number;
	deductions: number;
	earned_net: number;
	unbilled_receipts_count: number;
	status: string;
}

export interface JobWorkLinkedPO {
	id: number;
	order_number: string;
	status: string;
	status_display: string;
	order_date: string | null;
	expected_delivery: string | null;
	supplier: number | null;
	supplier_name: string;
	total_qty: number;
	total_amount: number;
	grand_total: number;
	remarks: string;
	approval_remarks: string;
	created_by_name: string | null;
	approved_by_name: string | null;
	approved_at: string | null;
}

export interface JobWorkOrderAccounts {
	order_id: number;
	order_number: string;
	job_work_mode: JobWorkMode;
	summary: {
		estimated_value: number;
		earned_gross?: number;
		earned_net_payable?: number;
		po_total?: number;
		planned_terms_total: number;
		billed_gross: number;
		shortage_deductions: number;
		gst_total: number;
		tds_total: number;
		total_billed_payable: number;
		contract_total: number;
		suggested_unit_rate?: number;
		rate_basis_label?: string;
		advance_paid: number;
		bill_installments_paid: number;
		total_paid: number;
		balance_payable: number;
		bill_balance_due: number;
		payment_progress_pct: number;
	};
	payable_breakdown?: JobWorkPayableBreakdownRow[];
	purchase_orders?: JobWorkLinkedPO[];
	purchase_order?: JobWorkLinkedPO;
	po_auto_created?: boolean;
	payment?: JobWorkPayment;
	terms: JobWorkPaymentTerm[];
	bills: JobWorkBill[];
	payments: JobWorkPayment[];
}

export interface JobWorkLedgerWorkerSummary {
	worker_id: number;
	worker_name: string;
	worker_code: string;
	phone: string;
	total_billed: number;
	bill_payments: number;
	advance_paid: number;
	total_paid: number;
	outstanding_balance: number;
	bills_count: number;
	payments_count: number;
}

export interface JobWorkLedgerEntry {
	id: string;
	record_id: number;
	bill_id?: number | null;
	entry_type: 'bill' | 'payment';
	date: string;
	ref_number: string;
	worker_id: number | null;
	worker_name: string;
	order_id?: number | null;
	order_number: string | null;
	product_name?: string;
	job_work_mode?: JobWorkMode | '';
	description: string;
	payment_mode: string;
	payment_reference: string;
	amount?: number;
	tds_amount?: number;
	credit: number;
	debit: number;
	running_balance: number;
	order_running_balance?: number;
}

export interface JobWorkLedgerWorkOrderGroup {
	order_id: number | null;
	order_number: string;
	job_work_mode: JobWorkMode | '';
	product_name: string;
	customer_name: string;
	order_date: string | null;
	due_date: string | null;
	order_status: string;
	order_status_display: string;
	workers: string[];
	total_billed: number;
	total_paid: number;
	advance_paid: number;
	balance_payable: number;
	bills_count: number;
	payments_count: number;
	entries_count: number;
	entries: JobWorkLedgerEntry[];
}

export interface JobWorkLedgerResponse {
	totals: {
		total_billed: number;
		total_paid: number;
		advance_paid: number;
		outstanding_balance: number;
	};
	workers: JobWorkLedgerWorkerSummary[];
	work_orders?: JobWorkLedgerWorkOrderGroup[];
	entries: JobWorkLedgerEntry[];
}

export interface JobWorkDashboard {
	is_admin_scope?: boolean;
	job_work_mode?: JobWorkMode | null;
	date_from?: string | null;
	date_to?: string | null;
	orders: {
		total: number;
		external?: number;
		internal?: number;
		pending: number;
		in_progress: number;
		completed: number;
		cancelled: number;
		overdue: number;
		forced?: number;
	};
	operations: {
		active_assignments: number;
		overdue_assignments: number;
		pending_receipt_qty: Decimal;
		total_good_qty: Decimal;
		total_waste_qty: Decimal;
		total_rejected_qty: Decimal;
		total_damaged_qty?: Decimal;
		total_missing_qty?: Decimal;
		overall_yield_percent: number;
		unbilled_receipts_count: number;
		draft_bills_payable: Decimal;
		approved_bills_payable: Decimal;
		paid_bills_total: Decimal;
		total_shortage_deduction: Decimal;
		linked_delivery_challans: number;
	};
	stage_pipeline: {
		category_id: number;
		category_name: string;
		category_code: string;
		sequence: number;
		ready: number;
		in_progress: number;
		completed: number;
		planned_qty: Decimal;
	}[];
	daily_trend?: {
		date: string;
		orders: number;
		issues: number;
		receipts: number;
		good_qty: number;
	}[];
	member_workload?: {
		user_id: number;
		username: string;
		name: string;
		total_orders: number;
		in_progress_orders: number;
		completed_orders: number;
		overdue_orders: number;
	}[];
	worker_scorecard: {
		worker_id: number;
		worker_name: string;
		worker_code: string;
		total_assignments: number;
		active_assignments: number;
		assigned_qty: Decimal;
		good_qty: Decimal;
		waste_qty: Decimal;
		rejected_qty: Decimal;
		pending_qty: Decimal;
		yield_percent: number;
		shortage_deduction: Decimal;
		total_billed: Decimal;
	}[];
	overdue_assignments: {
		id: number;
		order_id: number;
		order_number: string;
		stage_name: string;
		worker_name: string;
		job_type_name: string;
		assigned_qty: Decimal;
		due_date: string | null;
		days_overdue: number;
		status: AssignmentStatus;
	}[];
}

