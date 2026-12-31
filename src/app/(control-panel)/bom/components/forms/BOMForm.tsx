'use client';

import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	Collapse,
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
import { ProductUOM } from '@/app/(control-panel)/products/api/types';
import {
	computePerPiece,
	formatSmartNum,
	PlannerMaterialRow,
	ProductionPlannerTable,
	RollCalcResult,
	ZipperRollCalculatorCard
} from '../ui/BOMYieldCalculator';

function BOMForm() {
	const { control, formState, watch, setValue } = useFormContext<BOM>();
	const { errors } = formState;

	const [showRollCalc, setShowRollCalc] = useState(true);
	const [calcTargetIndex, setCalcTargetIndex] = useState<number | null>(null);

	const { data: products = [] } = useProducts();
	const { data: allUoms = [] } = useUoms();
	const { data: suppliers = [] } = useSuppliers();
	const { data: customersMinimal = [] } = useCustomersMinimal();

	const selectedItemId = watch('item');
	const watchedItems = watch('bom_items');

	const finishedProducts = useMemo(
		() => products.filter((p) => p.product_type === 'finished' || p.product_type === 'semi'),
		[products]
	);
	const rawProducts = useMemo(
		() => products.filter((p) => ['raw', 'semi', 'packing'].includes(p.product_type || '')),
		[products]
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

	// Find best roll row to apply calculator output to
	const resolvedCalcTargetIdx = useMemo(() => {
		if (calcTargetIndex !== null && calcTargetIndex < fields.length) return calcTargetIndex;
		const rollIdx = (watchedItems || []).findIndex(
			(it) => (it?.uom || '').toUpperCase() === 'ROLL'
		);
		if (rollIdx >= 0) return rollIdx;
		return fields.length > 0 ? 0 : null;
	}, [calcTargetIndex, fields.length, watchedItems]);

	const targetRowProductName = useMemo(() => {
		if (resolvedCalcTargetIdx === null) return undefined;
		const rmId = Number(watchedItems?.[resolvedCalcTargetIdx]?.raw_material || 0);
		const prod = rawProducts.find((p) => p.id === rmId);
		return prod ? `Row #${resolvedCalcTargetIdx + 1} (${prod.product_code})` : `Row #${resolvedCalcTargetIdx + 1}`;
	}, [resolvedCalcTargetIdx, watchedItems, rawProducts]);

	const handleApplyRollCalc = (calc: RollCalcResult) => {
		if (resolvedCalcTargetIdx === null) {
			// Automatically append a new tape roll row if table is empty
			const defaultTape = rawProducts.find(
				(p) =>
					uomCodeById.get(p.base_uom)?.toUpperCase() === 'ROLL' ||
					p.name.toLowerCase().includes('tape')
			);
			append({
				raw_material: defaultTape?.id ?? (0 as any),
				supplier: null,
				input_qty: '1',
				output_pieces: String(calc.grossPiecesPerRoll),
				wastage_percent: String(calc.wastagePercent),
				weight_grams: calc.perPieceRolls.toFixed(6),
				uom: 'ROLL',
				remarks: calc.summaryRemark
			});
			enqueueSnackbar(
				`Added Roll row: 1 ROLL → ${calc.grossPiecesPerRoll} pcs (+${calc.wastagePercent}% waste = ${Math.floor(calc.netPiecesPerRoll)} net pcs/roll)`,
				{ variant: 'success' }
			);
			return;
		}

		const idx = resolvedCalcTargetIdx;
		setValue(`bom_items.${idx}.input_qty`, '1', { shouldDirty: true });
		setValue(`bom_items.${idx}.uom`, 'ROLL', { shouldDirty: true });
		setValue(`bom_items.${idx}.output_pieces`, String(calc.grossPiecesPerRoll), { shouldDirty: true });
		setValue(`bom_items.${idx}.wastage_percent`, String(calc.wastagePercent), { shouldDirty: true });
		setValue(`bom_items.${idx}.weight_grams`, calc.perPieceRolls.toFixed(6), { shouldDirty: true });
		setValue(`bom_items.${idx}.remarks`, calc.summaryRemark, { shouldDirty: true });
		enqueueSnackbar(
			`Applied to Row #${idx + 1}: 1 ROLL → ${calc.grossPiecesPerRoll} pcs (+${calc.wastagePercent}% waste)`,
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

			{/* Finished Item */}
			<FormSection title="1. Finished Zipper / Product">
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
								noOptionsText="No finished or semi-finished products found"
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
										label="Finished Item *"
										placeholder="Search finished zipper or item..."
										error={!!fieldState.error}
										helperText={fieldState.error?.message || 'Only finished / semi-finished products are shown'}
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
			</FormSection>

			{/* Raw Materials with Practical Yield (1 Roll -> X Pieces) */}
			<FormSection title="2. Raw Materials & Practical Yield (1 Roll = How Many Pieces?)">
				<Stack
					direction={{ xs: 'column', sm: 'row' }}
					justifyContent="space-between"
					alignItems={{ sm: 'center' }}
					spacing={1}
					sx={{ mb: 1.5 }}
				>
					<Alert severity="info" sx={{ py: 0.25, flex: 1 }}>
						Enter materials the way your factory works — e.g. <b>1 ROLL → 308 pieces (+5% waste)</b> for
						zipper tape, or <b>1 PCS → 1 piece</b> for sliders &amp; stoppers. The exact per-piece rate is
						calculated automatically at 6-decimal accuracy.
					</Alert>
					<Button
						size="small"
						variant={showRollCalc ? 'contained' : 'outlined'}
						color="primary"
						startIcon={<FuseSvgIcon size={15}>lucide:calculator</FuseSvgIcon>}
						onClick={() => setShowRollCalc((v) => !v)}
						sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
					>
						{showRollCalc ? 'Hide Roll Calculator' : 'Open Roll Calculator'}
					</Button>
				</Stack>

				<Collapse in={showRollCalc} sx={{ mb: 2 }}>
					<ZipperRollCalculatorCard
						finishedItemName={selectedFinishedItem?.name}
						targetRowLabel={targetRowProductName}
						onApply={handleApplyRollCalc}
					/>
				</Collapse>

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
								<TableCell sx={{ fontWeight: 700, width: 120 }}>UOM *</TableCell>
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
								const isCalcTarget = resolvedCalcTargetIdx === index;

								return (
									<TableRow
										key={field.id}
										sx={
											isCalcTarget && showRollCalc
												? { bgcolor: 'rgba(37, 99, 235, 0.04)' }
												: undefined
										}
									>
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
																	// For ROLL materials default to calculator suggestion or 1; for PCS default to 1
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

										{/* UOM */}
										<TableCell>
											<Controller
												name={`bom_items.${index}.uom`}
												control={control}
												render={({ field: f }) => (
													<Select
														{...f}
														value={f.value || ''}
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
												<Tooltip title="Use Roll Calculator for this row">
													<IconButton
														size="small"
														color={isCalcTarget && showRollCalc ? 'primary' : 'default'}
														onClick={() => {
															setCalcTargetIndex(index);
															setShowRollCalc(true);
														}}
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
											No raw materials added yet. Click &quot;Add Raw Material&quot; or apply from
											the Roll Calculator above.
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
							placeholder="e.g. 200m roll (7874&quot;) · 24&quot; Open-End + 1.5&quot; margin"
							multiline
							rows={2}
							fullWidth
						/>
					)}
				/>
			</FormSection>
		</>
	);
}

export default BOMForm;
