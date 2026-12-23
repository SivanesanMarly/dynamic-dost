// src/app/(control-panel)/jobwork/api/hooks/useJobWorkOrders.ts

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { jobworkOrdersApi as api } from '../services/jobworkOrdersApi';
import {
	CreateJobWorkOrderInput,
	JobWorkOrder,
	JobWorkReservation,
	SalesOrderOption,
	SkipReasonType,
	StockCheckResult
} from '../types';

const KEY = ['jobwork', 'orders'];

export const useJobWorkOrders = () => useQuery<JobWorkOrder[]>({ queryKey: KEY, queryFn: api.list });

export const useJobWorkOrder = (id: number) =>
	useQuery<JobWorkOrder>({ queryKey: [...KEY, id], queryFn: () => api.get(id), enabled: !!id });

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
