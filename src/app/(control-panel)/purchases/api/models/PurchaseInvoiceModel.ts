import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { PurchaseInvoice, PurchaseInvoiceItem } from '../types';

const PurchaseInvoiceModel = (data: PartialDeep<PurchaseInvoice>) =>
	_.defaults(data || {}, {
		id: _.uniqueId('invoice-'),
		// invoice_number: '',
		purchase_order: null,
		supplier: 0,
		supplier_invoice_date: new Date().toISOString().split('T')[0],
		remarks: '',
		items: [] as PurchaseInvoiceItem[],
		total_amount: 0,
		tax_amount: 0,
		grand_total: 0
	});

export default PurchaseInvoiceModel;
