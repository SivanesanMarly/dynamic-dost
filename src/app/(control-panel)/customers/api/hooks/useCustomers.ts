import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '../services/customersApi';
import { Customer, CustomerLedgerEntry, CustomerMinimal } from '../types';

export const customersQueryKey = ['customers'];
export const customerQueryKey = (customerId: number) => ['customers', customerId];
export const customerLedgerEntriesQueryKey = (customerId: number) => ['customers', customerId, 'ledger-entries'];

export const useCustomers = () => {
	return useQuery<Customer[]>({
		queryKey: customersQueryKey,
		queryFn: customersApi.getCustomersList,
	});
};

export const useCustomer = (customerId: number) => {
	return useQuery<Customer>({
		queryKey: customerQueryKey(customerId),
		queryFn: () => customersApi.getCustomer(customerId),
		enabled: customerId > 0,
	});
};

export const useCreateCustomer = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customersApi.createCustomer,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customersQueryKey }),
	});
};

export const useUpdateCustomer = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customersApi.updateCustomer,
		onSuccess: (_, customer) => queryClient.invalidateQueries({ queryKey: customerQueryKey(customer.id!) }),
	});
};

export const useDeleteCustomer = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customersApi.deleteCustomer,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customersQueryKey }),
	});
};

export const useCustomersPage = (pageIndex: number, pageSize: number, search?: string) => {
	return useQuery<{ count: number; results: Customer[] }>({
		queryKey: ['customers', 'page', pageIndex, pageSize, search],
		queryFn: () => customersApi.getCustomersPage(pageIndex + 1, pageSize, search),
	});
};

export const useCustomersMinimal = (enabled = true) => {
	return useQuery<CustomerMinimal[]>({
		queryKey: ['customers', 'minimal'],
		queryFn: customersApi.getCustomersMinimal,
		enabled,
	});
};

export const useLedgerEntries = (customerId: number) => {
	return useQuery<CustomerLedgerEntry[]>({
		queryKey: customerLedgerEntriesQueryKey(customerId),
		queryFn: () => customersApi.getLedgerEntries(customerId),
		enabled: !!customerId,
	});
};

export const useAddLedgerEntry = (customerId: number) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (entry: Omit<CustomerLedgerEntry, 'id' | 'ledger'>) =>
			customersApi.addLedgerEntry(customerId, entry),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customerLedgerEntriesQueryKey(customerId) }),
	});
};

export const useUpdateLedgerEntry = (customerId: number) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customersApi.updateLedgerEntry,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customerLedgerEntriesQueryKey(customerId) }),
	});
};

export const useDeleteLedgerEntry = (customerId: number) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: customersApi.deleteLedgerEntry,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: customerLedgerEntriesQueryKey(customerId) }),
	});
};
