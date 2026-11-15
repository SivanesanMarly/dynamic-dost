import _ from 'lodash';
import { ProformaInvoice } from '../types';

const ProformaInvoiceModel = (data?: Partial<ProformaInvoice>): ProformaInvoice =>
	_.defaults(data || {}, {
		customer: undefined,
		pi_date: new Date().toISOString().split('T')[0],
		valid_until: null,
		sales_order: null,
		remarks_customer: '',
		remarks_internal: '',
		items: [],
		charges: [],
		tax_ids: [],
	} as Partial<ProformaInvoice>) as ProformaInvoice;

export default ProformaInvoiceModel;
