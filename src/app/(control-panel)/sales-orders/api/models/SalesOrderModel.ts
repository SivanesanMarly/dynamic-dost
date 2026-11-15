import _ from 'lodash';
import { SalesOrder } from '../types';

const SalesOrderModel = (data?: Partial<SalesOrder>): SalesOrder =>
	_.defaults(data || {}, {
		customer: undefined,
		delivery_date: null,
		priority: 'normal',
		customer_po_ref: '',
		sales_staff: null,
		remarks_customer: '',
		remarks_sales_team: '',
		items: [],
	} as SalesOrder);

export default SalesOrderModel;
