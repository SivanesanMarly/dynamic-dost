import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { Customer } from '../types';

const CustomerModel = (data: PartialDeep<Customer>): Partial<Customer> =>
	_.defaults(data || {}, {
		customer_code: '',
		name: '',
		legal_name: '',
		email: '',
		phone: '',
		website: '',
		is_tax_registered: false,
		tax_number: '',
		credit_limit: 0,
		payment_terms_days: 30,
		status: 'active',
		notes: '',
		contacts: [],
		addresses: [
			{
				address_type: 'billing',
				name: '',
				address_line1: '',
				address_line2: '',
				city: '',
				state: '',
				country: 'India',
				postal_code: '',
				gst_no: '',
				is_default: true,
			},
		],
	}) as Partial<Customer>;

export default CustomerModel;
