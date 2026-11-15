import { api } from '@/utils/api';
import { Address, Company, CompanyCreateInput, CompanyUpdateInput } from '../types';

export const companiesApi = {
	// -------------------- Company CRUD --------------------
	getCompaniesList: async (): Promise<Company[]> => {
		return api.get('company/companies/').json();
	},

	getCompany: async (companyId: string | number): Promise<Company> => {
		return api.get(`company/companies/${companyId}/`).json();
	},

	createCompany: async (company: CompanyCreateInput): Promise<Company> => {
		return api
			.post('company/companies/', {
				json: company
			})
			.json();
	},

	updateCompany: async ({ id, ...data }: CompanyUpdateInput): Promise<Company> => {
		return api
			.put(`company/companies/${id}/`, {
				json: data
			})
			.json();
	},

	deleteCompany: async (companyId: string | number): Promise<void> => {
		await api.delete(`company/companies/${companyId}/`);
	},

	// -------------------- Address CRUD (Optional) --------------------
	getCompanyAddresses: async (companyId: string | number): Promise<Address[]> => {
		return api.get(`company/companies/${companyId}/addresses/`).json();
	},

	getCompanyAddress: async (companyId: string | number, addressId: string | number): Promise<Address> => {
		return api.get(`company/companies/${companyId}/addresses/${addressId}/`).json();
	},

	createCompanyAddress: async (companyId: string | number, address: Omit<Address, 'id'>): Promise<Address> => {
		return api
			.post(`company/companies/${companyId}/addresses/`, {
				json: address
			})
			.json();
	},

	updateCompanyAddress: async (companyId: string | number, address: Address): Promise<Address> => {
		return api
			.put(`company/companies/${companyId}/addresses/${address.id}/`, {
				json: address
			})
			.json();
	},

	deleteCompanyAddress: async (companyId: string | number, addressId: string | number): Promise<void> => {
		await api.delete(`company/companies/${companyId}/addresses/${addressId}/`);
	}
};
