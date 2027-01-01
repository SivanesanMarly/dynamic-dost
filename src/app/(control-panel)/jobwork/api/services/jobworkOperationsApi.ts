import api from '@/utils/api';
import type {
	JobWorkAssignment,
	JobWorkBill,
	JobWorkDashboard,
	JobWorkIssue,
	JobWorkJobSheet,
	JobWorkLedgerResponse,
	JobWorkOrderAccounts,
	JobWorkPayment,
	JobWorkReceipt,
	JobWorkShortage,
	PaymentType,
	ZipEndType
} from '../types';

type Resource = 'assignments' | 'issues' | 'receipts' | 'shortages' | 'sheets' | 'bills' | 'payments';
type QueryParams = Record<string, string | number | boolean | undefined | null>;

const url = (resource: Resource) => `jobwork/operations/${resource}/`;

function cleanParams(params?: QueryParams): Record<string, string> | undefined {
	if (!params) return undefined;
	const out: Record<string, string> = {};
	Object.entries(params).forEach(([k, v]) => {
		if (v !== undefined && v !== null && v !== '') {
			out[k] = String(v);
		}
	});
	return Object.keys(out).length ? out : undefined;
}

export interface CreateAssignmentPayload {
	stage: number;
	worker: number;
	job_type: number;
	assigned_qty: string | number;
	rate?: string | number | null;
	assigned_date?: string | null;
	due_date?: string | null;
	notes?: string;
}

export interface CreateIssuePayload {
	assignment: number;
	warehouse: number;
	issue_date?: string;
	expected_return_date?: string | null;
	transport_name?: string;
	lr_number?: string;
	vehicle_number?: string;
	driver_name?: string;
	delivery_challan?: number | null;
	remarks?: string;
	force_issue?: boolean;
	force_reason?: string;
	defer_inventory_update?: boolean;
	lines: {
		product: number;
		uom: number;
		qty: string | number;
		rolls_issued?: string | number;
		pullers_issued?: string | number;
		deduction_rate?: string | number;
	}[];
}

export interface CreateReceiptPayload {
	assignment: number;
	warehouse: number;
	output_product: number;
	uom: number;
	receipt_date?: string;
	good_qty: string | number;
	damaged_qty?: string | number;
	missing_qty?: string | number;
	damage_deduction_rate?: string | number;
	missing_deduction_rate?: string | number;
	damage_notes?: string;
	damage_report?: string;
	damage_photo?: File | null;
	waste_qty?: string | number;
	rejected_qty?: string | number;
	rolls_used?: string | number;
	pullers_used?: string | number;
	remarks?: string;
}

export interface GenerateJobSheetPayload {
	stage: number;
	cut_length_inches: string | number;
	zip_end_type?: ZipEndType;
	sheet_date?: string | null;
}

export interface CreateBillPayload {
	worker: number;
	receipt_ids: number[];
	bill_date?: string;
	gst_percent?: string | number;
	tds_percent?: string | number;
	remarks?: string;
}

export interface PayBillPayload {
	payment_mode: string;
	payment_reference: string;
	amount?: string | number | null;
	tds_amount?: string | number;
	payment_date?: string;
	term_label?: string;
	payment_type?: PaymentType;
	payment_term?: number | null;
	remarks?: string;
}

export interface RecordPaymentPayload {
	job_order?: number | null;
	bill?: number | null;
	worker?: number | null;
	payment_term?: number | null;
	payment_type?: PaymentType;
	term_label?: string;
	payment_date?: string;
	amount: string | number;
	tds_amount?: string | number;
	payment_mode: string;
	payment_reference?: string;
	remarks?: string;
}

export interface PaymentTermInput {
	id?: number;
	term_label: string;
	percentage: string | number;
	planned_amount: string | number;
	due_date?: string | null;
	worker?: number | null;
	notes?: string;
}

export interface RaiseJobWorkPoPayload {
	worker?: number | null;
	supplier?: number | null;
	quantity?: string | number | null;
	rate?: string | number | null;
	expected_delivery?: string | null;
	remarks?: string;
}

export interface AdminDirectPayPayload {
	worker?: number | null;
	supplier?: number | null;
	amount?: string | number | null;
	tds_amount?: string | number;
	quantity?: string | number | null;
	rate?: string | number | null;
	payment_date?: string;
	payment_mode?: string;
	payment_reference?: string;
	term_label?: string;
	remarks?: string;
}

