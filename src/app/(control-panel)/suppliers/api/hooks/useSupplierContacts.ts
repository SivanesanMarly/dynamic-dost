// src/hooks/suppliers/useSupplierContacts.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SupplierContact } from '../types';
import { suppliersApi } from '../services/suppliersApi';

// ----------------------------
// Query Keys
// ----------------------------
export const supplierContactsQueryKey = (supplierId: number) => ['suppliers', supplierId, 'contacts'];

// ----------------------------
// Fetch Contacts
// ----------------------------
export const useSupplierContacts = (supplierId: number) => {
	return useQuery<SupplierContact[]>({
		queryKey: supplierContactsQueryKey(supplierId),
		queryFn: () => suppliersApi.getSupplierContacts(supplierId),
		enabled: !!supplierId
	});
};

// ----------------------------
// Add Contact
// ----------------------------
export const useAddSupplierContact = (supplierId: number) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (contact: Omit<SupplierContact, 'id'>) => suppliersApi.addSupplierContact(supplierId, contact),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: supplierContactsQueryKey(supplierId) });
		}
	});
};

// ----------------------------
// Update Contact
// ----------------------------
export const useUpdateSupplierContact = (supplierId: number) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (contact: SupplierContact) => suppliersApi.updateSupplierContact(supplierId, contact),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: supplierContactsQueryKey(supplierId) });
		}
	});
};

// ----------------------------
// Delete Contact
// ----------------------------
export const useDeleteSupplierContact = (supplierId: number) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (contactId: number) => suppliersApi.deleteSupplierContact(supplierId, contactId),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: supplierContactsQueryKey(supplierId) });
		}
	});
};
