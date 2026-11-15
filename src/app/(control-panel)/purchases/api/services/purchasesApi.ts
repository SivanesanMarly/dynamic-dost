import { api } from '@/utils/api';
import {
	PurchaseOrder,
	PurchaseInvoice,
	PurchasePayment,
	Tax,
	GRN,
	StockReceivedInvoiced,
	DeliveryScheduleSummary,
	PurchaseOrdersResponse,
	PurchaseOrderFilters,
	PurchaseInvoiceFilters,
	PurchaseInvoicesResponse,
	SendPOEmailPayload,
	PurchaseReturn,
	PurchaseReturnFilters,
	DebitNote,
	DebitNoteFilters,
	DebitNoteMinimal,
	PurchaseReturnReport,
	PurchaseReturnReportFilters,
	DebitNoteReport,
	DebitNoteReportFilters,
	PurchaseInvoiceDashboardSummary,
	AutoPODashboardSummary,
	CreatePOFromSourceResult,
	CreatePOPreview,
} from '../types';
import { Supplier, SupplierLedgerEntry } from '@/app/(control-panel)/suppliers/api/types';
import { Product, UnitOfMeasure } from '@/app/(control-panel)/products/api/types';

// ----------------------------
// Purchase-related APIs
// ----------------------------

export const purchasesApi = {
	// ----------------------------
	// Purchase Orders
	// ----------------------------
	getPurchaseOrdersList: async (
		page: number,
		pageSize: number,
		filters: PurchaseOrderFilters
	): Promise<PurchaseOrdersResponse<PurchaseOrder[]>> => {
		const params: Record<string, string | number> = {
			page: page + 1,
			page_size: pageSize
		};

		if (filters.fromDate) params.from_date = filters.fromDate;

		if (filters.toDate) params.to_date = filters.toDate;

		if (filters.status) params.status = filters.status;

		if (filters.item) params.item = filters.item;

		if (filters.poNumber) params.po_number = filters.poNumber;

		if (filters.supplier) params.supplier = filters.supplier;

		if (filters.hasPendingQty) params.has_pending_qty = 'true';

		return api.get(`purchases/purchase-orders/`, { searchParams: params }).json();
	},

	getPurchaseOrder: async (purchaseOrderId: number): Promise<PurchaseOrder> => {
		return api.get(`purchases/purchase-orders/${purchaseOrderId}/`).json();
	},

	createPurchaseOrder: async (purchaseOrder: Omit<PurchaseOrder, 'id'>): Promise<PurchaseOrder> => {
		return api.post('purchases/purchase-orders/', { json: purchaseOrder }).json();
	},

	previewFromSalesOrder: (soId: number): Promise<CreatePOPreview> =>
		api.get(`sales/sales-orders/${soId}/preview-purchase-order/`).json(),

	previewFromProformaInvoice: (piId: number): Promise<CreatePOPreview> =>
		api.get(`sales/proforma-invoices/${piId}/preview-purchase-order/`).json(),

	createFromSalesOrder: (soId: number): Promise<CreatePOFromSourceResult> =>
		api.post(`sales/sales-orders/${soId}/create-purchase-order/`).json(),

	createFromProformaInvoice: (piId: number): Promise<CreatePOFromSourceResult> =>
		api.post(`sales/proforma-invoices/${piId}/create-purchase-order/`).json(),

	updatePurchaseOrder: async (purchaseOrder: PurchaseOrder): Promise<PurchaseOrder> => {
		// const formData = new FormData();

		// // Append all primitive fields
		// Object.entries(purchaseOrder).forEach(([key, value]) => {
		// 	if (value === undefined || value === null) return;

		// 	if (key === 'items') {
		// 		// Map items to only include primitive fields
		// 		const itemsPayload = value.map((item) => ({
		// 			product: item.product,
		// 			quantity: item.quantity,
		// 			uom: item.uom,
		// 			rate: item.rate
		// 		}));
		// 		formData.append('items', JSON.stringify(itemsPayload));
		// 	} else if (key === 'attachments' && Array.isArray(value)) {
		// 		// ignore attachments in PO object, handled separately
		// 		return;
		// 	} else {
		// 		formData.append(key, String(value));
		// 	}
		// });

		// // Append files
		// files?.forEach((file) => {
		// 	formData.append('uploaded_files', file);
		// });

		// console.log('formData', JSON.stringify(formData));
		return api
			.put(`purchases/purchase-orders/${purchaseOrder.id}/`, {
				// body: formData
				json: purchaseOrder
			})
			.json();
	},

	deletePurchaseOrder: async (purchaseOrderId: number): Promise<void> => {
		await api.delete(`purchases/purchase-orders/${purchaseOrderId}/`);
	},

	approvePurchaseOrder: async (purchaseOrderId: number, approvalRemarks?: string): Promise<PurchaseOrder> => {
		return api
			.post(`purchases/purchase-orders/${purchaseOrderId}/approve/`, {
				json: { approval_remarks: approvalRemarks || '' } // ✅ send as JSON body
			})
			.json();
	},

	orderPurchaseOrder: async (purchaseOrderId: number): Promise<PurchaseOrder> => {
		return api.post(`purchases/purchase-orders/${purchaseOrderId}/order/`).json();
	},

	receivePurchaseOrder: async (purchaseOrderId: number): Promise<PurchaseOrder> => {
		return api.post(`purchases/purchase-orders/${purchaseOrderId}/receive/`).json();
	},

	getPendingGRNSummary: async (): Promise<{ count: number; total_pending_qty: number }> => {
		return api.get('purchases/purchase-orders/pending-grn-summary/').json();
	},

	getUpcomingDeliverySchedules: async (days = 30): Promise<DeliveryScheduleSummary[]> => {
		return api.get(`purchases/purchase-orders/upcoming-delivery-schedules/?days=${days}`).json();
	},

	getPendingDeliverySchedules: async (): Promise<DeliveryScheduleSummary[]> => {
		return api.get('purchases/purchase-orders/pending-delivery-schedules/').json();
	},
	sendPOEmail: (data: SendPOEmailPayload) => {
		return api
			.post(`purchases/purchase-orders/${data.purchaseOrderId}/email_po/`, {
				json: { emails: data.emails, template: data.template }
			})
			.json();
	},

	// ----------------------------
	// Purchase Invoices
	// ----------------------------
	getPurchaseInvoicesList: async (
		filters?: PurchaseInvoiceFilters
	): Promise<PurchaseInvoicesResponse<PurchaseInvoice[]>> => {
		const params = new URLSearchParams();

		if (filters?.from_date) params.append('from_date', filters.from_date);

		if (filters?.to_date) params.append('to_date', filters.to_date);

		if (filters?.supplier) params.append('supplier', String(filters.supplier));

		if (filters?.purchase_order) params.append('purchase_order', filters.purchase_order);

		if (filters?.grn) params.append('grn', filters.grn);

		if (filters?.status) params.append('status', filters.status);

		if (filters?.payment_approval_status) params.append('payment_approval_status', filters.payment_approval_status);

		if (filters?.payment_status) params.append('payment_status', filters.payment_status);

		if (filters?.item) params.append('item', String(filters.item));

		if (filters?.page) params.append('page', String(filters.page + 1)); // 0-based to 1-based

		if (filters?.page_size) params.append('page_size', String(filters.page_size));

		const queryString = params.toString();
		return api.get(`purchases/purchase-invoices/${queryString ? `?${queryString}` : ''}`).json();
	},

	getPurchaseInvoice: async (invoiceId: number): Promise<PurchaseInvoice> => {
		return api.get(`purchases/purchase-invoices/${invoiceId}/`).json();
	},

	createPurchaseInvoice: async (invoice: Omit<PurchaseInvoice, 'id'>): Promise<PurchaseInvoice> => {
		return api.post('purchases/purchase-invoices/', { json: invoice }).json();
	},

	updatePurchaseInvoice: async (invoice: PurchaseInvoice): Promise<PurchaseInvoice> => {
		return api.put(`purchases/purchase-invoices/${invoice.id}/`, { json: invoice }).json();
	},

	verifyPurchaseInvoice: async (invoiceId: number, remarks: string): Promise<PurchaseInvoice> => {
		return api
			.post(`purchases/purchase-invoices/${invoiceId}/verify-invoice/`, { json: { remarks: remarks } })
			.json();
	},
	approvePurchaseInvoicePayment: async (invoiceId: number, remarks: string) => {
		return api
			.post(`purchases/purchase-invoices/${invoiceId}/approve-payment/`, {
				json: { remarks }
			})
			.json<PurchaseInvoice>();
	},

	rejectPurchaseInvoicePayment: async (invoiceId: number, remarks: string) => {
		return api
			.post(`purchases/purchase-invoices/${invoiceId}/reject-payment/`, {
				json: { remarks }
			})
			.json<PurchaseInvoice>();
	},

	reapprovePurchaseInvoicePayment: async (invoiceId: number, remarks: string) => {
		return api
			.post(`purchases/purchase-invoices/${invoiceId}/reapprove-payment/`, {
				json: { remarks }
			})
			.json<PurchaseInvoice>();
	},
	createInvoiceFromPO: async (data: {
		purchase_order_id: number;
		invoice_number: string;
		invoice_date: string;
	}): Promise<PurchaseInvoice> => {
		return api.post('purchases/purchase-invoices/from-po/', { json: data }).json();
	},

	exportPurchaseInvoices: async (params?: { invoice_ids?: number[]; from?: string; to?: string }): Promise<Blob> => {
		const searchParams = new URLSearchParams();

		if (params?.invoice_ids?.length) {
			searchParams.append('invoice_ids', params.invoice_ids.join(','));
		}

		if (params?.from && params?.to) {
			searchParams.append('from', params.from);
			searchParams.append('to', params.to);
		}

		return api
			.get(`purchases/tally-export/bulk/`, {
				searchParams
			})
			.blob(); // 🔥 important
	},

	// ----------------------------
	// Purchase Payments
	// ----------------------------
	getPurchasePaymentsList: async (filters?: {
		supplier?: number;
		date_from?: string;
		date_to?: string;
		bill_no?: string;
		page?: number;
		page_size?: number;
	}): Promise<{ results: PurchasePayment[]; count: number }> => {
		const params = new URLSearchParams();
		if (filters?.supplier) params.append('supplier', String(filters.supplier));
		if (filters?.date_from) params.append('date_from', filters.date_from);
		if (filters?.date_to) params.append('date_to', filters.date_to);
		if (filters?.bill_no) params.append('bill_no', filters.bill_no);
		if (filters?.page != null) params.append('page', String(filters.page + 1));
		if (filters?.page_size) params.append('page_size', String(filters.page_size));
		const qs = params.toString();
		return api.get(`purchases/purchase-payments/${qs ? `?${qs}` : ''}`).json();
	},

	getPurchasePayment: async (paymentId: number): Promise<PurchasePayment> => {
		return api.get(`purchases/purchase-payments/${paymentId}/`).json();
	},

	createPurchasePayment: async (payment: Omit<PurchasePayment, 'id'>): Promise<PurchasePayment> => {
		return api.post('purchases/purchase-payments/', { json: payment }).json();
	},

	getLastPaymentForInvoice: async (invoiceId: number): Promise<PurchasePayment | null> => {
		const data = await api.get('purchases/purchase-payments/', {
			searchParams: { invoice: invoiceId, page_size: 1 },
		}).json<{ results: PurchasePayment[]; count: number }>();
		return data.results[0] ?? null;
	},

	getAllPaymentsForInvoice: async (invoiceId: number): Promise<PurchasePayment[]> => {
		const data = await api.get('purchases/purchase-payments/', {
			searchParams: { invoice: invoiceId, page_size: 1000 },
		}).json<{ results: PurchasePayment[]; count: number }>();
		return data.results;
	},

	sendPaymentDetailsEmail: async (paymentId: number, emails: string[]): Promise<void> => {
		await api.post(`purchases/purchase-payments/${paymentId}/send-details/`, { json: { emails } });
	},

	// ----------------------------
	// Supplier Ledger & Balance
	// ----------------------------
	getSupplierLedger: async (supplierId: number): Promise<SupplierLedgerEntry[]> => {
		return api.get(`purchases/suppliers/${supplierId}/ledger/`).json();
	},

	getSupplierBalance: async (
		supplierId: number
	): Promise<{
		debit: number;
		credit: number;
		balance: number;
	}> => {
		return api.get(`purchases/suppliers/${supplierId}/ledger/balance/`).json();
	},

	// ----------------------------
	// Lookups (Autocomplete)
	// ----------------------------
	getSuppliersList: async (): Promise<Supplier[]> => {
		return api.get('suppliers/suppliers/').json();
	},

	getProductsList: async (): Promise<Product[]> => {
		return api.get('products/products/').json();
	},

	getUomsList: async (): Promise<UnitOfMeasure[]> => {
		return api.get('products/units-of-measure/').json();
	},

	getTaxesList: async (): Promise<Tax[]> => {
		return api.get('accounting/taxes/').json();
	},

	// -----------------------
	// GRN LIST
	// -----------------------
	getGRNsList: async (filters?: {
		page?: number;
		page_size?: number;
		status?: string;
		supplier?: number;
		purchase_order?: string | number;
		from_date?: string;
		to_date?: string;
		item?: number;
	}): Promise<{ results: GRN[]; count: number }> => {
		const params = new URLSearchParams();

		if (filters?.page) params.append('page', String(filters.page));

		if (filters?.page_size) params.append('page_size', String(filters.page_size));

		if (filters?.status) params.append('status', filters.status);

		if (filters?.supplier) params.append('supplier', String(filters.supplier));

		if (filters?.purchase_order) params.append('purchase_order', String(filters.purchase_order));

		if (filters?.from_date) params.append('from_date', filters.from_date);

		if (filters?.to_date) params.append('to_date', filters.to_date);

		if (filters?.item) params.append('item', String(filters.item));

		const queryString = params.toString();
		return api.get(`purchases/goods-receipts/${queryString ? `?${queryString}` : ''}`).json();
	},

	// -----------------------
	// SINGLE GRN
	// -----------------------
	getGRN: async (grnId: number): Promise<GRN> => {
		return api.get(`purchases/goods-receipts/${grnId}/`).json();
	},

	// -----------------------
	// CREATE GRN
	// -----------------------
	createGRN: async (grn: Omit<GRN, 'id'>): Promise<GRN> => {
		return api.post('purchases/goods-receipts/', { json: grn }).json();
	},

	// -----------------------
	// UPDATE GRN
	// -----------------------
	updateGRN: async (grn: GRN): Promise<GRN> => {
		return api.put(`purchases/grns/${grn.id}/`, { json: grn }).json();
	},
	confirmGRN: async (grn: GRN): Promise<GRN> => {
		return api.post(`purchases/goods-receipts/${grn.id}/confirm/`, { json: grn }).json();
	},
	approveGRN: async (grnId: number): Promise<{ status: string; grn_number: string }> => {
		return api.post(`purchases/goods-receipts/${grnId}/approve/`).json();
	},
	getStockReceivedInvoicedReport: async (filters?: {
		page?: number;
		page_size?: number;
		from_date?: string;
		to_date?: string;
		purchase_order?: string | number;
		supplier?: number;
		item?: number;
		grn?: string;
		status?: string;
		payment_status?: string;
		payment_approval_status?: string;
		unpaid_or_partial?: boolean;
	}): Promise<StockReceivedInvoiced[]> => {
		const params = new URLSearchParams();

		if (filters?.page) params.append('page', String(filters.page));

		if (filters?.page_size) params.append('page_size', String(filters.page_size));

		if (filters?.from_date) params.append('from_date', filters.from_date);

		if (filters?.to_date) params.append('to_date', filters.to_date);

		if (filters?.purchase_order) params.append('purchase_order', String(filters.purchase_order));

		if (filters?.supplier) params.append('supplier', String(filters.supplier));

		if (filters?.item) params.append('item', String(filters.item));

		if (filters?.grn) params.append('grn', filters.grn);

		if (filters?.status) params.append('status', filters.status);

		if (filters?.payment_status) params.append('payment_status', filters.payment_status);

		if (filters?.payment_approval_status) params.append('payment_approval_status', filters.payment_approval_status);

		if (filters?.unpaid_or_partial !== undefined)
			params.append('unpaid_or_partial', String(filters.unpaid_or_partial));

		const queryString = params.toString();

		return api.get(`purchases/reports/stock-received-invoiced/${queryString ? `?${queryString}` : ''}`).json();
	},
	deleteAttachment: async (attachmentId: string) => {
		return api.delete(`attachments/delete/${attachmentId}/`);
	},

	// ----------------------------
	// Purchase Returns
	// ----------------------------
	getPurchaseReturnsList: async (filters?: PurchaseReturnFilters): Promise<{ results: PurchaseReturn[]; count: number }> => {
		const params = new URLSearchParams();
		if (filters?.page) params.append('page', String(filters.page + 1));
		if (filters?.page_size) params.append('page_size', String(filters.page_size));
		if (filters?.status) params.append('status', filters.status);
		if (filters?.supplier) params.append('supplier', String(filters.supplier));
		if (filters?.from_date) params.append('from_date', filters.from_date);
		if (filters?.to_date) params.append('to_date', filters.to_date);
		if (filters?.search) params.append('search', filters.search);
		const qs = params.toString();
		return api.get(`purchases/purchase-returns/${qs ? `?${qs}` : ''}`).json();
	},

	getPurchaseReturn: async (id: number): Promise<PurchaseReturn> => {
		return api.get(`purchases/purchase-returns/${id}/`).json();
	},

	createPurchaseReturn: async (data: Omit<PurchaseReturn, 'id'>): Promise<PurchaseReturn> => {
		return api.post('purchases/purchase-returns/', { json: data }).json();
	},

	updatePurchaseReturn: async (data: PurchaseReturn): Promise<PurchaseReturn> => {
		return api.patch(`purchases/purchase-returns/${data.id}/`, { json: data }).json();
	},

	confirmPurchaseReturn: async (id: number): Promise<{ status: string; return_number: string }> => {
		return api.post(`purchases/purchase-returns/${id}/confirm/`).json();
	},

	cancelPurchaseReturn: async (id: number): Promise<{ status: string; return_number: string }> => {
		return api.post(`purchases/purchase-returns/${id}/cancel/`).json();
	},

	// ----------------------------
	// Debit Notes
	// ----------------------------
	getDebitNotesList: async (filters?: DebitNoteFilters): Promise<{ results: DebitNote[]; count: number }> => {
		const params = new URLSearchParams();
		if (filters?.page) params.append('page', String(filters.page + 1));
		if (filters?.page_size) params.append('page_size', String(filters.page_size));
		if (filters?.status) params.append('status', filters.status);
		if (filters?.supplier) params.append('supplier', String(filters.supplier));
		if (filters?.from_date) params.append('from_date', filters.from_date);
		if (filters?.to_date) params.append('to_date', filters.to_date);
		if (filters?.search) params.append('search', filters.search);
		const qs = params.toString();
		return api.get(`purchases/debit-notes/${qs ? `?${qs}` : ''}`).json();
	},

	getDebitNote: async (id: number): Promise<DebitNote> => {
		return api.get(`purchases/debit-notes/${id}/`).json();
	},

	createDebitNote: async (data: Omit<DebitNote, 'id'>): Promise<DebitNote> => {
		return api.post('purchases/debit-notes/', { json: data }).json();
	},

	updateDebitNote: async (data: DebitNote): Promise<DebitNote> => {
		return api.patch(`purchases/debit-notes/${data.id}/`, { json: data }).json();
	},

	approveDebitNote: async (id: number): Promise<{ status: string; debit_note_number: string }> => {
		return api.post(`purchases/debit-notes/${id}/approve/`).json();
	},

	cancelDebitNote: async (id: number): Promise<{ status: string; debit_note_number: string }> => {
		return api.post(`purchases/debit-notes/${id}/cancel/`).json();
	},

	getAvailableDebitNotes: async (supplierId: number): Promise<DebitNoteMinimal[]> => {
		return api.get(`purchases/debit-notes/available-for-payment/?supplier=${supplierId}`).json();
	},

	// ----------------------------
	// Purchase Return Report
	// ----------------------------
	getPurchaseReturnReport: async (filters?: PurchaseReturnReportFilters): Promise<PurchaseReturnReport[]> => {
		const params = new URLSearchParams();
		if (filters?.from_date) params.append('from_date', filters.from_date);
		if (filters?.to_date) params.append('to_date', filters.to_date);
		if (filters?.supplier) params.append('supplier', String(filters.supplier));
		if (filters?.status) params.append('status', filters.status);
		if (filters?.grn) params.append('grn', filters.grn);
		if (filters?.item) params.append('item', String(filters.item));
		if (filters?.search) params.append('search', filters.search);
		const qs = params.toString();
		return api.get(`purchases/reports/purchase-returns/${qs ? `?${qs}` : ''}`).json();
	},

	// ----------------------------
	// Debit Note Report
	// ----------------------------
	getDebitNoteReport: async (filters?: DebitNoteReportFilters): Promise<DebitNoteReport[]> => {
		const params = new URLSearchParams();
		if (filters?.from_date) params.append('from_date', filters.from_date);
		if (filters?.to_date) params.append('to_date', filters.to_date);
		if (filters?.supplier) params.append('supplier', String(filters.supplier));
		if (filters?.status) params.append('status', filters.status);
		if (filters?.purchase_return) params.append('purchase_return', filters.purchase_return);
		if (filters?.item) params.append('item', String(filters.item));
		if (filters?.search) params.append('search', filters.search);
		const qs = params.toString();
		return api.get(`purchases/reports/debit-notes/${qs ? `?${qs}` : ''}`).json();
	},

	// ----------------------------
	// Purchase Invoice Dashboard Summary
	// ----------------------------
	getPurchaseInvoiceDashboardSummary: (): Promise<PurchaseInvoiceDashboardSummary> =>
		api.get('purchases/dashboard-summary/').json(),

	getAutoPODashboardSummary: (): Promise<AutoPODashboardSummary> =>
		api.get('purchases/auto-po-summary/').json(),
};
