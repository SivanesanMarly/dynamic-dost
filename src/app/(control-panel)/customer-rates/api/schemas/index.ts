import { z } from 'zod';

export const CustomerRateSchema = z
	.object({
		customer: z.coerce.number({ required_error: 'Customer is required' }).positive('Customer is required'),

		product: z.coerce.number({ required_error: 'Product is required' }).positive('Product is required'),

		uom: z.coerce.number({ required_error: 'Unit of measure is required' }).positive('Unit of measure is required'),

		rate: z.coerce
			.number({ required_error: 'Rate is required' })
			.positive({ message: 'Rate must be greater than zero' }),

		minimum_order_quantity: z.coerce
			.number()
			.positive({ message: 'Minimum order quantity must be greater than zero' })
			.default(1),

		effective_date: z.string().min(1, { message: 'Effective date is required' }),

		expiry_date: z.string().optional().nullable(),

		notes: z.string().max(1000, { message: 'Max 1000 characters allowed' }).optional(),

		is_active: z.boolean().default(true),

		deactivate_existing: z.boolean().optional()
	})
	.refine(
		(data) => {
			if (data.effective_date && data.expiry_date) {
				return new Date(data.expiry_date) >= new Date(data.effective_date);
			}
			return true;
		},
		{ message: 'Expiry date must be on or after the effective date', path: ['expiry_date'] }
	);

export type CustomerRateFormValues = z.infer<typeof CustomerRateSchema>;
