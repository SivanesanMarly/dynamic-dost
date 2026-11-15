import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { CustomerRateMaster } from '../types';

const CustomerRateModel = (data: PartialDeep<CustomerRateMaster>) =>
	_.defaults(data || {}, {
		customer: 0,
		product: 0,
		uom: 0,
		rate: 0,
		minimum_order_quantity: 1,
		is_active: true,
		effective_date: new Date().toISOString().split('T')[0],
		expiry_date: null,
		notes: ''
	});

export default CustomerRateModel;
