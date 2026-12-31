import { z } from 'zod';

export const ItemAttributeSchema = z.object({
	name: z.string().min(1, 'Name is required'),
	code: z.string().min(1, 'Code is required').max(30),
	sort_order: z.number().int().min(0).default(0),
	description: z.string().max(255).optional().default('')
});

export const ItemAttributeValueSchema = z.object({
	attribute: z.number({ required_error: 'Attribute is required' }),
	value: z.string().min(1, 'Value is required').max(150),
	code: z.string().min(1, 'Code is required').max(50),
	sort_order: z.number().int().min(0).default(0)
});

export const BOMItemSchema = z.object({
	raw_material: z.number({ required_error: 'Raw material is required' }).min(1, 'Select a raw material'),
	supplier: z.number().nullable().optional(),
	input_qty: z
		.union([z.string(), z.number()])
		.optional()
		.refine((v) => v === undefined || v === '' || Number(v) > 0, {
			message: 'Input qty must be greater than 0'
		}),
	output_pieces: z
		.union([z.string(), z.number()])
		.optional()
		.refine((v) => v === undefined || v === '' || Number(v) > 0, {
			message: 'Pieces produced must be greater than 0'
		}),
	wastage_percent: z
		.union([z.string(), z.number()])
		.optional()
		.refine((v) => v === undefined || v === '' || (Number(v) >= 0 && Number(v) < 100), {
			message: 'Wastage must be 0–99%'
		}),
	weight_grams: z.union([z.string(), z.number()]).optional(),
	uom: z.string().min(1, 'UOM is required').default('PCS'),
	remarks: z.string().max(255).optional().default('')
});

export const BOMSchema = z.object({
	item: z.number({ required_error: 'Finished item is required' }),
	item_variant: z.number().nullable().optional(),
	supplier: z.number().nullable().optional(),
	customers: z.array(z.number()).optional().default([]),
	bom_items: z.array(BOMItemSchema).min(1, 'At least one raw material is required'),
	remarks: z.string().optional().default('')
});

export const VariantSchema = z.object({
	product: z.number({ required_error: 'Product is required' }),
	variant_code: z.string().min(1, 'Variant code is required').max(60),
	sort_order: z.number().int().min(0).default(0),
	notes: z.string().max(255).optional().default(''),
	attribute_values: z
		.array(z.object({ attribute_value_id: z.number() }))
		.min(1, 'At least one attribute value is required')
});

export type ItemAttributeFormData = z.infer<typeof ItemAttributeSchema>;
export type ItemAttributeValueFormData = z.infer<typeof ItemAttributeValueSchema>;
export type BOMFormData = z.infer<typeof BOMSchema>;
export type VariantFormData = z.infer<typeof VariantSchema>;
