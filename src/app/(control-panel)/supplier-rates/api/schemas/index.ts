import { z } from 'zod';

const TierSchema = z.object({
	id: z.number().optional(),

	from_qty: z.preprocess(
		(v) => (v === '' || v == null ? 0 : Number(v)),
		z.number().min(0, 'From Qty must be ≥ 0')
	),

	to_qty: z.preprocess(
		(v) => (v === '' || v == null ? null : Number(v)),
		z.number().positive('To Qty must be > 0').nullable()
	),

	rate: z.preprocess(
		(v) => (v === '' || v == null ? 0 : Number(v)),
		z.number().positive('Rate must be > 0')
	),

	uom: z.preprocess(
		(v) => (v === '' || v == null ? 0 : Number(v)),
		z.number().positive('UOM is required')
	),
});

export const SupplierRateSchema = z
	.object({
		supplier: z.coerce.number({ required_error: 'Supplier is required' }).positive('Supplier is required'),
		product: z.coerce.number({ required_error: 'Product is required' }).positive('Product is required'),

		tiers: z.array(TierSchema).min(1, 'At least one rate tier is required'),

		is_active: z.boolean().default(true),

		effective_date: z.string().min(1, { message: 'Effective date is required' }),
		expiry_date: z.string().optional().nullable(),
		notes: z.string().max(1000, { message: 'Max 1000 characters allowed' }).optional(),
		deactivate_existing: z.boolean().optional(),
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

export type SupplierRateFormValues = z.infer<typeof SupplierRateSchema>;
