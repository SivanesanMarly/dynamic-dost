import { api } from '@/utils/api';
import { Customer, CustomerContact, CustomerLedger, CustomerLedgerEntry, CustomerMinimal } from '../types';

export const customersApi = {
	getCustomersList: async (): Promise<Customer[]> => {
		const res = await api.get('customers/customers/?page_size=10000').json<{ results: Customer[] }>();
		return res.results;
	},

	getCustomersPage: async (page: number, pageSize: number, search?: string): Promise<{ count: number; results: Customer[] }> => {
		const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
		if (search) params.append('search', search);
		return api.get(`customers/customers/?${params}`).json();
	},

	getCustomer: async (customerId: number): Promise<Customer> => {
		return api.get(`customers/customers/${customerId}/`).json();
	},

	createCustomer: async (customer: Partial<Customer>): Promise<Customer> => {
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { id, ledger, status_display, created_at, updated_at, ...payload } = customer as Customer & { status_display?: string };
		return api.post('customers/customers/', { json: payload }).json();
	},

	updateCustomer: async (customer: Customer): Promise<Customer> => {
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { ledger, status_display, created_at, updated_at, ...payload } = customer as Customer & { status_display?: string };
		return api.put(`customers/customers/${customer.id}/`, { json: payload }).json();
	},

	deleteCustomer: async (customerId: number): Promise<void> => {
		await api.delete(`customers/customers/${customerId}/`);
	},

	getCustomersMinimal: async (): Promise<CustomerMinimal[]> => {
		return api.get('customers/customers/minimal/').json();
	},

	getCustomerContacts: async (customerId: number): Promise<CustomerContact[]> => {
		const customer = await api.get(`customers/customers/${customerId}/`).json<Customer>();
		return customer.contacts || [];
	},

	addCustomerContact: async (customerId: number, contact: Omit<CustomerContact, 'id'>): Promise<CustomerContact> => {
		const customer = await api.get(`customers/customers/${customerId}/`).json<Customer>();
		const updatedContacts = [...(customer.contacts || []), contact];
		const updated = await api
			.put(`customers/customers/${customerId}/`, { json: { ...customer, contacts: updatedContacts } })
			.json<Customer>();
		return updated.contacts![updated.contacts!.length - 1];
	},

	updateCustomerContact: async (customerId: number, contact: CustomerContact): Promise<CustomerContact> => {
		const customer = await api.get(`customers/customers/${customerId}/`).json<Customer>();
		const updatedContacts = (customer.contacts || []).map((c) => (c.id === contact.id ? contact : c));
		const updated = await api
			.put(`customers/customers/${customerId}/`, { json: { ...customer, contacts: updatedContacts } })
			.json<Customer>();
		return updated.contacts!.find((c: CustomerContact) => c.id === contact.id)!;
	},

	deleteCustomerContact: async (customerId: number, contactId: number): Promise<void> => {
		const customer = await api.get(`customers/customers/${customerId}/`).json<Customer>();
		const updatedContacts = (customer.contacts || []).filter((c) => Number(c.id) !== contactId);
		await api.put(`customers/customers/${customerId}/`, { json: { ...customer, contacts: updatedContacts } });
	},

	getCustomerLedger: async (customerId: number): Promise<CustomerLedger> => {
		const customer = await api.get(`customers/customers/${customerId}/`).json<Customer>();
		return customer.ledger!;
	},

	getLedgerEntries: async (customerId: number): Promise<CustomerLedgerEntry[]> => {
		return api.get(`customers/customers/ledger-entries/?ledger__customer=${customerId}`).json<CustomerLedgerEntry[]>();
	},

	addLedgerEntry: async (
		customerId: number,
		entry: Omit<CustomerLedgerEntry, 'id' | 'ledger'>
	): Promise<CustomerLedgerEntry> => {
		return api
			.post('customers/customers/ledger-entries/', { json: { ...entry, customer_id: customerId } })
			.json<CustomerLedgerEntry>();
	},

	updateLedgerEntry: async (entry: CustomerLedgerEntry): Promise<CustomerLedgerEntry> => {
		return api.put(`customers/customers/ledger-entries/${entry.id}/`, { json: entry }).json<CustomerLedgerEntry>();
	},

	deleteLedgerEntry: async (entryId: number): Promise<void> => {
		await api.delete(`customers/customers/ledger-entries/${entryId}/`);
	},
};
