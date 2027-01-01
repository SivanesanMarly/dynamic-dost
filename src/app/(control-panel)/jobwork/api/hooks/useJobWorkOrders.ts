// src/app/(control-panel)/jobwork/api/hooks/useJobWorkOrders.ts

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { jobworkOrdersApi as api, JobWorkOrderListParams } from '../services/jobworkOrdersApi';
import {
	CreateJobWorkOrderInput,
	JobWorkCompanyMember,
	JobWorkOrder,
	JobWorkReservation,
	SalesOrderOption,
	SkipReasonType,
	StockCheckResult
} from '../types';

const KEY = ['jobwork', 'orders'];

export const useJobWorkOrders = (params?: JobWorkOrderListParams) =>
	useQuery<JobWorkOrder[]>({
		queryKey: params ? [...KEY, params] : KEY,
		queryFn: () => api.list(params)
	});

export const useJobWorkOrder = (id: number) =>
	useQuery<JobWorkOrder>({ queryKey: [...KEY, id], queryFn: () => api.get(id), enabled: !!id });

export const useJobWorkCompanyMembers = (enabled = true) =>
	useQuery<JobWorkCompanyMember[]>({
		queryKey: ['jobwork', 'members'],
		queryFn: api.companyMembers,
		enabled
	});

export const useStockCheck = (salesOrderId: number | null, warehouseIds: number[]) =>
	useQuery<StockCheckResult>({
		queryKey: [...KEY, 'stock-check', salesOrderId, [...warehouseIds].sort().join(',')],
		queryFn: () => api.stockCheck(salesOrderId!, warehouseIds),
		enabled: !!salesOrderId
	});

export const useSalesOrderOptions = () =>
	useQuery<SalesOrderOption[]>({ queryKey: [...KEY, 'sales-order-options'], queryFn: api.salesOrderOptions });

export const useOrderReservations = (id: number) =>
	useQuery<JobWorkReservation[]>({
		queryKey: [...KEY, id, 'reservations'],
		queryFn: () => api.reservations(id),
		enabled: !!id
	});

/** After any change we refresh every job work query (list, detail, stock check). */
function useInvalidate() {
	const qc = useQueryClient();
	return () => qc.invalidateQueries({ queryKey: ['jobwork'] });
}

export const useCreateJobWorkOrder = () => {
	const invalidate = useInvalidate();
	return useMutation({ mutationFn: (d: CreateJobWorkOrderInput) => api.create(d), onSuccess: invalidate });
};

export const useUpdateJobWorkOrder = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Partial<CreateJobWorkOrderInput> }) => api.update(id, data),
		onSuccess: invalidate
	});
};

export const useAllocateOrderMembers = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({
			id,
			memberIds,
			warehouseMemberIds,
			managerMemberIds
		}: {
			id: number;
			memberIds?: number[];
			warehouseMemberIds?: number[];
			managerMemberIds?: number[];
		}) =>
			api.allocateMembers(id, {
				member_ids: memberIds,
				warehouse_member_ids: warehouseMemberIds,
				manager_member_ids: managerMemberIds
			}),
		onSuccess: invalidate
	});
};

export const useUpdateOrderStatus = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({
			id,
			scope,
			status,
			note
		}: {
			id: number;
			scope?: 'warehouse' | 'manager';
			status: string;
			note?: string;
		}) => api.updateStatus(id, { scope, status, note }),
		onSuccess: invalidate
	});
};

export const useMigrateJobWorkMode = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: Parameters<typeof api.migrateMode>[1] }) =>
			api.migrateMode(id, data),
		onSuccess: invalidate
	});
};

export const useCancelJobWorkOrder = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, reason }: { id: number; reason: string }) => api.cancel(id, reason),
		onSuccess: invalidate
	});
};

export const useReleaseReservations = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, ids }: { id: number; ids?: number[] }) => api.releaseReservations(id, ids),
		onSuccess: invalidate
	});
};

export const useUpdateStage = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ stageId, data }: { stageId: number; data: Parameters<typeof api.updateStage>[1] }) =>
			api.updateStage(stageId, data),
		onSuccess: invalidate
	});
};

export const useConfirmStage = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ stageId, data }: { stageId: number; data: Parameters<typeof api.confirmStage>[1] }) =>
			api.confirmStage(stageId, data),
		onSuccess: invalidate
	});
};

export const useReopenStage = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ stageId, reason }: { stageId: number; reason: string }) => api.reopenStage(stageId, reason),
		onSuccess: invalidate
	});
};

export const useSkipStage = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ stageId, type, reason }: { stageId: number; type: SkipReasonType; reason: string }) =>
			api.skipStage(stageId, type, reason),
		onSuccess: invalidate
	});
};

export const useUnskipStage = () => {
	const invalidate = useInvalidate();
	return useMutation({ mutationFn: (stageId: number) => api.unskipStage(stageId), onSuccess: invalidate });
};

export const usePrepareExternalStage = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (arg: number | { stageId: number; qty?: number }) =>
			typeof arg === 'number' ? api.prepareExternalStage(arg) : api.prepareExternalStage(arg.stageId, arg.qty),
		onSuccess: invalidate
	});
};

export const useToggleHighlightOrder = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, is_highlighted, highlight_note }: { id: number; is_highlighted?: boolean; highlight_note?: string }) =>
			api.toggleHighlight(id, { is_highlighted, highlight_note }),
		onSuccess: invalidate
	});
};
