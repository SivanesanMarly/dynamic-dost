// src/hooks/suppliers/useSupplierForm.ts
import { useSupplier, useUpdateSupplier, useCreateSupplier } from './useSuppliers';
import {
	useSupplierContacts,
	useAddSupplierContact,
	useUpdateSupplierContact,
	useDeleteSupplierContact
} from './useSupplierContacts';
import { useLedgerEntries, useAddLedgerEntry, useUpdateLedgerEntry, useDeleteLedgerEntry } from './useSuppliers';
import { Supplier, SupplierContact } from '../types';

export const useSupplierForm = (supplierId?: number) => {
	const isEdit = !!supplierId;

	// ----------------------------
	// Supplier Data
	// ----------------------------
	const supplierQuery = useSupplier(supplierId || 0);
	const createSupplierMutation = useCreateSupplier();
	const updateSupplierMutation = useUpdateSupplier();

	// ----------------------------
	// Supplier Contacts
	// ----------------------------
	const contactsQuery = useSupplierContacts(supplierId || 0);
	const addContactMutation = useAddSupplierContact(supplierId || 0);
	const updateContactMutation = useUpdateSupplierContact(supplierId || 0);
	const deleteContactMutation = useDeleteSupplierContact(supplierId || 0);

	// ----------------------------
	// Ledger Entries
	// ----------------------------
	const ledgerQuery = useLedgerEntries(supplierId || 0);
	const addLedgerEntryMutation = useAddLedgerEntry(supplierId || 0);
	const updateLedgerEntryMutation = useUpdateLedgerEntry(supplierId || 0);
	const deleteLedgerEntryMutation = useDeleteLedgerEntry(supplierId || 0);

	// ----------------------------
	// Save Supplier
	// ----------------------------
	const saveSupplier = async (data: Omit<Supplier, 'id'> & { contacts?: SupplierContact[] }) => {
		if (isEdit && supplierId) {
			return updateSupplierMutation.mutateAsync({ ...data, id: supplierId });
		} else {
			return createSupplierMutation.mutateAsync(data);
		}
	};

	// ----------------------------
	// Return everything
	// ----------------------------
	return {
		isEdit,
		supplierQuery,
		contactsQuery,
		ledgerQuery,
		saveSupplier,

		// Contacts
		addContactMutation,
		updateContactMutation,
		deleteContactMutation,

		// Ledger
		addLedgerEntryMutation,
		updateLedgerEntryMutation,
		deleteLedgerEntryMutation
	};
};