export const jobworkOperationsApi = {
	dashboard: (params?: QueryParams): Promise<JobWorkDashboard> =>
		api.get('jobwork/dashboard/', { searchParams: cleanParams(params) }).json(),

	ledger: (params?: QueryParams): Promise<JobWorkLedgerResponse> =>
		api.get('jobwork/ledger/', { searchParams: cleanParams(params) }).json(),

	orderAccounts: (orderId: number): Promise<JobWorkOrderAccounts> =>
		api.get(`jobwork/orders/${orderId}/accounts/`).json(),

	saveOrderPaymentTerms: (orderId: number, terms: PaymentTermInput[]): Promise<JobWorkOrderAccounts> =>
		api.post(`jobwork/orders/${orderId}/payment-terms/`, { json: { terms } }).json(),

	raiseOrderPo: (orderId: number, payload: RaiseJobWorkPoPayload): Promise<JobWorkOrderAccounts> =>
		api.post(`jobwork/orders/${orderId}/raise-po/`, { json: payload }).json(),

	adminDirectPay: (orderId: number, payload: AdminDirectPayPayload): Promise<JobWorkOrderAccounts> =>
		api.post(`jobwork/orders/${orderId}/direct-pay/`, { json: payload }).json(),

	list: <T>(resource: Resource, params?: QueryParams): Promise<T[]> =>
		api.get(url(resource), { searchParams: cleanParams(params) }).json(),

	get: <T>(resource: Resource, id: number): Promise<T> => api.get(`${url(resource)}${id}/`).json(),

	create: <T>(resource: Resource, data: unknown): Promise<T> => api.post(url(resource), { json: data }).json(),

	action: <T>(resource: Resource, id: number, actionName: string, data?: unknown): Promise<T> =>
		api.post(`${url(resource)}${id}/${actionName}/`, { json: data ?? {} }).json(),

	assignments: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkAssignment>('assignments', params),
	issues: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkIssue>('issues', params),
	receipts: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkReceipt>('receipts', params),
	shortages: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkShortage>('shortages', params),
	sheets: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkJobSheet>('sheets', params),
	bills: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkBill>('bills', params),
	payments: (params?: QueryParams) => jobworkOperationsApi.list<JobWorkPayment>('payments', params),

	getIssue: (id: number) => jobworkOperationsApi.get<JobWorkIssue>('issues', id),
	getSheet: (idOrStageId: number) => jobworkOperationsApi.get<JobWorkJobSheet>('sheets', idOrStageId),
	getBill: (id: number) => jobworkOperationsApi.get<JobWorkBill>('bills', id),

	createAssignment: (data: CreateAssignmentPayload) =>
		jobworkOperationsApi.create<JobWorkAssignment>('assignments', data),
	cancelAssignment: (id: number, reason: string) =>
		jobworkOperationsApi.action<JobWorkAssignment>('assignments', id, 'cancel', { reason }),

	createIssue: (data: CreateIssuePayload) => jobworkOperationsApi.create<JobWorkIssue>('issues', data),
	createReceipt: (data: CreateReceiptPayload): Promise<JobWorkReceipt> => {
		if (data.damage_photo instanceof File) {
			const fd = new FormData();
			Object.entries(data).forEach(([k, v]) => {
				if (v === undefined || v === null) return;
				if (v instanceof File) {
					fd.append(k, v);
				} else {
					fd.append(k, String(v));
				}
			});
			return api.post(url('receipts'), { body: fd }).json();
		}
		const { damage_photo: _unused, ...jsonPayload } = data;
		return jobworkOperationsApi.create<JobWorkReceipt>('receipts', jsonPayload);
	},
	generateSheet: (data: GenerateJobSheetPayload) => jobworkOperationsApi.create<JobWorkJobSheet>('sheets', data),

	waiveShortage: (id: number, reason: string) =>
		jobworkOperationsApi.action<JobWorkShortage>('shortages', id, 'waive', { reason }),

	createBill: (data: CreateBillPayload) => jobworkOperationsApi.create<JobWorkBill>('bills', data),
	approveBill: (id: number) => jobworkOperationsApi.action<JobWorkBill>('bills', id, 'approve'),
	payBill: (id: number, payload: PayBillPayload) =>
		jobworkOperationsApi.action<JobWorkBill>('bills', id, 'pay', payload),
	cancelBill: (id: number, reason: string) =>
		jobworkOperationsApi.action<JobWorkBill>('bills', id, 'cancel', { reason }),

	recordPayment: (data: RecordPaymentPayload) => jobworkOperationsApi.create<JobWorkPayment>('payments', data),
	cancelPayment: (id: number, reason: string) =>
		jobworkOperationsApi.action<JobWorkPayment>('payments', id, 'cancel', { reason }),

	currentWorkerRate: (workerId: number, jobTypeId: number): Promise<{ rate: string; source: string; rate_id: number | null }> =>
		api
			.get('jobwork/rates/current/', {
				searchParams: { worker: String(workerId), job_type: String(jobTypeId) }
			})
			.json()
};
