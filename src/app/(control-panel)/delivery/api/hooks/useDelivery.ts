import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deliveryApi } from '../services/deliveryApi';

const QK = {
	boxes:          (p?: Record<string, string>) => ['delivery', 'boxes', p],
	boxesMinimal:   (p?: Record<string, string>) => ['delivery', 'boxes', 'minimal', p],
	box:            (id: number) => ['delivery', 'box', id],
	cdc:            (p?: Record<string, string>) => ['delivery', 'cdc', p],
	cdcDetail:      (id: number) => ['delivery', 'cdc', id],
	jwc:            (p?: Record<string, string>) => ['delivery', 'jwc', p],
	jwcDetail:      (id: number) => ['delivery', 'jwc', id],
	jwReceipts:     (challanId: number) => ['delivery', 'jw-receipts', challanId],
	stockAvail:     (w: unknown, p: unknown, u: unknown) => ['delivery', 'stock-avail', w, p, u],
	stockAvailAll:  (w: unknown, p: unknown) => ['delivery', 'stock-avail-all', w, p],
};

// ─── Packing Boxes ────────────────────────────────────────────────────────────
export function usePackingBoxes(params?: Record<string, string>) {
	return useQuery({ queryKey: QK.boxes(params), queryFn: () => deliveryApi.getPackingBoxes(params) });
}

export function usePackingBoxesMinimal(params?: Record<string, string>) {
	return useQuery({ queryKey: QK.boxesMinimal(params), queryFn: () => deliveryApi.getPackingBoxesMinimal(params) });
}

export function usePackingBox(id: number) {
	return useQuery({ queryKey: QK.box(id), queryFn: () => deliveryApi.getPackingBox(id), enabled: !!id });
}

export function useCreatePackingBox() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.createPackingBox,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'boxes'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
		},
	});
}

export function useUpdatePackingBox() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Parameters<typeof deliveryApi.updatePackingBox>[1] }) =>
			deliveryApi.updatePackingBox(id, data),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'boxes'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
		},
	});
}

export function useDeletePackingBox() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.deletePackingBox,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'boxes'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
		},
	});
}

export function usePackBox() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.packBox,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'boxes'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
		},
	});
}

// ─── Customer Delivery Challan ────────────────────────────────────────────────
export function useCustomerDCPage(params?: Record<string, string>) {
	return useQuery({ queryKey: QK.cdc(params), queryFn: () => deliveryApi.getCustomerDCPage(params) });
}

export function useCustomerDC(id: number) {
	return useQuery({ queryKey: QK.cdcDetail(id), queryFn: () => deliveryApi.getCustomerDC(id), enabled: !!id });
}

export function useCreateCustomerDC() {
	const qc = useQueryClient();
	return useMutation({ mutationFn: deliveryApi.createCustomerDC, onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] }) });
}

export function useUpdateCustomerDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Parameters<typeof deliveryApi.updateCustomerDC>[1] }) =>
			deliveryApi.updateCustomerDC(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] }),
	});
}

export function useDeleteCustomerDC() {
	const qc = useQueryClient();
	return useMutation({ mutationFn: deliveryApi.deleteCustomerDC, onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] }) });
}

export function useBulkDispatchCDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.bulkDispatchCDCs,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'pipeline'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
			qc.invalidateQueries({ queryKey: ['inventory', 'warehouse-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
		},
	});
}

export function useConfirmCDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.confirmCDC,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
		},
	});
}

export function useDispatchCDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.dispatchCDC,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'boxes'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
		},
	});
}

export function useMarkDeliveredCDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.markDeliveredCDC,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'boxes'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
		},
	});
}

export function useCancelCDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.cancelCDC,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'dashboard-summary'] });
		},
	});
}

export function useConvertToInvoice() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.convertToInvoice,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'pipeline'] });
			qc.invalidateQueries({ queryKey: ['sales', 'invoices'] });
		},
	});
}

export function useSaveAsDelivery() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.saveAsDelivery,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'pipeline'] });
			qc.invalidateQueries({ queryKey: ['inventory', 'warehouse-stock'] });
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
		},
	});
}

export function usePipelineSummary() {
	return useQuery({
		queryKey: ['delivery', 'pipeline'],
		queryFn: deliveryApi.getPipelineSummary,
		staleTime: 60_000,
		retry: false,
	});
}

// ─── Job Work Challan ─────────────────────────────────────────────────────────
export function useJobWorkDCPage(params?: Record<string, string>) {
	return useQuery({ queryKey: QK.jwc(params), queryFn: () => deliveryApi.getJobWorkDCPage(params) });
}

export function useJobWorkDC(id: number) {
	return useQuery({ queryKey: QK.jwcDetail(id), queryFn: () => deliveryApi.getJobWorkDC(id), enabled: !!id });
}

export function useCreateJobWorkDC() {
	const qc = useQueryClient();
	return useMutation({ mutationFn: deliveryApi.createJobWorkDC, onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'jwc'] }) });
}

export function useUpdateJobWorkDC() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Parameters<typeof deliveryApi.updateJobWorkDC>[1] }) =>
			deliveryApi.updateJobWorkDC(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'jwc'] }),
	});
}

export function useDeleteJobWorkDC() {
	const qc = useQueryClient();
	return useMutation({ mutationFn: deliveryApi.deleteJobWorkDC, onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'jwc'] }) });
}

export function useSendJWC() {
	const qc = useQueryClient();
	return useMutation({ mutationFn: deliveryApi.sendJWC, onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'jwc'] }) });
}

export function useCancelJWC() {
	const qc = useQueryClient();
	return useMutation({ mutationFn: deliveryApi.cancelJWC, onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery', 'jwc'] }) });
}

// ─── Job Work Receipts ────────────────────────────────────────────────────────
export function useJobWorkReceipts(challanId: number) {
	return useQuery({
		queryKey: QK.jwReceipts(challanId),
		queryFn: () => deliveryApi.getJobWorkReceipts(challanId),
		enabled: !!challanId,
	});
}

export function useCreateJobWorkReceipt() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: deliveryApi.createJobWorkReceipt,
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ['delivery', 'jwc'] });
			qc.invalidateQueries({ queryKey: ['delivery', 'jw-receipts'] });
		},
	});
}

// ─── Dashboard Summary ────────────────────────────────────────────────────────
export function useDeliveryDashboardSummary() {
	return useQuery({
		queryKey: ['delivery', 'dashboard-summary'],
		queryFn: deliveryApi.getDashboardSummary,
	});
}

// ─── Stock Availability ───────────────────────────────────────────────────────
export function useStockAvailability(
	warehouse: number | string | null | undefined,
	product: number | string | null | undefined,
	uom: number | string | null | undefined,
) {
	return useQuery({
		queryKey: QK.stockAvail(warehouse, product, uom),
		queryFn: () => deliveryApi.getStockAvailability({ warehouse: warehouse!, product: product!, uom: uom! }),
		enabled: !!(warehouse && product && uom),
	});
}

export function useStockAvailabilityAll(
	warehouse: number | string | null | undefined,
	product: number | string | null | undefined,
) {
	return useQuery({
		queryKey: QK.stockAvailAll(warehouse, product),
		queryFn: () => deliveryApi.getStockAvailabilityAll({ warehouse: warehouse!, product: product! }),
		enabled: !!(warehouse && product),
	});
}
