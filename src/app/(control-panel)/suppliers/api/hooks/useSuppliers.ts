// src/hooks/suppliers/useSuppliers.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { suppliersApi } from '../services/suppliersApi';
import { Supplier, SupplierLedgerEntry } from '../types';

// ----------------------------
// Query Keys
// ----------------------------
export const suppliersQueryKey = ['suppliers'];
export const supplierQueryKey = (supplierId: number) => ['suppliers', supplierId];
export const supplierLedgerEntriesQueryKey = (supplierId: number) => ['suppliers', supplierId, 'ledger-entries'];

// ----------------------------
// Suppliers List
// ----------------------------
export const useSuppliers = () => {
	return useQuery<Supplier[]>({
		queryKey: suppliersQueryKey,
		queryFn: suppliersApi.getSuppliersList
	});
};

// ----------------------------
// Single Supplier
// ----------------------------
export const useSupplier = (supplierId: number) => {
	return useQuery<Supplier>({
		queryKey: supplierQueryKey(supplierId),
		queryFn: () => suppliersApi.getSupplier(supplierId),
		enabled: !!supplierId
	});
};

// ----------------------------
// Create / Update / Delete Supplier
// ----------------------------
export const useCreateSupplier = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: suppliersApi.createSupplier,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersQueryKey })
	});
};

export const useUpdateSupplier = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: suppliersApi.updateSupplier,
		onSuccess: (_, supplier) => queryClient.invalidateQueries({ queryKey: supplierQueryKey(supplier.id!) })
	});
};

export const useDeleteSupplier = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: suppliersApi.deleteSupplier,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersQueryKey })
	});
};

export const useSuppliersPage = (pageIndex: number, pageSize: number, search?: string) => {
	return useQuery<{ count: number; results: Supplier[] }>({
		queryKey: ['suppliers', 'page', pageIndex, pageSize, search],
		queryFn: () => suppliersApi.getSuppliersPage(pageIndex + 1, pageSize, search)
	});
};

// ----------------------------
// Next Supplier Code
// ----------------------------
export const useNextSupplierCode = (enabled: boolean) => {
	return useQuery<string>({
		queryKey: ['suppliers', 'next-code'],
		queryFn: suppliersApi.getNextSupplierCode,
		enabled,
		staleTime: 0,
		gcTime: 0
	});
};

// ----------------------------
// Ledger Entries
// ----------------------------
export const useLedgerEntries = (supplierId: number) => {
	return useQuery<SupplierLedgerEntry[]>({
		queryKey: supplierLedgerEntriesQueryKey(supplierId),
		queryFn: () => suppliersApi.getLedgerEntries(supplierId),
		enabled: !!supplierId
	});
};

export const useAddLedgerEntry = (supplierId: number) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (entry: Omit<SupplierLedgerEntry, 'id' | 'ledger'>) =>
			suppliersApi.addLedgerEntry(supplierId, entry),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierLedgerEntriesQueryKey(supplierId) })
	});
};

export const useUpdateLedgerEntry = (supplierId: number) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: suppliersApi.updateLedgerEntry,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierLedgerEntriesQueryKey(supplierId) })
	});
};

export const useDeleteLedgerEntry = (supplierId: number) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: suppliersApi.deleteLedgerEntry,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierLedgerEntriesQueryKey(supplierId) })
	});
};
