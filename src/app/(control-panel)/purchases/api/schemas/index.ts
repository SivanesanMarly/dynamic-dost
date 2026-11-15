import { z } from 'zod';

/**
 * PurchaseOrderSchema - Zod validation for Purchase Order form
 */
export const PurchaseOrderSchema = z.object({
	order_number: z.string().optional(),

	order_date: z.string().min(1, { message: 'Order date is required' }),

	supplier: z.number({
		invalid_type_error: 'Supplier is required'
	}),

	status: z.enum(['draft', 'approved', 'ordered', 'received', 'cancelled']),

	// subtotal: z.number({ invalid_type_error: 'Subtotal must be a number' }).nonnegative(),
	// tax_amount: z.number({ invalid_type_error: 'Tax must be a number' }).nonnegative(),
	// total_amount: z.number({ invalid_type_error: 'Total must be a number' }).nonnegative(),

	items: z
		.array(
			z.object({
				product: z.number({ invalid_type_error: 'Product is required' }),
				quantity: z.number().positive(),
				rate: z.number().nonnegative(),
				amount: z.number().nonnegative().optional()
			}).passthrough()
		)
		.min(1, { message: 'At least one item is required' }),

	remarks: z.string().optional()
});

export const PurchaseInvoiceSchema = z.object({
	invoice_number: z.string().min(1, { message: 'Invoice number is required' }),
	purchase_order: z.number({ invalid_type_error: 'Select a purchase order' }),
	supplier: z.number({ invalid_type_error: 'Supplier is required' }),
	supplier_invoice_date: z.string().min(1, { message: 'Invoice date is required' }),
	supplier_invoice_number: z.string().min(1, { message: 'Supplier Invoice Number is required' }),
	supplier_invoice_amount: z.string().min(1, { message: 'Supplier Invoice Amount is required' }),
	items: z
		.array(
			z.object({
				product: z.number({ invalid_type_error: 'Product is required' }),
				quantity: z.number({ invalid_type_error: 'Quantity must be a number' }).positive(),
				rate: z.number({ invalid_type_error: 'Rate must be a number' }).nonnegative(),
				amount: z.number().nonnegative(),
				taxes: z.array(z.number()).optional()
			})
		)
		.min(1, { message: 'At least one item is required' })
});
