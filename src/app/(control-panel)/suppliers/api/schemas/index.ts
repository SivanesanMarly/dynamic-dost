import { z } from 'zod';

/**
 * SupplierSchema - Zod validation for Supplier form
 */
export const SupplierSchema = z.object({
	supplier_code: z
		.string()
		.min(1, { message: 'Supplier code is required' })
		.max(30, { message: 'Max 30 characters allowed' }),

	name: z
		.string()
		.min(1, { message: 'Supplier name is required' })
		.max(255, { message: 'Max 255 characters allowed' }),

	legal_name: z.string().max(255, { message: 'Max 255 characters allowed' }).optional(),

	email: z.string().email({ message: 'Invalid email address' }).optional(),

	phone: z.string().min(1, { message: 'Phone number is required' }).max(20, { message: 'Max 20 characters allowed' }),

	website: z.string().url({ message: 'Invalid website URL' }).optional(),

	address_line1: z
		.string()
		.min(1, { message: 'Address line 1 is required' })
		.max(255, { message: 'Max 255 characters allowed' }),

	address_line2: z.string().max(255, { message: 'Max 255 characters allowed' }).optional(),

	city: z.string().min(1, { message: 'City is required' }).max(100, { message: 'Max 100 characters allowed' }),

	state: z.string().min(1, { message: 'State is required' }).max(100, { message: 'Max 100 characters allowed' }),

	country: z.string().min(1, { message: 'Country is required' }).max(100, { message: 'Max 100 characters allowed' }),

	postal_code: z
		.string()
		.min(1, { message: 'Postal code is required' })
		.max(20, { message: 'Max 20 characters allowed' }),

	is_tax_registered: z.boolean().optional(),

	tax_number: z.string().max(50, { message: 'Max 50 characters allowed' }).optional(),

	bank_name: z.string().max(255, { message: 'Max 255 characters allowed' }).optional(),

	bank_account_number: z.string().max(50, { message: 'Max 50 characters allowed' }).optional(),

	bank_ifsc_swift: z.string().max(50, { message: 'Max 50 characters allowed' }).optional(),

	credit_limit: z.coerce.number().nonnegative({ message: 'Credit limit must be a non-negative number' }).optional(),

	payment_terms_days: z.coerce
		.number()
		.int()
		.positive({ message: 'Payment terms must be a positive integer' })
		.optional(),

	status: z.enum(['active', 'inactive', 'blocked'], { message: 'Invalid status' }).optional(),

	notes: z.string().max(500, { message: 'Max 500 characters allowed' }).optional()
});
