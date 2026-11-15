import { z } from 'zod';

export const UomSchema = z.object({
	name: z.string().min(1, 'Name is required').max(50, 'Max 50 characters'),
	code: z.string().min(1, 'Code is required').max(10, 'Max 10 characters'),
	is_weight_based: z.boolean()
});

export const CategorySchema = z.object({
	name: z.string().min(1, 'Category name is required').max(255, 'Max 255 characters'),
	parent: z.number().nullable().optional(),
	prefix: z.string().max(10, 'Max 10 characters').optional(),
});

/**
 * ProductSchema - Zod validation for Product form
 */
export const ProductSchema = z.object({
	product_code: z
		.string()
		.min(1, { message: 'Product code is required' })
		.max(50, { message: 'Max 50 characters allowed' }),
	name: z
		.string()
		.min(1, { message: 'Product name is required' })
		.max(255, { message: 'Max 255 characters allowed' }),
	tally_ledger_name: z.string().optional()
	// category: z.number({ invalid_type_error: 'Category is required' }),
	// product_type: z.enum(['raw', 'semi', 'finished', 'packing', 'waste'], {
	// 	errorMap: () => ({ message: 'Select a valid product type' })
	// }),
	// yarn_count: z.string().optional(),
	// ply: z.number({ invalid_type_error: 'Must be a number' }).int().positive().optional(),
	// twist: z.number({ invalid_type_error: 'Must be a number' }).optional(),
	// composition: z.string().optional(),
	// quality: z.string().optional(),
	// shade: z.string().optional(),
	// base_uom: z.number({ invalid_type_error: 'Unit of Measure is required' }),
	// is_stock_item: z.boolean().optional(),
	// batch_tracking: z.boolean().optional(),
	// purchase_price: z.number({ invalid_type_error: 'Purchase price must be a number' }).nonnegative(),
	// selling_price: z.number({ invalid_type_error: 'Selling price must be a number' }).nonnegative(),
	// tax_rate: z.number({ invalid_type_error: 'Tax rate must be a number' }).min(0).max(100).optional(),
	// remarks: z.string().optional()
});
