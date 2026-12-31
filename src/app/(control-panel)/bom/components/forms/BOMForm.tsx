'use client';

import {
	Alert,
	Autocomplete,
	Box,
	Button,
	IconButton,
	MenuItem,
	Paper,
	Select,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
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
import { enqueueSnackbar } from 'notistack';

import { BOM } from '../../api/types';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useVariants } from '../../api/hooks/useVariants';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useCustomersMinimal } from '@/app/(control-panel)/customers/api/hooks/useCustomers';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ProductUOM } from '@/app/(control-panel)/products/api/types';
import {
	computePerPiece,
	formatSmartNum,
	PlannerMaterialRow,
	ProductionPlannerTable,
	RollCalcResult,
	ZipperRollCalculatorDialog
} from '../ui/BOMYieldCalculator';

function BOMForm() {
	const { control, formState, watch, setValue } = useFormContext<BOM>();
	const { errors } = formState;
	const { hasPermission } = useAppPermission();
	const canSeeClients = hasPermission([
		'admin',
		'sales',
		'accounts',
		'perm:customers.view',
		'perm:accounts.view',
		'perm:accounts.payment.view'
	]) as boolean;

	// Popup dialog opens automatically when user selects ROLL in UOM (or clicks Calculator icon on a row)
	const [rollDialogRowIdx, setRollDialogRowIdx] = useState<number | null>(null);

	const { data: products = [] } = useProducts();
	const { data: allUoms = [] } = useUoms();
	const { data: suppliers = [] } = useSuppliers();
	const { data: customersMinimal = [] } = useCustomersMinimal(canSeeClients);

	const selectedItemId = watch('item');
	const watchedItems = watch('bom_items');

	// Multi-type BOM: allow creating BOMs for ALL product/material types (Finished, Semi-Finished, Raw, Packing, etc.)
	const finishedProducts = useMemo(() => products, [products]);
	const rawProducts = useMemo(
		() => products.filter((p) => p.id !== selectedItemId),
		[products, selectedItemId]
	);

	const selectedFinishedItem = useMemo(
		() => finishedProducts.find((p) => p.id === selectedItemId) ?? null,
		[finishedProducts, selectedItemId]
	);

	const uomCodeById = useMemo(() => {
		const map = new Map<number, string>();
		for (const u of allUoms) {
			map.set(u.id, u.code);
		}
		return map;
	}, [allUoms]);

	const { data: variantsData } = useVariants(
		selectedItemId ? { product: selectedItemId, page_size: 200 } : undefined,
		{ enabled: !!selectedItemId }
	);
	const variants = variantsData?.results || [];

	const { fields, append, remove } = useFieldArray({ control, name: 'bom_items' });

	const getUomChoicesForProduct = (productId: number): { code: string; label: string; isPrimary?: boolean }[] => {
		const product = rawProducts.find((p) => p.id === productId);
		const seen = new Set<string>();
		const list: { code: string; label: string; isPrimary?: boolean }[] = [];

		// 1. Product's own base UOM first
		if (product?.base_uom) {
			const baseCode = uomCodeById.get(product.base_uom);
			if (baseCode && !seen.has(baseCode)) {
				seen.add(baseCode);
				list.push({ code: baseCode, label: `${baseCode} (Base)`, isPrimary: true });
			}
		}

		// 2. ProductUOM conversions if configured
		(product?.uom_conversions || []).forEach((u: ProductUOM) => {
			if (u.uom_code && !seen.has(u.uom_code)) {
				seen.add(u.uom_code);
				list.push({ code: u.uom_code, label: u.uom_code, isPrimary: u.is_primary });
			}
		});

		// 3. All active company UOMs (ROLL, PCS, KG, MTR, GRS, etc.)
		allUoms.forEach((u) => {
			if (u.code && !seen.has(u.code)) {
				seen.add(u.code);
				list.push({ code: u.code, label: `${u.code} – ${u.name}` });
			}
		});

		// 4. Fallback standard codes if UOM master hasn't loaded yet
		['ROLL', 'PCS', 'KG', 'MTR', 'g'].forEach((c) => {
			if (!seen.has(c)) {
				seen.add(c);
				list.push({ code: c, label: c });
			}
		});

		return list;
	};

	// Keep hidden weight_grams in exact sync whenever input_qty / output_pieces / wastage_percent changes
	const syncRowPerPiece = (index: number, nextInput?: number, nextOutput?: number, nextWaste?: number) => {
		const row = watchedItems?.[index];
		const inp = nextInput !== undefined ? nextInput : Number(row?.input_qty ?? 0);
		const out = nextOutput !== undefined ? nextOutput : Number(row?.output_pieces ?? 0);
		const waste = nextWaste !== undefined ? nextWaste : Number(row?.wastage_percent ?? 0);
		if (inp > 0 && out > 0) {
			const perPiece = computePerPiece(inp, out, waste);
			setValue(`bom_items.${index}.weight_grams`, perPiece.toFixed(6), { shouldDirty: true });
		}
	};

	const rollDialogMaterialName = useMemo(() => {
		if (rollDialogRowIdx === null) return undefined;
		const rmId = Number(watchedItems?.[rollDialogRowIdx]?.raw_material || 0);
		const prod = rawProducts.find((p) => p.id === rmId);
		return prod ? `${prod.name} (${prod.product_code})` : undefined;
	}, [rollDialogRowIdx, watchedItems, rawProducts]);

	const handleApplyRollCalc = (calc: RollCalcResult) => {
		if (rollDialogRowIdx === null) return;
		const idx = rollDialogRowIdx;
		setValue(`bom_items.${idx}.input_qty`, '1', { shouldDirty: true });
		setValue(`bom_items.${idx}.uom`, 'ROLL', { shouldDirty: true });
		setValue(`bom_items.${idx}.output_pieces`, String(calc.grossPiecesPerRoll), { shouldDirty: true });
		setValue(`bom_items.${idx}.wastage_percent`, String(calc.wastagePercent), { shouldDirty: true });
		setValue(`bom_items.${idx}.weight_grams`, calc.perPieceRolls.toFixed(6), { shouldDirty: true });
		setValue(`bom_items.${idx}.remarks`, calc.summaryRemark, { shouldDirty: true });
		enqueueSnackbar(
			`Row #${idx + 1} updated: 1 ROLL (${calc.rollLength}${calc.rollUnit}) → ${calc.grossPiecesPerRoll} pcs${calc.wastagePercent > 0 ? ` (+${calc.wastagePercent}% waste)` : ''}`,
			{ variant: 'success' }
		);
	};

	const plannerRows = useMemo<PlannerMaterialRow[]>(() => {
		return (watchedItems || [])
			.map((item, idx) => {
				const productId = Number(item?.raw_material || 0);
				const prod = rawProducts.find((p) => p.id === productId);
				const inp = Number(item?.input_qty ?? 0);
				const out = Number(item?.output_pieces ?? 0);
				const waste = Number(item?.wastage_percent ?? 0);
				const fallbackWg = Number(item?.weight_grams ?? 0);
				const perPieceQty = inp > 0 && out > 0 ? computePerPiece(inp, out, waste) : fallbackWg;
				return {
					key: `${productId || 'row'}-${idx}`,
					name: prod?.name || item?.raw_material_name || '',
					code: prod?.product_code || item?.raw_material_code || '',
					uom: item?.uom || 'PCS',
					inputQty: inp > 0 ? inp : fallbackWg > 0 ? fallbackWg : 1,
					outputPieces: out > 0 ? out : 1,
					wastagePercent: waste,
					perPieceQty
				};
			})
			.filter((r) => r.name && r.perPieceQty > 0);
	}, [watchedItems, rawProducts]);

	return (
		<>
			{errors.root?.serverError && (
				<Alert severity="error" sx={{ mb: 2 }}>
					{errors.root.serverError.message}
				</Alert>
			)}

			{/* Target Item / Material (supports all types: Finished, Semi-Finished, Raw, Packing) */}
			<FormSection title="1. Target Item / Material">
				<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
					<Controller
						name="item"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								options={finishedProducts}
								getOptionLabel={(o) => o.name}
								isOptionEqualToValue={(a, b) => a.id === b.id}
								value={finishedProducts.find((p) => p.id === field.value) || null}
								onChange={(_, v) => {
									field.onChange(v?.id ?? null);
									setValue('item_variant', null);
								}}
								noOptionsText="No products or materials found"
								renderOption={(props, option) => {
									const { key, ...optionProps } = props as any;
									return (
										<Box component="li" key={key} {...optionProps}>
											<div>
												<Typography variant="body2" fontWeight={600}>
													{option.name}
												</Typography>
												<Typography variant="caption" color="text.secondary">
													{option.product_code} · {option.product_type_display || option.product_type}
												</Typography>
											</div>
										</Box>
									);
								}}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Target Item / Material *"
										placeholder="Search any material, semi-finished, or finished item..."
										error={!!fieldState.error}
										helperText={fieldState.error?.message || 'Supports all material types (Finished, Semi-Finished, Raw, Packing)'}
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
												<Typography variant="body2" fontWeight={500}>
													{option.name}
												</Typography>
												<Typography variant="caption" color="text.secondary">
													{option.supplier_code}
												</Typography>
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

				{/* Customers — visible ONLY to Admin, Sales, and Accounts (hidden from managers) */}
				{canSeeClients && (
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
													<Typography variant="body2" fontWeight={500}>
														{option.name}
													</Typography>
													<Typography variant="caption" color="text.secondary">
														{option.customer_code}
													</Typography>
												</div>
											</Box>
										);
									}}
									renderInput={(params) => (
										<TextField
											{...params}
											size="small"
											label="Customers (optional)"
											placeholder={field.value?.length ? '' : 'Search customers…'}
											helperText="Link this BOM to one or more customers"
										/>
									)}
								/>
							)}
						/>
					</div>
				)}
			</FormSection>

			{/* Raw Materials with Practical Yield (1 Roll -> X Pieces) */}
			<FormSection title="2. Raw Materials & Practical Yield (1 Roll = How Many Pieces?)">
				<Alert severity="info" sx={{ py: 0.25, mb: 1.5 }}>
					Select <b>ROLL</b> in the <b>UOM</b> column to open the <b>Roll Meters → Pieces</b> popup and set
					your exact roll meters. For sliders &amp; stoppers, use <b>1 PCS → 1 piece</b>.
				</Alert>

				{errors.bom_items && !Array.isArray(errors.bom_items) && (
					<Alert severity="error" sx={{ mb: 1 }}>
						{(errors.bom_items as { message?: string }).message}
					</Alert>
				)}

				<TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
					<Table size="small">
						<TableHead>
							<TableRow sx={{ bgcolor: 'action.hover' }}>
								<TableCell sx={{ fontWeight: 700, width: 36 }}>#</TableCell>
								<TableCell sx={{ fontWeight: 700, minWidth: 230 }}>Raw Material *</TableCell>
								<TableCell sx={{ fontWeight: 700, width: 105 }}>Input Qty *</TableCell>
								<TableCell sx={{ fontWeight: 700, width: 125 }}>UOM *</TableCell>
								<TableCell sx={{ fontWeight: 700, width: 130 }}>Makes (Pieces) *</TableCell>
								<TableCell sx={{ fontWeight: 700, width: 100 }}>Waste %</TableCell>
								<TableCell sx={{ fontWeight: 700, minWidth: 165 }} align="right">
									Net Yield / Per Piece
								</TableCell>
								<TableCell sx={{ fontWeight: 700, minWidth: 150 }}>Remarks</TableCell>
								<TableCell width={80} align="center" />
							</TableRow>
						</TableHead>
						<TableBody>
							{fields.map((field, index) => {
								const row = watchedItems?.[index];
								const selectedProductId = Number(row?.raw_material) || 0;
								const uomChoices = getUomChoicesForProduct(selectedProductId);
								const inp = Number(row?.input_qty ?? 0);
								const out = Number(row?.output_pieces ?? 0);
								const waste = Number(row?.wastage_percent ?? 0);
								const fallbackWg = Number(row?.weight_grams ?? 0);
								const perPiece =
									inp > 0 && out > 0 ? computePerPiece(inp, out, waste) : fallbackWg;
								const netPcsPerUnit = perPiece > 0 ? 1 / perPiece : 0;
								const isRollRow = (row?.uom || '').toUpperCase() === 'ROLL';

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
														isOptionEqualToValue={(a, b) => a.id === b.id}
														value={rawProducts.find((p) => p.id === f.value) || null}
														onChange={(_, v) => {
															f.onChange(v?.id ?? 0);
															if (v) {
																const baseCode = uomCodeById.get(v.base_uom) || 'PCS';
																setValue(`bom_items.${index}.uom`, baseCode, {
																	shouldDirty: true
																});
																if (!Number(row?.input_qty)) {
																	setValue(`bom_items.${index}.input_qty`, '1', {
																		shouldDirty: true
																	});
																}
																if (!Number(row?.output_pieces)) {
																	setValue(`bom_items.${index}.output_pieces`, '1', {
																		shouldDirty: true
																	});
																}
																syncRowPerPiece(
																	index,
																	Number(row?.input_qty) || 1,
																	Number(row?.output_pieces) || 1,
																	Number(row?.wastage_percent) || 0
																);
																if (baseCode.toUpperCase() === 'ROLL') {
																	setRollDialogRowIdx(index);
																}
															}
														}}
														renderOption={(props, option) => {
															const { key, ...optionProps } = props as any;
															const baseCode = uomCodeById.get(option.base_uom);
															return (
																<Box component="li" key={key} {...optionProps}>
																	<div>
																		<Typography variant="body2" fontWeight={600}>
																			{option.name}
																		</Typography>
																		<Typography variant="caption" color="text.secondary">
																			{option.product_code}
																			{baseCode ? ` · Base UOM: ${baseCode}` : ''}
																		</Typography>
																	</div>
																</Box>
															);
														}}
														renderInput={(params) => (
															<TextField
																{...params}
																size="small"
																placeholder="Search raw material…"
																error={!!fieldState.error}
																helperText={fieldState.error?.message}
															/>
														)}
													/>
												)}
											/>
										</TableCell>

										{/* Input Qty */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.input_qty`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														value={f.value ?? '1'}
														onChange={(e) => {
															f.onChange(e.target.value);
															syncRowPerPiece(index, Number(e.target.value), undefined, undefined);
														}}
														size="small"
														type="number"
														placeholder="1"
														inputProps={{ min: 0.0001, step: 'any' }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														fullWidth
													/>
												)}
											/>
										</TableCell>

										{/* UOM — selecting ROLL opens the Roll Meters popup */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.uom`}
												control={control}
												render={({ field: f }) => (
													<Select
														{...f}
														value={f.value || ''}
														onChange={(e) => {
															const val = String(e.target.value || '');
															f.onChange(val);
															if (val.toUpperCase() === 'ROLL') {
																setRollDialogRowIdx(index);
															}
														}}
														size="small"
														fullWidth
														displayEmpty
													>
														<MenuItem value="" disabled>
															<em>UOM</em>
														</MenuItem>
														{uomChoices.map((u) => (
															<MenuItem key={u.code} value={u.code}>
																{u.label}
															</MenuItem>
														))}
													</Select>
												)}
											/>
										</TableCell>

										{/* Makes (Output Pieces) */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.output_pieces`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														value={f.value ?? '1'}
														onChange={(e) => {
															f.onChange(e.target.value);
															syncRowPerPiece(index, undefined, Number(e.target.value), undefined);
														}}
														size="small"
														type="number"
														placeholder="e.g. 300"
														inputProps={{ min: 0.0001, step: 'any' }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														fullWidth
													/>
												)}
											/>
										</TableCell>

										{/* Wastage % */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.wastage_percent`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														value={f.value ?? '0'}
														onChange={(e) => {
															f.onChange(e.target.value);
															syncRowPerPiece(index, undefined, undefined, Number(e.target.value));
														}}
														size="small"
														type="number"
														placeholder="0"
														inputProps={{ min: 0, max: 99, step: 0.5 }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														fullWidth
													/>
												)}
											/>
										</TableCell>

										{/* Live Calculated Net Yield & Per Piece */}
										<TableCell align="right">
											{perPiece > 0 ? (
												<Box>
													<Typography
														variant="body2"
														className="font-mono"
														sx={{ fontWeight: 800, color: 'success.main', fontSize: 12.5 }}
													>
														{formatSmartNum(netPcsPerUnit, 1)} pcs / 1 {row?.uom || 'unit'}
													</Typography>
													<Typography
														variant="caption"
														color="text.secondary"
														className="font-mono"
														sx={{ display: 'block', fontSize: 10.5 }}
													>
														{perPiece.toFixed(6)} {row?.uom || ''}/pc
													</Typography>
												</Box>
											) : (
												<Typography variant="caption" color="text.disabled">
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
														value={f.value ?? ''}
														size="small"
														placeholder="Optional note"
														fullWidth
													/>
												)}
											/>
										</TableCell>

										{/* Row Actions */}
										<TableCell align="center">
											<Stack direction="row" spacing={0.25} justifyContent="center">
												<Tooltip title="Set Roll Meters → Pieces">
													<IconButton
														size="small"
														color={isRollRow ? 'primary' : 'default'}
														onClick={() => setRollDialogRowIdx(index)}
													>
														<FuseSvgIcon size={16}>lucide:calculator</FuseSvgIcon>
													</IconButton>
												</Tooltip>
												<Tooltip title="Remove row">
													<IconButton
														size="small"
														color="error"
														onClick={() => remove(index)}
													>
														<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
													</IconButton>
												</Tooltip>
											</Stack>
										</TableCell>
									</TableRow>
								);
							})}

							{fields.length === 0 && (
								<TableRow>
									<TableCell colSpan={9} align="center">
										<Typography variant="body2" color="text.secondary" py={2.5}>
											No raw materials added yet. Click &quot;Add Raw Material&quot; below, then
											select <b>ROLL</b> in UOM to set roll meters.
										</Typography>
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>

				<Button
					className="mt-3"
					variant="outlined"
					size="small"
					startIcon={<FuseSvgIcon size={15}>lucide:plus</FuseSvgIcon>}
					onClick={() =>
						append({
							raw_material: 0 as any,
							supplier: null,
							input_qty: '1',
							output_pieces: '1',
							wastage_percent: '0',
							weight_grams: '1.000000',
							uom: '',
							remarks: ''
						})
					}
					sx={{ textTransform: 'none', fontWeight: 700 }}
				>
					Add Raw Material
				</Button>
			</FormSection>

			{/* ─── Practical Production Material Planner ──────────────────────────────────── */}
			{plannerRows.length > 0 && (
				<FormSection title="3. Practical Production Requirement Planner (Live Check)">
					<ProductionPlannerTable rows={plannerRows} defaultOrderQty={1000} />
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
							value={field.value ?? ''}
							label="Remarks"
							placeholder="Optional BOM notes"
							multiline
							rows={2}
							fullWidth
						/>
					)}
				/>
			</FormSection>

			{/* Roll Meters → Pieces Popup Dialog (opens automatically when user selects ROLL in UOM) */}
			<ZipperRollCalculatorDialog
				open={rollDialogRowIdx !== null}
				onClose={() => setRollDialogRowIdx(null)}
				finishedItemName={selectedFinishedItem?.name}
				materialName={rollDialogMaterialName}
				rowNumber={rollDialogRowIdx !== null ? rollDialogRowIdx + 1 : undefined}
				onApply={handleApplyRollCalc}
			/>
		</>
	);
}

export default BOMForm;
