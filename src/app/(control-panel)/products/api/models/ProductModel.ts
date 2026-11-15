import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { Product } from '../types';

/**
 * Creates a new product object with the specified data.
 */
const ProductModel = (data: PartialDeep<Product>) =>
	_.defaults(data || {}, {
		id: _.uniqueId('product-'),
		product_code: '',
		name: '',
		tally_ledger_name: '',
		category: '', // or first valid category ID
		product_type: 'raw',
		yarn_count: '',
		ply: undefined,
		twist: undefined,
		composition: '',
		quality: '',
		shade: '',
		base_uom: 0, // or first valid UOM ID
		purchase_price: 0,
		selling_price: 0,
		taxes: [],
		remarks: '',
		images: []
	});
export default ProductModel;
