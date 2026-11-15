import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { proformaInvoicesApi } from '../services/proformaInvoicesApi';
import { ProformaInvoice, ProformaInvoiceFilters } from '../types';
import { purchasesApi } from '@/app/(control-panel)/purchases/api/services/purchasesApi';

export const piListQueryKey = ['proforma-invoices'];
export const piQueryKey = (id: number) => ['proforma-invoices', id];
export const soPIListQueryKey = (soId: number) => ['sales-orders', soId, 'proforma-invoices'];

export const useProformaInvoices = (filters: ProformaInvoiceFilters) =>
	useQuery({
		queryKey: [...piListQueryKey, filters],
		queryFn: () => proformaInvoicesApi.getPage(filters),
	});

export const useProformaInvoice = (id: number) =>
	useQuery<ProformaInvoice>({
		queryKey: piQueryKey(id),
		queryFn: () => proformaInvoicesApi.getOne(id),
		enabled: id > 0,
	});

export const useCreateProformaInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: proformaInvoicesApi.create,
		onSuccess: () => qc.invalidateQueries({ queryKey: piListQueryKey }),
	});
};

export const useUpdateProformaInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: proformaInvoicesApi.update,
		onSuccess: (_, vars) => {
			qc.invalidateQueries({ queryKey: piQueryKey(vars.id) });
			qc.invalidateQueries({ queryKey: piListQueryKey });
		},
	});
};

export const useDeleteProformaInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: proformaInvoicesApi.delete,
		onSuccess: () => qc.invalidateQueries({ queryKey: piListQueryKey }),
	});
};

export const useCreatePIFromSalesOrder = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: proformaInvoicesApi.fromSalesOrder,
		onSuccess: (pi) => {
			qc.invalidateQueries({ queryKey: piListQueryKey });
			if (pi.sales_order) {
				qc.invalidateQueries({ queryKey: soPIListQueryKey(pi.sales_order) });
			}
		},
	});
};

const useTransition = (fn: (id: number) => Promise<ProformaInvoice>) => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: fn,
		onSuccess: (pi) => {
			qc.invalidateQueries({ queryKey: piQueryKey(pi.id!) });
			qc.invalidateQueries({ queryKey: piListQueryKey });
		},
	});
};

export const useMarkPISent = () => useTransition(proformaInvoicesApi.markSent);
export const useCancelPI   = () => useTransition(proformaInvoicesApi.cancel);

export const useMarkPICustomerApproved = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, notes }: { id: number; notes?: string }) =>
			proformaInvoicesApi.customerApproved(id, notes),
		onSuccess: (pi) => {
			qc.invalidateQueries({ queryKey: piQueryKey(pi.id!) });
			qc.invalidateQueries({ queryKey: piListQueryKey });
		},
	});
};

export const useMarkPICustomerRejected = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, notes }: { id: number; notes?: string }) =>
			proformaInvoicesApi.customerRejected(id, notes),
		onSuccess: (pi) => {
			qc.invalidateQueries({ queryKey: piQueryKey(pi.id!) });
			qc.invalidateQueries({ queryKey: piListQueryKey });
		},
	});
};

export const useSendPIEmail = () =>
	useMutation({
		mutationFn: ({ id, emails, cc, note }: { id: number; emails: string[]; cc?: string[]; note?: string }) =>
			proformaInvoicesApi.sendEmail(id, emails, cc, note),
	});

export const useSalesOrderProformaInvoices = (soId: number) =>
	useQuery<ProformaInvoice[]>({
		queryKey: soPIListQueryKey(soId),
		queryFn: () => proformaInvoicesApi.getSalesOrderPIs(soId),
		enabled: soId > 0,
	});

export const usePICreatePOPreview = (id: number) =>
	useQuery({
		queryKey: ['proforma-invoices', id, 'create-po-preview'],
		queryFn: () => purchasesApi.previewFromProformaInvoice(id),
		enabled: id > 0,
	});

export const useCreatePOFromProformaInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (piId: number) => purchasesApi.createFromProformaInvoice(piId),
		onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase-orders'] }),
	});
};
