import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { SupplierRateMaster } from '../types';

const SupplierRateModel = (data: PartialDeep<SupplierRateMaster>) =>
	_.defaults(data || {}, {
		supplier: 0,
		product: 0,
		tiers: [{ from_qty: 1, to_qty: null, rate: 0, uom: 0 }],
		is_active: true,
		effective_date: new Date().toISOString().split('T')[0],
		expiry_date: null,
		notes: ''
	});

export default SupplierRateModel;
