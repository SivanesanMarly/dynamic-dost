// src/app/(control-panel)/products/components/forms/ProductForm.tsx
import { Autocomplete, FormControl, FormLabel, TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { useParams } from 'react-router';
import { useCategories } from '../../api/hooks/useCategories';
import { useProductTypes } from '../../api/hooks/useProductTypes';
import { useUoms } from '../../api/hooks/useUoms';
import { useTaxes } from '@/app/(control-panel)/accounting/api/hooks/useTaxes';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.products;

function ProductForm() {
	const { productId } = useParams() as { productId: string };
	const { control, formState } = useFormContext();
	const { errors } = formState;

	const { data: categories, isLoading: categoriesLoading } = useCategories();
	const { data: productTypes } = useProductTypes();
	const { data: taxes, isLoading: taxesLoading } = useTaxes();
	const { data: uoms, isLoading: uomsLoading } = useUoms();

	const Wrapper = ({ children }: { children: React.ReactNode }) => <div className="flex flex-col gap-5">{children}</div>;
	void Wrapper; // keep TS quiet

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			{/* ---------- Main column ---------- */}
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard
					accent={accent}
					icon="lucide:info"
					title="Item identity"
					subtitle="Type, code, name and ledger mapping"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="product_type"
							control={control}
							render={({ field, fieldState }) => (
								<FormControl fullWidth error={!!fieldState.error}>
									<FormLabel>Item type</FormLabel>
									<Autocomplete
										options={productTypes || []}
										value={productTypes?.find((o) => o.value === field.value) || null}
										onChange={(_, v) => field.onChange(v?.value ?? '')}
										getOptionLabel={(o) => o.label}
										isOptionEqualToValue={(o, v) => o.value === v.value}
										renderInput={(params) => (
											<TextField
												{...params}
												placeholder="Select item type"
												error={!!fieldState.error}
												helperText={fieldState.error?.message}
												sx={inputSx}
											/>
										)}
									/>
								</FormControl>
							)}
						/>
						<Controller
							name="product_code"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Item code"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'Auto-generated'}
									slotProps={{ input: { readOnly: true } }}
									sx={{ ...inputSx, '& .MuiInputBase-root': { bgcolor: 'action.hover' } }}
								/>
							)}
						/>
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Name is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name"
									required fullWidth autoFocus
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="tally_ledger_name"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Tally ledger name"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'Used for accounting exports'}
									sx={inputSx}
								/>
							)}
						/>
					</div>
				</FormSectionCard>

				<FormSectionCard
					accent={accent}
					icon="lucide:layers"
					title="Category & UOM"
					subtitle="Group and base unit"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="category"
							control={control}
							render={({ field, fieldState }) => {
								const selected = categories?.find((o) => o.id === field.value) ?? null;
								return (
									<FormControl fullWidth error={!!fieldState.error}>
										<FormLabel>Category</FormLabel>
										<Autocomplete
											options={categories || []}
											value={selected}
											onChange={(_, v) => field.onChange(v?.id ?? undefined)}
											getOptionLabel={(o) => o.name}
											isOptionEqualToValue={(o, v) => o.id === v.id}
											loading={categoriesLoading}
											renderInput={(params) => (
												<TextField
													{...params}
													placeholder="Select category"
													error={!!fieldState.error}
													helperText={fieldState.error?.message}
													sx={inputSx}
												/>
											)}
										/>
									</FormControl>
								);
							}}
						/>
						<Controller
							name="base_uom"
							control={control}
							render={({ field, fieldState }) => {
								const selected = uoms?.find((o) => o.id === field.value) ?? null;
								return (
									<FormControl fullWidth error={!!fieldState.error}>
										<FormLabel>Base unit of measure</FormLabel>
										<Autocomplete
											options={uoms || []}
											value={selected}
											onChange={(_, v) => field.onChange(v?.id ?? undefined)}
											getOptionLabel={(o) => `${o.name} (${o.code})`}
											isOptionEqualToValue={(o, v) => o.id === v.id}
											loading={uomsLoading}
											renderInput={(params) => (
												<TextField
													{...params}
													placeholder="Select UOM"
													error={!!fieldState.error}
													helperText={fieldState.error?.message}
													sx={inputSx}
												/>
											)}
										/>
									</FormControl>
								);
							}}
						/>
					</div>
				</FormSectionCard>
			</div>

			{/* ---------- Side column ---------- */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:badge-dollar-sign" title="Pricing" subtitle="Purchase and selling price">
					<div className="flex flex-col gap-4">
						<Controller
							name="purchase_price"
							control={control}
							render={({ field }) => (
								<TextField
									{...field}
									label="Purchase price"
									type="number"
									fullWidth
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="selling_price"
							control={control}
							render={({ field }) => (
								<TextField
									{...field}
									label="Selling price"
									type="number"
									fullWidth
									sx={inputSx}
								/>
							)}
						/>
					</div>
				</FormSectionCard>

				<FormSectionCard accent={accent} icon="lucide:percent" title="Taxes" subtitle="Applicable tax rates">
					<Controller
						name="taxes"
						control={control}
						render={({ field, fieldState }) => {
							const selected = taxes?.filter((t) => field.value?.includes(t.id)) || [];
							return (
								<FormControl fullWidth error={!!fieldState.error}>
									<Autocomplete
										multiple
										options={taxes || []}
										value={selected}
										loading={taxesLoading}
										onChange={(_, v) => field.onChange(v.map((x) => x.id))}
										getOptionLabel={(o) => `${o.name} (${o.rate}%)`}
										isOptionEqualToValue={(o, v) => o.id === v.id}
										renderInput={(params) => (
											<TextField
												{...params}
												placeholder="Select taxes"
												error={!!fieldState.error}
												helperText={fieldState.error?.message}
												sx={inputSx}
											/>
										)}
									/>
								</FormControl>
							);
						}}
					/>
				</FormSectionCard>
			</div>
		</div>
	);
}

export default ProductForm;