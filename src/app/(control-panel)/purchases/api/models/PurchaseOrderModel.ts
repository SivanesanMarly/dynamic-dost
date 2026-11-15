import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { PurchaseOrder } from '../types';

/**
 * Creates a new purchase order object with the specified data.
 */
const PurchaseOrderModel = (data: PartialDeep<PurchaseOrder>) =>
	_.defaults(data || {}, {
		id: _.uniqueId('purchase-order-'),
		order_number: undefined,
		order_date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
		supplier: undefined, // supplier ID
		status: 'draft' as const, // 🔥 IMPORTANT

		// Financials
		subtotal: 0,
		tax_amount: 0,
		total_amount: 0,

		// Line items
		items: [],

		// Meta
		remarks: '',
		approved_by: undefined,
		approved_at: undefined,
		created_at: undefined,
		updated_at: undefined
	});

export default PurchaseOrderModel;
