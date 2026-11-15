import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../services/salesApi';
import { CustomerItemRate, SalesInvoice, UpdateInvoicePayload } from '../types';

const RATES_KEY = ['sales', 'customer-item-rates'];
const INVOICES_KEY = ['sales', 'invoices'];

// ─── Customer Item Rates ────────────────────────────────────────
export const useCustomerItemRatesPage = (
	page: number,
	pageSize: number,
	params?: Record<string, string>
) => {
	return useQuery({
		queryKey: [...RATES_KEY, 'page', page, pageSize, params],
		queryFn: () => salesApi.getCustomerItemRatesPage(page + 1, pageSize, params),
	});
};

export const useCreateCustomerItemRate = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.createCustomerItemRate,
		onSuccess: () => qc.invalidateQueries({ queryKey: RATES_KEY }),
	});
};

export const useUpdateCustomerItemRate = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.updateCustomerItemRate,
		onSuccess: () => qc.invalidateQueries({ queryKey: RATES_KEY }),
	});
};

export const useDeleteCustomerItemRate = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.deleteCustomerItemRate,
		onSuccess: () => qc.invalidateQueries({ queryKey: RATES_KEY }),
	});
};

// ─── Sales Invoices ─────────────────────────────────────────────
export const useSalesInvoicesPage = (
	page: number,
	pageSize: number,
	params?: Record<string, string>
) => {
	return useQuery({
		queryKey: [...INVOICES_KEY, 'page', page, pageSize, params],
		queryFn: () => salesApi.getSalesInvoicesPage(page + 1, pageSize, params),
	});
};

export const useCreateSalesInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.createSalesInvoice,
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const useUpdateSalesInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (data: SalesInvoice) => salesApi.updateSalesInvoice(data),
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const useDeleteSalesInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.deleteSalesInvoice,
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const useConfirmSalesInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.confirmInvoice,
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const usePostSalesInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.postInvoice,
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const useCancelSalesInvoice = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.cancelInvoice,
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const useUpdateInvoiceDetails = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: number; data: UpdateInvoicePayload }) =>
			salesApi.updateInvoiceDetails(id, data),
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};

export const useSalesInvoice = (id: number | null) => {
	return useQuery({
		queryKey: [...INVOICES_KEY, id],
		queryFn: () => salesApi.getSalesInvoice(id!),
		enabled: !!id,
	});
};

export const usePreviewFromDeliveries = () =>
	useMutation({ mutationFn: salesApi.previewFromDeliveries });

export const useCreateInvoiceFromDeliveries = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: salesApi.createFromDeliveries,
		onSuccess: () => qc.invalidateQueries({ queryKey: INVOICES_KEY }),
	});
};
