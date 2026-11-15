import { z } from 'zod';

const ProformaInvoiceItemSchema = z.object({
	id: z.number().optional(),
	item: z.number({ required_error: 'Item is required' }),
	item_name: z.string().optional(),
	item_code: z.string().optional(),
	item_variant: z.number().nullable().optional(),
	item_variant_name: z.string().optional(),
	quantity: z.coerce.number({ required_error: 'Quantity is required' }).positive('Must be > 0'),
	uom: z.number({ required_error: 'UOM is required' }),
	uom_code: z.string().optional(),
	rate: z.coerce.number().min(0, 'Rate cannot be negative').default(0),
	amount: z.coerce.number().optional(),
	remarks: z.string().optional().default(''),
});

const ProformaInvoiceChargeSchema = z.object({
	id: z.number().optional(),
	name: z.string().min(1, 'Charge name is required'),
	charge_type: z.enum(['addition', 'deduction']).default('addition'),
	calculation_type: z.enum(['fixed', 'percentage']).default('fixed'),
	rate: z.coerce.number().min(0, 'Rate must be ≥ 0').default(0),
	amount: z.coerce.number().optional(),
});

export const ProformaInvoiceSchema = z.object({
	sales_order: z.number().nullable().optional(),
	customer: z.number({ required_error: 'Customer is required' }),
	pi_date: z.string().optional(),
	valid_until: z.string().nullable().optional(),
	remarks_customer: z.string().optional().default(''),
	remarks_internal: z.string().optional().default(''),
	round_off: z.coerce.number().default(0),
	tax_ids: z.array(z.number()).optional().default([]),
	charges: z.array(ProformaInvoiceChargeSchema).optional().default([]),
	items: z.array(ProformaInvoiceItemSchema).min(1, 'At least one item is required'),
});

export type ProformaInvoiceFormValues = z.infer<typeof ProformaInvoiceSchema>;
