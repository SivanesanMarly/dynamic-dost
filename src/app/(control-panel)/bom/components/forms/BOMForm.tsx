'use client';

import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	IconButton,
	MenuItem,
	Paper,
	Select,
	Table,
	TableBody,
	TableCell,
	TableFooter,
	TableHead,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FormSection from 'src/components/FormSection';
import { useMemo, useState } from 'react';

import { BOM } from '../../api/types';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useVariants } from '../../api/hooks/useVariants';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useCustomersMinimal } from '@/app/(control-panel)/customers/api/hooks/useCustomers';
import { ProductUOM } from '@/app/(control-panel)/products/api/types';

function BOMForm() {
	const { control, formState, watch, setValue } = useFormContext<BOM>();
	const { errors } = formState;
	const [numUnits, setNumUnits] = useState<number>(1);

	const { data: products } = useProducts();
	const { data: suppliers = [] } = useSuppliers();
	const { data: customersMinimal = [] } = useCustomersMinimal();
	const selectedItemId = watch('item');
	const watchedItems = watch('bom_items');

	const finishedProducts =
		products?.filter((p) => p.product_type === 'finished' || p.product_type === 'semi') || [];
	const rawProducts =
		products?.filter((p) => ['raw', 'semi', 'packing'].includes(p.product_type)) || [];

	const { data: variantsData } = useVariants(
		selectedItemId ? { product: selectedItemId, page_size: 200 } : undefined,
		{ enabled: !!selectedItemId }
	);
	const variants = variantsData?.results || [];

	const { fields, append, remove } = useFieldArray({ control, name: 'bom_items' });

	const getProductUOMOptions = (productId: number): ProductUOM[] => {
		const product = rawProducts.find((p) => p.id === productId);
		return product?.uom_conversions || [];
	};

	// ─── Summary ────────────────────────────────────────────────────────────────
	const summary = useMemo(() => {
		const byUom: Record<
			string,
			{ qty: number; weightGrams: number; isPrimary: boolean }
		> = {};
		let totalWeightGrams = 0;

		watchedItems?.forEach((item) => {
			const productId = Number(item.raw_material);
			const qty = parseFloat(item.weight_grams?.toString() || '0') || 0;
			if (!productId || !qty || !item.uom) return;

			const uomConv = getProductUOMOptions(productId).find(
				(u) => u.uom_code === item.uom
			);
			const weightPerUomUnit = uomConv ? parseFloat(uomConv.weight_grams) : 0;
			const rowWeightGrams = qty * weightPerUomUnit;

			if (!byUom[item.uom]) {
				byUom[item.uom] = {
					qty: 0,
					weightGrams: 0,
					isPrimary: uomConv?.is_primary ?? false
				};
			}
			byUom[item.uom].qty += qty;
			byUom[item.uom].weightGrams += rowWeightGrams;
			totalWeightGrams += rowWeightGrams;
		});

		return { byUom, totalWeightGrams };
	}, [watchedItems, rawProducts]);

	const hasSummary = Object.keys(summary.byUom).length > 0;

	return (
		<>
			{errors.root?.serverError && (
				<Alert
					severity="error"
					sx={{ mb: 2 }}
				>
					{errors.root.serverError.message}
				</Alert>
			)}

			{/* Finished Item */}
			<FormSection title="Finished Item">
				<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
					<Controller
						name="item"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								options={products || []}
								getOptionLabel={(o) => o.name}
								value={(products || []).find((p) => p.id === field.value) || null}
								onChange={(_, v) => {
									field.onChange(v?.id ?? null);
									setValue('item_variant', null);
								}}
								renderOption={(props, option) => {
									const { key, ...optionProps } = props as any;
									return (
										<Box component="li" key={key} {...optionProps}>
											<div>
												<Typography variant="body1" fontWeight={500}>{option.name}</Typography>
												<Typography variant="caption" color="text.secondary">{option.product_code}</Typography>
											</div>
										</Box>
									);
								}}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Item *"
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
									/>
								)}
							/>
						)}
					/>

					<Controller
						name="item_variant"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								disabled={!selectedItemId}
								options={variants}
								getOptionLabel={(o) => o.variant_name}
								value={variants.find((v) => v.id === field.value) || null}
								onChange={(_, v) => field.onChange(v?.id ?? null)}
								loading={!variantsData && !!selectedItemId}
								noOptionsText={selectedItemId ? 'No variants found' : 'Select a finished item first'}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Variant (optional)"
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
									/>
								)}
							/>
						)}
					/>

					<Controller
						name="supplier"
						control={control}
						render={({ field }) => (
							<Autocomplete
								options={suppliers}
								getOptionLabel={(o) => o.name}
								value={suppliers.find((s) => s.id === field.value) || null}
								onChange={(_, v) => field.onChange(v?.id ?? null)}
								renderOption={(props, option) => {
									const { key, ...optionProps } = props as any;
									return (
										<Box component="li" key={key} {...optionProps}>
											<div>
												<Typography variant="body1" fontWeight={500}>{option.name}</Typography>
												<Typography variant="caption" color="text.secondary">{option.supplier_code}</Typography>
											</div>
										</Box>
									);
								}}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Supplier (optional)"
									/>
								)}
							/>
						)}
					/>
				</div>

				{/* Customers — multi-select, full width */}
				<div className="mt-4">
					<Controller
						name="customers"
						control={control}
						render={({ field }) => (
							<Autocomplete
								multiple
								options={customersMinimal}
								getOptionLabel={(o) => o.name}
								value={customersMinimal.filter((c) => (field.value || []).includes(c.id))}
								onChange={(_, v) => field.onChange(v.map((c) => c.id))}
								renderOption={(props, option) => {
									const { key, ...optionProps } = props as any;
									return (
										<Box component="li" key={key} {...optionProps}>
											<div>
												<Typography variant="body1" fontWeight={500}>{option.name}</Typography>
												<Typography variant="caption" color="text.secondary">{option.customer_code}</Typography>
											</div>
										</Box>
									);
								}}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Customers (optional)"
										placeholder={field.value?.length ? '' : 'Search customers…'}
										helperText="Link this BOM to one or more customers"
									/>
								)}
							/>
						)}
					/>
				</div>
			</FormSection>

			{/* Raw Materials */}
			<FormSection title="Raw Materials">
				{errors.bom_items && !Array.isArray(errors.bom_items) && (
					<Alert
						severity="error"
						sx={{ mb: 1 }}
					>
						{(errors.bom_items as { message?: string }).message}
					</Alert>
				)}

				<Paper variant="outlined">
					<Table size="small">
						<TableHead>
							<TableRow>
								<TableCell>#</TableCell>
								<TableCell sx={{ minWidth: 240 }}>Raw Material *</TableCell>
								<TableCell sx={{ minWidth: 200 }}>Supplier</TableCell>
								<TableCell sx={{ minWidth: 120 }}>Quantity *</TableCell>
								<TableCell sx={{ minWidth: 140 }}>UOM *</TableCell>
								<TableCell sx={{ minWidth: 130 }} align="right">
									Weight / Unit
								</TableCell>
								<TableCell sx={{ minWidth: 160 }}>Remarks</TableCell>
								<TableCell width={50} />
							</TableRow>
						</TableHead>
						<TableBody>
							{fields.map((field, index) => {
								const selectedProductId = Number(watchedItems?.[index]?.raw_material) || 0;
								const selectedUomCode = watchedItems?.[index]?.uom;
								const uomOptions = selectedProductId
									? getProductUOMOptions(selectedProductId)
									: [];
								const matchedUOM = uomOptions.find(
									(u) => u.uom_code === selectedUomCode
								);
								const qty =
									parseFloat(
										watchedItems?.[index]?.weight_grams?.toString() || '0'
									) || 0;
								const weightPerUomUnit = matchedUOM
									? parseFloat(matchedUOM.weight_grams)
									: null;

								return (
									<TableRow key={field.id}>
										<TableCell>{index + 1}</TableCell>

										{/* Raw Material */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.raw_material`}
												control={control}
												render={({ field: f, fieldState }) => (
													<Autocomplete
														options={rawProducts}
														getOptionLabel={(o) => o.name}
														value={
															rawProducts.find((p) => p.id === f.value) ||
															null
														}
														onChange={(_, v) => {
															f.onChange(v?.id ?? null);
															setValue(`bom_items.${index}.uom`, '');
														}}
														renderOption={(props, option) => {
															const { key, ...optionProps } = props as any;
															return (
																<Box component="li" key={key} {...optionProps}>
																	<div>
																		<Typography variant="body2" fontWeight={500}>{option.name}</Typography>
																		<Typography variant="caption" color="text.secondary">{option.product_code}</Typography>
																	</div>
																</Box>
															);
														}}
														renderInput={(params) => (
															<TextField
																{...params}
																size="small"
																placeholder="Search material…"
																error={!!fieldState.error}
																helperText={fieldState.error?.message}
															/>
														)}
													/>
												)}
											/>
										</TableCell>

										{/* Supplier */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.supplier`}
												control={control}
												render={({ field: f }) => (
													<Autocomplete
														options={suppliers}
														getOptionLabel={(o) => o.name}
														value={suppliers.find((s) => s.id === f.value) || null}
														onChange={(_, v) => f.onChange(v?.id ?? null)}
														renderOption={(props, option) => {
															const { key, ...optionProps } = props as any;
															return (
																<Box component="li" key={key} {...optionProps}>
																	<div>
																		<Typography variant="body2" fontWeight={500}>{option.name}</Typography>
																		<Typography variant="caption" color="text.secondary">{option.supplier_code}</Typography>
																	</div>
																</Box>
															);
														}}
														renderInput={(params) => (
															<TextField
																{...params}
																size="small"
																placeholder="Search supplier…"
															/>
														)}
													/>
												)}
											/>
										</TableCell>

										{/* Quantity */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.weight_grams`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														size="small"
														type="number"
														inputProps={{ min: 0, step: '0.001' }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														fullWidth
													/>
												)}
											/>
										</TableCell>

										{/* UOM — dynamic from ProductUOM conversions */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.uom`}
												control={control}
												render={({ field: f }) =>
													uomOptions.length > 0 ? (
														<Select
															{...f}
															size="small"
															fullWidth
															displayEmpty
														>
															<MenuItem
																value=""
																disabled
															>
																<em>Select UOM</em>
															</MenuItem>
															{uomOptions.map((u) => (
																<MenuItem
																	key={u.id}
																	value={u.uom_code}
																>
																	{u.uom_code}
																	{u.is_primary && (
																		<Typography
																			component="span"
																			variant="caption"
																			color="warning.main"
																			sx={{ ml: 0.5 }}
																		>
																			★
																		</Typography>
																	)}
																</MenuItem>
															))}
														</Select>
													) : (
														<Select
															{...f}
															size="small"
															fullWidth
															displayEmpty
															disabled={!selectedProductId}
														>
															<MenuItem
																value=""
																disabled
															>
																<em>
																	{selectedProductId
																		? 'No UOMs configured'
																		: 'Select product first'}
																</em>
															</MenuItem>
															<MenuItem value="g">g</MenuItem>
															<MenuItem value="pcs">pcs</MenuItem>
														</Select>
													)
												}
											/>
										</TableCell>

										{/* Computed weight for this row */}
										<TableCell align="right">
											{weightPerUomUnit !== null && qty > 0 ? (
												<Typography
													variant="caption"
													color="text.secondary"
													className="font-mono"
												>
													{(qty * weightPerUomUnit).toLocaleString(undefined, {
														maximumFractionDigits: 2
													})}{' '}
													g
												</Typography>
											) : (
												<Typography
													variant="caption"
													color="text.disabled"
												>
													—
												</Typography>
											)}
										</TableCell>

										{/* Remarks */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.remarks`}
												control={control}
												render={({ field: f }) => (
													<TextField
														{...f}
														size="small"
														placeholder="Optional"
														fullWidth
													/>
												)}
											/>
										</TableCell>

										<TableCell>
											<Tooltip title="Remove">
												<IconButton
													size="small"
													color="error"
													onClick={() => remove(index)}
												>
													<FuseSvgIcon fontSize="small">
														lucide:trash-2
													</FuseSvgIcon>
												</IconButton>
											</Tooltip>
										</TableCell>
									</TableRow>
								);
							})}

							{fields.length === 0 && (
								<TableRow>
									<TableCell
										colSpan={8}
										align="center"
									>
										<Typography
											variant="body2"
											color="text.secondary"
											py={2}
										>
											No raw materials added yet
										</Typography>
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</Paper>

				<Button
					className="mt-3"
					variant="outlined"
					size="small"
					startIcon={<FuseSvgIcon>lucide:plus</FuseSvgIcon>}
					onClick={() =>
						append({ raw_material: 0 as any, supplier: null, weight_grams: '', uom: '', remarks: '' })
					}
				>
					Add Raw Material
				</Button>
			</FormSection>

			{/* ─── Total Raw Material Summary ─────────────────────────────────────── */}
			{hasSummary && (
				<FormSection title="Total Raw Material">
					{/* No. of Units scaler */}
					<div className="flex items-center gap-3 mb-4">
						<Typography
							variant="body2"
							fontWeight={500}
						>
							No. of Units:
						</Typography>
						<TextField
							size="small"
							type="number"
							value={numUnits}
							onChange={(e) =>
								setNumUnits(Math.max(1, parseInt(e.target.value) || 1))
							}
							slotProps={{ htmlInput: { min: 1, step: 1 } }}
							sx={{ width: 110 }}
						/>
						<Typography
							variant="caption"
							color="text.secondary"
						>
							Multiply BOM quantities by this factor to plan production
						</Typography>
					</div>

					<Paper variant="outlined">
						<Table size="small">
							<TableHead>
								<TableRow>
									<TableCell>UOM</TableCell>
									<TableCell align="right">Qty / Unit</TableCell>
									<TableCell align="right">
										Total Qty&nbsp;
										<Typography
											component="span"
											variant="caption"
											color="text.secondary"
										>
											(×{numUnits})
										</Typography>
									</TableCell>
									<TableCell align="right">Weight / Unit (g)</TableCell>
									<TableCell align="right">
										Total Weight (g)&nbsp;
										<Typography
											component="span"
											variant="caption"
											color="text.secondary"
										>
											(×{numUnits})
										</Typography>
									</TableCell>
								</TableRow>
							</TableHead>

							<TableBody>
								{Object.entries(summary.byUom).map(([uomCode, data]) => (
									<TableRow key={uomCode}>
										<TableCell>
											<Chip
												label={uomCode}
												size="small"
												color={data.isPrimary ? 'warning' : 'default'}
												variant={data.isPrimary ? 'filled' : 'outlined'}
											/>
										</TableCell>
										<TableCell align="right">
											<span className="font-mono">
												{data.qty.toLocaleString(undefined, {
													maximumFractionDigits: 4
												})}
											</span>
										</TableCell>
										<TableCell align="right">
											<span className="font-mono font-semibold">
												{(data.qty * numUnits).toLocaleString(undefined, {
													maximumFractionDigits: 4
												})}
											</span>
										</TableCell>
										<TableCell align="right">
											<span className="font-mono text-gray-500">
												{data.weightGrams > 0
													? data.weightGrams.toLocaleString(undefined, {
															maximumFractionDigits: 2
													  })
													: '—'}
											</span>
										</TableCell>
										<TableCell align="right">
											<span className="font-mono font-semibold">
												{data.weightGrams > 0
													? (data.weightGrams * numUnits).toLocaleString(
															undefined,
															{ maximumFractionDigits: 2 }
													  )
													: '—'}
											</span>
										</TableCell>
									</TableRow>
								))}
							</TableBody>

							<TableFooter>
								<TableRow>
									<TableCell colSpan={3}>
										<Typography
											variant="subtitle2"
											fontWeight={600}
										>
											Grand Total Weight
										</Typography>
									</TableCell>
									<TableCell align="right">
										<Typography
											variant="subtitle2"
											className="font-mono"
										>
											{summary.totalWeightGrams.toLocaleString(undefined, {
												maximumFractionDigits: 2
											})}{' '}
											g
										</Typography>
										<Typography variant="caption" color="text.secondary" className="font-mono" display="block">
											{(summary.totalWeightGrams / 1000).toLocaleString(undefined, {
												minimumFractionDigits: 3,
												maximumFractionDigits: 3
											})}{' '}
											kg
										</Typography>
									</TableCell>
									<TableCell align="right">
										<Typography
											variant="subtitle2"
											fontWeight={700}
											className="font-mono"
											color="primary"
										>
											{(summary.totalWeightGrams * numUnits).toLocaleString(
												undefined,
												{ maximumFractionDigits: 2 }
											)}{' '}
											g
										</Typography>
										<Typography variant="caption" color="primary.main" className="font-mono" display="block">
											{(summary.totalWeightGrams * numUnits / 1000).toLocaleString(undefined, {
												minimumFractionDigits: 3,
												maximumFractionDigits: 3
											})}{' '}
											kg
										</Typography>
									</TableCell>
								</TableRow>
							</TableFooter>
						</Table>
					</Paper>
				</FormSection>
			)}

			{/* Notes */}
			<FormSection title="Notes">
				<Controller
					name="remarks"
					control={control}
					render={({ field }) => (
						<TextField
							{...field}
							label="Remarks"
							multiline
							rows={3}
							fullWidth
						/>
					)}
				/>
			</FormSection>
		</>
	);
}

export default BOMForm;
