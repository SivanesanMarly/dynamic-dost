export interface Address {
  id?: number;
  name?: string;
  type: 'billing' | 'delivery';
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  gst_no?: string;
  is_default: boolean;
}

export interface Company {
  id: number;
  name: string;
  company_prefix: string;
  gst_no: string;
  email?: string;
  phone?: string;
  email_purchase_order?: string;
  email_proforma_invoice?: string;
  email_sales_invoice?: string;
  email_delivery?: string;
  is_active: boolean;
  is_default: boolean;
  addresses?: Address[];
  billing_address?: Address | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyFormValues {
  name: string;
  company_prefix: string;
  gst_no: string;
  email?: string;
  phone?: string;
  email_purchase_order?: string;
  email_proforma_invoice?: string;
  email_sales_invoice?: string;
  email_delivery?: string;
  is_active: boolean;
  is_default: boolean;
  addresses: Address[];
}

export type CompanyCreateInput = CompanyFormValues;
export type CompanyUpdateInput = CompanyFormValues & { id: number };
