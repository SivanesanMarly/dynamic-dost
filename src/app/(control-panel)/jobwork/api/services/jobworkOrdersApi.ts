import { api } from '@/utils/api';
import {
	CreateJobWorkOrderInput,
	JobWorkOrder,
	JobWorkReservation,
	SalesOrderOption,
	SkipReasonType,
	StockCheckResult
} from '../types';

const ORDERS = 'jobwork/orders/';
const STAGES = 'jobwork/stages/';

export const jobworkOrdersApi = {
	list: async (): Promise<JobWorkOrder[]> => {
		const res = await api.get(`${ORDERS}?page_size=10000`).json<{ results: JobWorkOrder[] }>();
		return res.results;
	},

	get: (id: number): Promise<JobWorkOrder> => api.get(`${ORDERS}${id}/`).json(),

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
		data: { planned_qty?: string | number | null; uom?: number | null; due_date?: string | null; notes?: string }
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
