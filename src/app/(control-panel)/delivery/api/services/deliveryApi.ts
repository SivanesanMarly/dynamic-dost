import { api } from '@/utils/api';
import type {
	PackingBox, PackingBoxItem, PackingBoxMinimal,
	CustomerDeliveryChallan, JobWorkChallan, JobWorkReceipt,
	PaginatedResponse, DeliveryDashboardSummary, SalesPipelineSummary,
	InventoryBrowseItem, CreditCheckResult,
} from '../types';

const BASE = 'delivery';

export const deliveryApi = {
	// ─── Packing Boxes ───────────────────────────────────────────────
	getPackingBoxes: (params?: Record<string, string>): Promise<PaginatedResponse<PackingBox>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/packing-boxes/?${q}`).json();
	},

	getPackingBoxesMinimal: (params?: Record<string, string>): Promise<PackingBoxMinimal[]> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/packing-boxes/minimal/?${q}`).json();
	},

	getPackingBox: (id: number): Promise<PackingBox> =>
		api.get(`${BASE}/packing-boxes/${id}/`).json(),

	createPackingBox: (data: Partial<PackingBox>): Promise<PackingBox> =>
		api.post(`${BASE}/packing-boxes/`, { json: data }).json(),

	updatePackingBox: (id: number, data: Partial<PackingBox>): Promise<PackingBox> =>
		api.put(`${BASE}/packing-boxes/${id}/`, { json: data }).json(),

	deletePackingBox: (id: number): Promise<void> =>
		api.delete(`${BASE}/packing-boxes/${id}/`).json(),

	packBox: (id: number): Promise<PackingBox> =>
		api.post(`${BASE}/packing-boxes/${id}/pack/`).json(),

	getBoxItems: (boxId: number): Promise<PackingBoxItem[]> =>
		api.get(`${BASE}/packing-boxes/${boxId}/items/`).json(),

	// ─── Customer Delivery Challan ───────────────────────────────────
	getCustomerDCPage: (params?: Record<string, string>): Promise<PaginatedResponse<CustomerDeliveryChallan>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/customer-dc/?${q}`).json();
	},

	getCustomerDC: (id: number): Promise<CustomerDeliveryChallan> =>
		api.get(`${BASE}/customer-dc/${id}/`).json(),

	createCustomerDC: (data: Partial<CustomerDeliveryChallan>): Promise<CustomerDeliveryChallan> =>
		api.post(`${BASE}/customer-dc/`, { json: data }).json(),

	updateCustomerDC: (id: number, data: Partial<CustomerDeliveryChallan>): Promise<CustomerDeliveryChallan> =>
		api.put(`${BASE}/customer-dc/${id}/`, { json: data }).json(),

	deleteCustomerDC: (id: number): Promise<void> =>
		api.delete(`${BASE}/customer-dc/${id}/`).json(),

	bulkDispatchCDCs: (ids: number[]): Promise<CustomerDeliveryChallan[]> =>
		api.post(`${BASE}/customer-dc/bulk-dispatch/`, { json: { ids } }).json(),

	confirmCDC: (id: number): Promise<CustomerDeliveryChallan> =>
		api.post(`${BASE}/customer-dc/${id}/confirm/`).json(),

	dispatchCDC: (id: number): Promise<CustomerDeliveryChallan> =>
		api.post(`${BASE}/customer-dc/${id}/dispatch/`).json(),

	markDeliveredCDC: (id: number): Promise<CustomerDeliveryChallan> =>
		api.post(`${BASE}/customer-dc/${id}/mark-delivered/`).json(),

	cancelCDC: (id: number): Promise<CustomerDeliveryChallan> =>
		api.post(`${BASE}/customer-dc/${id}/cancel/`).json(),

	convertToInvoice: (id: number): Promise<unknown> =>
		api.post(`${BASE}/customer-dc/${id}/convert-to-invoice/`).json(),

	// ─── Job Work Challan ─────────────────────────────────────────────
	getJobWorkDCPage: (params?: Record<string, string>): Promise<PaginatedResponse<JobWorkChallan>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/job-work-dc/?${q}`).json();
	},

	getJobWorkDC: (id: number): Promise<JobWorkChallan> =>
		api.get(`${BASE}/job-work-dc/${id}/`).json(),

	createJobWorkDC: (data: Partial<JobWorkChallan>): Promise<JobWorkChallan> =>
		api.post(`${BASE}/job-work-dc/`, { json: data }).json(),

	updateJobWorkDC: (id: number, data: Partial<JobWorkChallan>): Promise<JobWorkChallan> =>
		api.put(`${BASE}/job-work-dc/${id}/`, { json: data }).json(),

	deleteJobWorkDC: (id: number): Promise<void> =>
		api.delete(`${BASE}/job-work-dc/${id}/`).json(),

	sendJWC: (id: number): Promise<JobWorkChallan> =>
		api.post(`${BASE}/job-work-dc/${id}/send/`).json(),

	cancelJWC: (id: number): Promise<JobWorkChallan> =>
		api.post(`${BASE}/job-work-dc/${id}/cancel/`).json(),

	// ─── Job Work Receipts ────────────────────────────────────────────
	getJobWorkReceipts: (challanId: number): Promise<PaginatedResponse<JobWorkReceipt>> =>
		api.get(`${BASE}/job-work-receipts/?challan=${challanId}`).json(),

	createJobWorkReceipt: (data: Partial<JobWorkReceipt>): Promise<JobWorkReceipt> =>
		api.post(`${BASE}/job-work-receipts/`, { json: data }).json(),

	// ─── Stock Availability ───────────────────────────────────────────
	getStockAvailability: (params: { warehouse: number | string; product: number | string; uom: number | string }): Promise<{ available: string; uom_code: string }> => {
		const q = new URLSearchParams({ warehouse: String(params.warehouse), product: String(params.product), uom: String(params.uom) });
		return api.get(`${BASE}/stock-availability/?${q}`).json();
	},

	getStockAvailabilityAll: (params: { warehouse: number | string; product: number | string }): Promise<Array<{ uom_id: number; uom_code: string; available: string }>> => {
		const q = new URLSearchParams({ warehouse: String(params.warehouse), product: String(params.product) });
		return api.get(`${BASE}/stock-availability-all/?${q}`).json();
	},

	saveAsDelivery: (data: Partial<CustomerDeliveryChallan>): Promise<CustomerDeliveryChallan> =>
		api.post(`${BASE}/customer-dc/save-as-delivery/`, { json: data }).json(),

	// ─── Inventory Browse ─────────────────────────────────────────────
	getInventoryBrowse: (params?: Record<string, string>): Promise<PaginatedResponse<InventoryBrowseItem>> => {
		const q = new URLSearchParams(params);
		return api.get(`${BASE}/inventory-browse/?${q}`).json();
	},

	// ─── Credit Check ─────────────────────────────────────────────────
	checkCreditLimit: (customerId: number, amount: number): Promise<CreditCheckResult> => {
		const q = new URLSearchParams({ customer: String(customerId), amount: String(amount) });
		return api.get(`${BASE}/credit-check/?${q}`).json();
	},

	// ─── Dashboard Summary ────────────────────────────────────────────
	getDashboardSummary: (): Promise<DeliveryDashboardSummary> =>
		api.get(`${BASE}/dashboard-summary/`).json(),

	getPipelineSummary: (): Promise<SalesPipelineSummary> =>
		api.get(`${BASE}/pipeline-summary/`).json(),
};
