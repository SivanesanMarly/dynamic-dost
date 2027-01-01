import { api } from '@/utils/api';
import {
	CreateJobWorkOrderInput,
	JobWorkCompanyMember,
	JobWorkOrder,
	JobWorkReservation,
	MigrateJobWorkModeInput,
	MigrateJobWorkModeResult,
	SalesOrderOption,
	SkipReasonType,
	StockCheckResult
} from '../types';

const ORDERS = 'jobwork/orders/';
const STAGES = 'jobwork/stages/';

export interface JobWorkOrderListParams {
	date_from?: string;
	date_to?: string;
	due_from?: string;
	due_to?: string;
	assigned_member?: number | string;
	status?: string;
	job_work_mode?: 'external' | 'internal' | '';
}

export const jobworkOrdersApi = {
	list: async (params?: JobWorkOrderListParams): Promise<JobWorkOrder[]> => {
		const searchParams: Record<string, string> = { page_size: '10000' };
		if (params?.date_from) searchParams.date_from = params.date_from;
		if (params?.date_to) searchParams.date_to = params.date_to;
		if (params?.due_from) searchParams.due_from = params.due_from;
		if (params?.due_to) searchParams.due_to = params.due_to;
		if (params?.assigned_member) searchParams.assigned_member = String(params.assigned_member);
		if (params?.status) searchParams.status = params.status;
		if (params?.job_work_mode) searchParams.job_work_mode = params.job_work_mode;
		const res = await api.get(ORDERS, { searchParams }).json<{ results: JobWorkOrder[] }>();
		return res.results;
	},

	get: (id: number): Promise<JobWorkOrder> => api.get(`${ORDERS}${id}/`).json(),

	/** Super admin / company admin: list active company users eligible for job work allocation. */
	companyMembers: (): Promise<JobWorkCompanyMember[]> => api.get('jobwork/members/').json(),

	/** Super admin / company admin: allocate a Job Work Order to Warehouse & Manager team members. */
	allocateMembers: (
		id: number,
		payload: { member_ids?: number[]; warehouse_member_ids?: number[]; manager_member_ids?: number[] }
	): Promise<JobWorkOrder> => api.post(`${ORDERS}${id}/allocate-members/`, { json: payload }).json(),

	/** Allocated Warehouse / Manager / Admin: update Warehouse Status or Manager Status directly. */
	updateStatus: (
		id: number,
		payload: { scope?: 'warehouse' | 'manager'; status: string; note?: string }
	): Promise<JobWorkOrder> => api.post(`${ORDERS}${id}/update-status/`, { json: payload }).json(),

	/** Mid-way migration between Internal Job Work and External Job Work (full switch or partial/half split). */
	migrateMode: (id: number, payload: MigrateJobWorkModeInput): Promise<MigrateJobWorkModeResult> =>
		api.post(`${ORDERS}${id}/migrate-mode/`, { json: payload }).json(),

	/** Request -> response: send the sales order (and optionally warehouses), get stock of every line. */
	stockCheck: (salesOrderId: number, warehouseIds: number[] = []): Promise<StockCheckResult> => {
		const params = new URLSearchParams({ sales_order: String(salesOrderId) });

		if (warehouseIds.length) params.set('warehouses', warehouseIds.join(','));

		return api.get(`${ORDERS}stock-check/?${params}`).json();
	},

	create: (data: CreateJobWorkOrderInput): Promise<JobWorkOrder> => api.post(ORDERS, { json: data }).json(),

	update: (id: number, data: Partial<CreateJobWorkOrderInput>): Promise<JobWorkOrder> =>
		api.patch(`${ORDERS}${id}/`, { json: data }).json(),

	cancel: (id: number, reason: string): Promise<JobWorkOrder> =>
		api.post(`${ORDERS}${id}/cancel/`, { json: { reason } }).json(),

	reservations: (id: number): Promise<JobWorkReservation[]> => api.get(`${ORDERS}${id}/reservations/`).json(),

	releaseReservations: (id: number, reservationIds?: number[]): Promise<JobWorkOrder> =>
		api.post(`${ORDERS}${id}/release-reservations/`, { json: { reservation_ids: reservationIds } }).json(),

	/* stage actions – each returns the whole updated order */
	updateStage: (
		stageId: number,
		data: {
			planned_qty?: string | number | null;
			uom?: number | null;
			start_date?: string | null;
			due_date?: string | null;
			notes?: string;
		}
	): Promise<JobWorkOrder> => api.patch(`${STAGES}${stageId}/`, { json: data }).json(),

	confirmStage: (
		stageId: number,
		data: { completed_qty?: string | number | null; remarks?: string }
	): Promise<JobWorkOrder> => api.post(`${STAGES}${stageId}/confirm/`, { json: data }).json(),

	reopenStage: (stageId: number, reason: string): Promise<JobWorkOrder> =>
		api.post(`${STAGES}${stageId}/reopen/`, { json: { reason } }).json(),

	skipStage: (stageId: number, skip_reason_type: SkipReasonType, skip_reason: string): Promise<JobWorkOrder> =>
		api.post(`${STAGES}${stageId}/skip/`, { json: { skip_reason_type, skip_reason } }).json(),

	unskipStage: (stageId: number): Promise<JobWorkOrder> =>
		api.post(`${STAGES}${stageId}/unskip/`, { json: {} }).json(),

	prepareExternalStage: (stageId: number, qty?: number): Promise<JobWorkOrder & { assignment_id: number }> =>
		api.post(`${STAGES}${stageId}/prepare-external/`, { json: qty ? { qty } : {} }).json(),

	toggleHighlight: (
		id: number,
		payload: { is_highlighted?: boolean; highlight_note?: string }
	): Promise<JobWorkOrder> => api.post(`${ORDERS}${id}/toggle-highlight/`, { json: payload }).json(),

	/** Approved / processing sales orders the user can pick from. */
	salesOrderOptions: async (): Promise<SalesOrderOption[]> => {
		const load = async (status: string) => {
			const res = await api
				.get('sales/sales-orders/', { searchParams: { status, page_size: '500' } })
				.json<{ results: SalesOrderOption[] }>();
			return res.results;
		};
		const [approved, processing] = await Promise.all([load('approved'), load('processing')]);

		return [...approved, ...processing];
	}
};
