import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { Supplier, SupplierContact } from '../types';

/**
 * Creates a new supplier object with the specified data.
 */
const SupplierModel = (data: PartialDeep<Supplier>) =>
	_.defaults(data || {}, {
		id: _.uniqueId('supplier-'),
		supplier_code: '',
		name: '',
		legal_name: '',
		email: '',
		phone: '',
		website: '',
		address_line1: '',
		address_line2: '',
		city: '',
		state: '',
		country: '',
		postal_code: '',
		is_tax_registered: false,
		tax_number: '',
		bank_name: '',
		bank_account_number: '',
		bank_ifsc_swift: '',
		credit_limit: 0,
		payment_terms_days: 30,
		status: 'active',
		notes: '',
		// contacts: [] as SupplierContact[] // empty array by default
		// ✅ Contacts (important for useFieldArray)
		contacts: [
			{
				id: _.uniqueId('contact-'),
				name: '',
				designation: '',
				email: '',
				phone: '',
				is_primary: false
			}
		] as SupplierContact[]
	});

export default SupplierModel;
