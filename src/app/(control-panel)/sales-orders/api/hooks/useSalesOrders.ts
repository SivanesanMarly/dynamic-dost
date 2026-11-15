import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesOrdersApi } from '../services/salesOrdersApi';
import { ProcurementPreview, SalesOrder, SalesOrderFilters } from '../types';
import { purchasesApi } from '@/app/(control-panel)/purchases/api/services/purchasesApi';

export const salesOrdersQueryKey = ['sales-orders'];
export const salesOrderQueryKey = (id: number) => ['sales-orders', id];

export const useSalesOrders = (filters: SalesOrderFilters) =>
	useQuery({
		queryKey: [...salesOrdersQueryKey, filters],
		queryFn: () => salesOrdersApi.getOrdersPage(filters),
	});

export const useSalesOrder = (id: number) =>
	useQuery<SalesOrder>({
		queryKey: salesOrderQueryKey(id),
		queryFn: () => salesOrdersApi.getOrder(id),
		enabled: id > 0,
	});

export const useCreateSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesOrdersApi.createOrder,
		onSuccess: () => qc.invalidateQueries({ queryKey: salesOrdersQueryKey }),
	});
};

export const useUpdateSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesOrdersApi.updateOrder,
		onSuccess: (_, vars) => {
			qc.invalidateQueries({ queryKey: salesOrderQueryKey(vars.id) });
			qc.invalidateQueries({ queryKey: salesOrdersQueryKey });
		},
	});
};

export const useDeleteSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesOrdersApi.deleteOrder,
		onSuccess: () => qc.invalidateQueries({ queryKey: salesOrdersQueryKey }),
	});
};

const useTransition = (fn: (id: number, data?: any) => Promise<SalesOrder>) => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: fn,
		onSuccess: (order) => {
			qc.invalidateQueries({ queryKey: salesOrderQueryKey(order.id!) });
			qc.invalidateQueries({ queryKey: salesOrdersQueryKey });
		},
	});
};

export const useSubmitForApproval = () =>
	useTransition(salesOrdersApi.submitForApproval);

export const useApproveSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: { approval_remarks?: string } }) =>
			salesOrdersApi.approve(id, data),
		onSuccess: (order) => {
			qc.invalidateQueries({ queryKey: salesOrderQueryKey(order.id!) });
			qc.invalidateQueries({ queryKey: salesOrdersQueryKey });
		},
	});
};

export const useRejectSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: { rejection_reason: string } }) =>
			salesOrdersApi.reject(id, data),
		onSuccess: (order) => {
			qc.invalidateQueries({ queryKey: salesOrderQueryKey(order.id!) });
			qc.invalidateQueries({ queryKey: salesOrdersQueryKey });
		},
	});
};

export const useMarkProcessing = () =>
	useTransition(salesOrdersApi.markProcessing);

export const useMarkDispatched = () =>
	useTransition(salesOrdersApi.markDispatched);

export const useMarkCompleted = () =>
	useTransition(salesOrdersApi.markCompleted);

export const useCancelSalesOrder = () =>
	useTransition(salesOrdersApi.cancel);

export const useProcurementPreview = (id: number) =>
	useQuery<ProcurementPreview>({
		queryKey: ['sales-orders', id, 'procurement-preview'],
		queryFn: () => salesOrdersApi.getProcurementPreview(id),
		enabled: id > 0,
	});

export const useGenerateProcurement = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesOrdersApi.generateProcurement,
		onSuccess: (_, id) => {
			qc.invalidateQueries({ queryKey: salesOrdersQueryKey });
			// Refresh warehouse stock report so SO Reserved qty updates immediately
			qc.invalidateQueries({ queryKey: ['reports', 'wh-stock'] });
			// Refresh the preview so the page reflects already_generated=true
			qc.invalidateQueries({ queryKey: ['sales-orders', id, 'procurement-preview'] });
		},
	});
};

export const useBulkCancelSalesOrders = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesOrdersApi.bulkCancel,
		onSuccess: () => qc.invalidateQueries({ queryKey: salesOrdersQueryKey }),
	});
};

export const useSendProformaEmail = () =>
	useMutation({
		mutationFn: ({ id, emails, cc, note }: { id: number; emails: string[]; cc?: string[]; note?: string }) =>
			salesOrdersApi.sendProformaEmail(id, emails, cc, note),
	});

export const useSOCreatePOPreview = (id: number) =>
	useQuery({
		queryKey: ['sales-orders', id, 'create-po-preview'],
		queryFn: () => purchasesApi.previewFromSalesOrder(id),
		enabled: id > 0,
	});

export const useCreatePOFromSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (soId: number) => purchasesApi.createFromSalesOrder(soId),
		onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase-orders'] }),
	});
};
