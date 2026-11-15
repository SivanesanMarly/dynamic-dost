// src/api/suppliersApi.ts
import { api } from '@/utils/api';
import { Supplier, SupplierContact, SupplierLedger, SupplierLedgerEntry } from '../types';

// ----------------------------
// Supplier API
// ----------------------------
export const suppliersApi = {
	// ----------------------------
	// Suppliers
	// ----------------------------
	getSuppliersList: async (): Promise<Supplier[]> => {
		const res = await api.get('suppliers/suppliers/?page_size=10000').json<{ results: Supplier[] }>();
		return res.results;
	},

	getSuppliersPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: Supplier[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`suppliers/suppliers/?${params}`).json();
	},

	getSupplier: async (supplierId: number): Promise<Supplier> => {
		return api.get(`suppliers/suppliers/${supplierId}/`).json();
	},

	getNextSupplierCode: async (): Promise<string> => {
		const res = await api.get('suppliers/suppliers/next-code/').json<{ supplier_code: string }>();
		return res.supplier_code;
	},

	createSupplier: async (
		supplier: Omit<Supplier, 'id' | 'contacts' | 'ledger'> & { contacts?: SupplierContact[] }
	): Promise<Supplier> => {
		return api.post('suppliers/suppliers/', { json: supplier }).json();
	},

	updateSupplier: async (supplier: Supplier): Promise<Supplier> => {
		return api.put(`suppliers/suppliers/${supplier.id}/`, { json: supplier }).json();
	},

	deleteSupplier: async (supplierId: number): Promise<void> => {
		await api.delete(`suppliers/suppliers/${supplierId}/`);
	},

	// ----------------------------
	// Supplier Contacts
	// ----------------------------
	getSupplierContacts: async (supplierId: number): Promise<SupplierContact[]> => {
		const supplier = await api.get(`suppliers/suppliers/${supplierId}/`).json<Supplier>();
		return supplier.contacts || [];
	},

	addSupplierContact: async (supplierId: number, contact: Omit<SupplierContact, 'id'>): Promise<SupplierContact> => {
		const supplier = await api.get(`suppliers/suppliers/${supplierId}/`).json<Supplier>();
		const updatedContacts = [...(supplier.contacts || []), contact];
		const updatedSupplier = await api
			.put(`suppliers/suppliers/${supplierId}/`, { json: { ...supplier, contacts: updatedContacts } })
			.json<Supplier>();
		return updatedSupplier.contacts[updatedSupplier.contacts.length - 1];
	},

	updateSupplierContact: async (supplierId: number, contact: SupplierContact): Promise<SupplierContact> => {
		const supplier = await api.get(`suppliers/suppliers/${supplierId}/`).json<Supplier>();
		const updatedContacts = (supplier.contacts || []).map((c) => (c.id === contact.id ? contact : c));
		const updatedSupplier = await api
			.put(`suppliers/suppliers/${supplierId}/`, { json: { ...supplier, contacts: updatedContacts } })
			.json<Supplier>();
		return updatedSupplier.contacts.find((c: SupplierContact) => c.id === contact.id)!;
	},

	deleteSupplierContact: async (supplierId: number, contactId: number): Promise<void> => {
		const supplier = await api.get(`suppliers/suppliers/${supplierId}/`).json<Supplier>();
		const updatedContacts = (supplier.contacts || []).filter((c) => Number(c.id) !== contactId);
		await api.put(`suppliers/suppliers/${supplierId}/`, { json: { ...supplier, contacts: updatedContacts } });
	},

	// ----------------------------
	// Supplier Ledger
	// ----------------------------
	getSupplierLedger: async (supplierId: number): Promise<SupplierLedger> => {
		const supplier = await api.get(`suppliers/suppliers/${supplierId}/`).json<Supplier>();
		return supplier.ledger!;
	},

	// ----------------------------
	// Supplier Ledger Entries
	// ----------------------------
	getLedgerEntries: async (supplierId: number): Promise<SupplierLedgerEntry[]> => {
		return api.get(`suppliers/ledger-entries/?ledger__supplier=${supplierId}`).json<SupplierLedgerEntry[]>();
	},

	addLedgerEntry: async (
		supplierId: number,
		entry: Omit<SupplierLedgerEntry, 'id' | 'ledger'>
	): Promise<SupplierLedgerEntry> => {
		return api
			.post(`suppliers/ledger-entries/`, { json: { ...entry, supplier_id: supplierId } })
			.json<SupplierLedgerEntry>();
	},

	updateLedgerEntry: async (entry: SupplierLedgerEntry): Promise<SupplierLedgerEntry> => {
		return api.put(`suppliers/ledger-entries/${entry.id}/`, { json: entry }).json<SupplierLedgerEntry>();
	},

	deleteLedgerEntry: async (entryId: number): Promise<void> => {
		await api.delete(`suppliers/ledger-entries/${entryId}/`);
	}
};
