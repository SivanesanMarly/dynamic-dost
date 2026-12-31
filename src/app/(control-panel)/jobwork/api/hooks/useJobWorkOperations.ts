import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	CreateAssignmentPayload,
	CreateBillPayload,
	CreateIssuePayload,
	CreateReceiptPayload,
	GenerateJobSheetPayload,
	PayBillPayload,
	PaymentTermInput,
	RecordPaymentPayload,
	jobworkOperationsApi as api
} from '../services/jobworkOperationsApi';

type Params = Record<string, string | number | boolean | undefined | null>;

function useInvalidate() {
	const qc = useQueryClient();
	return () => qc.invalidateQueries({ queryKey: ['jobwork'] });
}

export const useJobWorkDashboard = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'dashboard', params ?? {}],
		queryFn: () => api.dashboard(params)
	});

export const useJobWorkLedger = (params?: Params, enabled = true) =>
	useQuery({
		queryKey: ['jobwork', 'ledger', params ?? {}],
		queryFn: () => api.ledger(params),
		enabled
	});

export const useOrderAccounts = (orderId: number) =>
	useQuery({
		queryKey: ['jobwork', 'orders', orderId, 'accounts'],
		queryFn: () => api.orderAccounts(orderId),
		enabled: !!orderId
	});

export const useSaveOrderPaymentTerms = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ orderId, terms }: { orderId: number; terms: PaymentTermInput[] }) =>
			api.saveOrderPaymentTerms(orderId, terms),
		onSuccess: invalidate
	});
};

export const useJobWorkAssignments = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'assignments', params ?? {}],
		queryFn: () => api.assignments(params)
	});

export const useJobWorkIssues = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'issues', params ?? {}],
		queryFn: () => api.issues(params)
	});

export const useJobWorkReceipts = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'receipts', params ?? {}],
		queryFn: () => api.receipts(params)
	});

export const useJobWorkShortages = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'shortages', params ?? {}],
		queryFn: () => api.shortages(params)
	});

export const useJobWorkSheets = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'sheets', params ?? {}],
		queryFn: () => api.sheets(params)
	});

export const useJobWorkBills = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'bills', params ?? {}],
		queryFn: () => api.bills(params)
	});

export const useJobWorkPayments = (params?: Params) =>
	useQuery({
		queryKey: ['jobwork', 'payments', params ?? {}],
		queryFn: () => api.payments(params)
	});

export const useJobWorkIssueDetail = (id: number) =>
	useQuery({
		queryKey: ['jobwork', 'issues', 'detail', id],
		queryFn: () => api.getIssue(id),
		enabled: !!id
	});

export const useJobWorkSheetDetail = (idOrStageId: number) =>
	useQuery({
		queryKey: ['jobwork', 'sheets', 'detail', idOrStageId],
		queryFn: () => api.getSheet(idOrStageId),
		enabled: !!idOrStageId
	});

export const useJobWorkBillDetail = (id: number) =>
	useQuery({
		queryKey: ['jobwork', 'bills', 'detail', id],
		queryFn: () => api.getBill(id),
		enabled: !!id
	});

export const useCreateAssignment = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (data: CreateAssignmentPayload) => api.createAssignment(data),
		onSuccess: invalidate
	});
};

export const useCancelAssignment = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, reason }: { id: number; reason: string }) => api.cancelAssignment(id, reason),
		onSuccess: invalidate
	});
};

export const useCreateIssue = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (data: CreateIssuePayload) => api.createIssue(data),
		onSuccess: invalidate
	});
};

export const useCreateReceipt = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (data: CreateReceiptPayload) => api.createReceipt(data),
		onSuccess: invalidate
	});
};

export const useGenerateJobSheet = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (data: GenerateJobSheetPayload) => api.generateSheet(data),
		onSuccess: invalidate
	});
};

export const useWaiveShortage = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, reason }: { id: number; reason: string }) => api.waiveShortage(id, reason),
		onSuccess: invalidate
	});
};

export const useCreateBill = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (data: CreateBillPayload) => api.createBill(data),
		onSuccess: invalidate
	});
};

export const useApproveBill = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (id: number) => api.approveBill(id),
		onSuccess: invalidate
	});
};

export const usePayBill = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, ...payload }: { id: number } & PayBillPayload) => api.payBill(id, payload),
		onSuccess: invalidate
	});
};

export const useCancelBill = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, reason }: { id: number; reason: string }) => api.cancelBill(id, reason),
		onSuccess: invalidate
	});
};

export const useRecordPayment = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: (data: RecordPaymentPayload) => api.recordPayment(data),
		onSuccess: invalidate
	});
};

export const useCancelPayment = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ id, reason }: { id: number; reason: string }) => api.cancelPayment(id, reason),
		onSuccess: invalidate
	});
};

export const useRaiseOrderPo = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ orderId, ...payload }: { orderId: number } & import('../services/jobworkOperationsApi').RaiseJobWorkPoPayload) =>
			api.raiseOrderPo(orderId, payload),
		onSuccess: invalidate
	});
};

export const useAdminDirectPay = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: ({ orderId, ...payload }: { orderId: number } & import('../services/jobworkOperationsApi').AdminDirectPayPayload) =>
			api.adminDirectPay(orderId, payload),
		onSuccess: invalidate
	});
};
