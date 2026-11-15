'use client';

import {
	Alert,
	Autocomplete,
	Button,
	Chip,
	IconButton,
	Stack,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FormSection from 'src/components/FormSection';

import { VariantFormData } from '../../api/schemas';
import { ItemAttribute, ItemAttributeValue } from '../../api/types';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useAttributeValues, useAttributeValuesByAttribute } from '../../api/hooks/useAttributeValues';
import { useAttributes } from '../../api/hooks/useAttributes';

// -----------------------------------------------------------------------
// Per-row component so each row can call its own hook for attribute values
// -----------------------------------------------------------------------

type AttributeRowProps = {
	index: number;
	attributes: ItemAttribute[];
	allValues: ItemAttributeValue[] | undefined;
	onRemove: () => void;
};

function AttributeRow({ index, attributes, allValues, onRemove }: AttributeRowProps) {
	const { control, setValue, getValues } = useFormContext<VariantFormData>();

	// Seed selectedAttrId from the existing value when editing
	const existingValueId = getValues(`attribute_values.${index}.attribute_value_id` as any) as number | null;
	const [selectedAttrId, setSelectedAttrId] = useState<number | null>(null);

	useEffect(() => {
		if (existingValueId && !selectedAttrId && allValues) {
			const match = allValues.find((v) => v.id === existingValueId);
			if (match) setSelectedAttrId(match.attribute);
		}
	}, [allValues]);

	// Fetch values for the selected attribute on-demand
	const { data: attrValues = [] } = useAttributeValuesByAttribute(selectedAttrId ?? 0);

	const handleAttributeChange = (attr: ItemAttribute | null) => {
		setSelectedAttrId(attr?.id ?? null);
		setValue(`attribute_values.${index}.attribute_value_id` as any, null as any);
	};

	return (
		<Stack direction="row" gap={2} alignItems="flex-start">
			<Autocomplete
				sx={{ flex: 1 }}
				options={attributes}
				getOptionLabel={(o) => o.name}
				value={attributes.find((a) => a.id === selectedAttrId) ?? null}
				onChange={(_, attr) => handleAttributeChange(attr)}
				renderInput={(params) => (
					<TextField {...params} size="small" label={`Attribute ${index + 1} *`} />
				)}
			/>
			<Controller
				name={`attribute_values.${index}.attribute_value_id`}
				control={control}
				render={({ field: f, fieldState }) => (
					<Autocomplete
						sx={{ flex: 1 }}
						options={attrValues}
						getOptionLabel={(o) => `${o.value} (${o.code})`}
						value={attrValues.find((v) => v.id === f.value) ?? null}
						onChange={(_, v) => f.onChange(v?.id ?? null)}
						disabled={!selectedAttrId}
						renderInput={(params) => (
							<TextField
								{...params}
								size="small"
								label={`Value ${index + 1} *`}
								error={!!fieldState.error}
								helperText={fieldState.error?.message}
							/>
						)}
					/>
				)}
			/>
			<Tooltip title="Remove">
				<IconButton size="small" color="error" onClick={onRemove}>
					<FuseSvgIcon fontSize="small">lucide:trash-2</FuseSvgIcon>
				</IconButton>
			</Tooltip>
		</Stack>
	);
}

// -----------------------------------------------------------------------
// Main form
// -----------------------------------------------------------------------

function VariantForm() {
	const { control, formState, watch } = useFormContext<VariantFormData>();
	const { errors } = formState;

	const { data: products } = useProducts();
	const { data: attributes } = useAttributes();
	const { data: allValues } = useAttributeValues();

	const finishedProducts =
		products?.filter((p) => p.product_type === 'finished' || p.product_type === 'semi') || [];

	const { fields, append, remove } = useFieldArray({ control, name: 'attribute_values' });

	return (
		<>
			{errors.root?.serverError && (
				<Alert severity="error" sx={{ mb: 2 }}>
					{errors.root.serverError.message}
				</Alert>
			)}

			<FormSection title="Variant Details">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Controller
						name="product"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								options={finishedProducts}
								getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
								value={finishedProducts.find((p) => p.id === field.value) || null}
								onChange={(_, v) => field.onChange(v?.id ?? null)}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Product *"
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
									/>
								)}
							/>
						)}
					/>

					<Controller
						name="variant_code"
						control={control}
						render={({ field, fieldState }) => (
							<TextField
								{...field}
								label="Variant Code *"
								placeholder="e.g. 8IN-RED"
								error={!!fieldState.error}
								helperText={fieldState.error?.message}
								fullWidth
							/>
						)}
					/>

					<Controller
						name="sort_order"
						control={control}
						render={({ field, fieldState }) => (
							<TextField
								{...field}
								label="Sort Order"
								type="number"
								inputProps={{ min: 0 }}
								error={!!fieldState.error}
								helperText={fieldState.error?.message}
								fullWidth
								onChange={(e) => field.onChange(Number(e.target.value))}
							/>
						)}
					/>
				</div>

				<Controller
					name="notes"
					control={control}
					render={({ field }) => (
						<TextField {...field} label="Notes" multiline rows={2} fullWidth className="mt-4" />
					)}
				/>
			</FormSection>

			<FormSection title="Attributes">
				{errors.attribute_values && !Array.isArray(errors.attribute_values) && (
					<Alert severity="error" sx={{ mb: 1 }}>
						{(errors.attribute_values as { message?: string }).message}
					</Alert>
				)}

				<Stack gap={2}>
					{fields.map((field, index) => (
						<AttributeRow
							key={field.id}
							index={index}
							attributes={attributes || []}
							allValues={allValues}
							onRemove={() => remove(index)}
						/>
					))}

					<Button
						variant="outlined"
						size="small"
						startIcon={<FuseSvgIcon>lucide:plus</FuseSvgIcon>}
						onClick={() => append({ attribute_value_id: null as any })}
						sx={{ alignSelf: 'flex-start' }}
					>
						Add Attribute
					</Button>

					{fields.length > 0 && (
						<div>
							<Typography variant="caption" color="text.secondary">
								Variant name will be auto-generated from selected values
							</Typography>
							<Stack direction="row" gap={0.5} flexWrap="wrap" mt={0.5}>
								{fields.map((_, i) => {
									const vid = watch(`attribute_values.${i}.attribute_value_id`);
									const v = allValues?.find((x) => x.id === vid);
									return v ? (
										<Chip
											key={i}
											label={`${v.attribute_name}: ${v.value}`}
											size="small"
											color="primary"
											variant="outlined"
										/>
									) : null;
								})}
							</Stack>
						</div>
					)}
				</Stack>
			</FormSection>
		</>
	);
}

export default VariantForm;
