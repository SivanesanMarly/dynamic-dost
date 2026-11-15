import { z } from 'zod';

export const CustomerSchema = z.object({
	customer_code: z
		.string()
		.min(1, { message: 'Customer code is required' })
		.max(30, { message: 'Max 30 characters allowed' }),

	name: z
		.string()
		.min(1, { message: 'Customer name is required' })
		.max(255, { message: 'Max 255 characters allowed' }),

	legal_name: z.string().max(255, { message: 'Max 255 characters allowed' }).optional(),

	email: z.string().email({ message: 'Invalid email address' }).optional().or(z.literal('')),

	phone: z.string().min(1, { message: 'Phone number is required' }).max(20, { message: 'Max 20 characters allowed' }),

	website: z.string().url({ message: 'Invalid website URL' }).optional().or(z.literal('')),

	is_tax_registered: z.boolean().optional(),

	tax_number: z.string().max(50, { message: 'Max 50 characters allowed' }).optional(),

	credit_limit: z.coerce.number().nonnegative({ message: 'Credit limit must be a non-negative number' }).optional(),

	payment_terms_days: z.coerce
		.number()
		.int()
		.positive({ message: 'Payment terms must be a positive integer' })
		.optional(),

	status: z.enum(['active', 'inactive', 'blocked'], { message: 'Invalid status' }).optional(),

	notes: z.string().max(500, { message: 'Max 500 characters allowed' }).optional(),

	contacts: z.array(z.any()).optional(),
	addresses: z.array(z.any()).optional(),
});
