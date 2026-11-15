'use client';

import { useEffect, useMemo } from 'react';
import { useFormContext, useFieldArray, Controller } from 'react-hook-form';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	Divider,
	IconButton,
	Paper,
	MenuItem,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

import { SalesOrderFormValues } from '../../api/schemas';
import { useCustomers, useCustomer } from '@/app/(control-panel)/customers/api/hooks/useCustomers';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useVariants } from '@/app/(control-panel)/bom/api/hooks/useVariants';
import { useTaxes } from '@/app/(control-panel)/accounting/api/hooks/useTaxes';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';
import api from '@/utils/api';

const accent = ADMIN_ACCENTS.salesOrders;

const PRIORITY_OPTIONS = [
	{ value: 'low',    label: 'Low' },
	{ value: 'normal', label: 'Normal' },
	{ value: 'high',   label: 'High' },
	{ value: 'urgent', label: 'Urgent' }
];

const CHARGE_TYPE_OPTIONS = [
	{ value: 'addition',  label: 'Addition' },
	{ value: 'deduction', label: 'Deduction' }
];
const CALC_TYPE_OPTIONS = [
	{ value: 'fixed',      label: 'Fixed amount' },
	{ value: 'percentage', label: 'Percentage (%)' }
];

/* ───────────────────────── Line item row ───────────────────────── */
function SalesOrderLineItem({
	index,
	remove,
	customerId
}: {
	index: number;
	remove: (i: number) => void;
	customerId?: number;
}) {
	const { control, watch, setValue } = useFormContext<SalesOrderFormValues>();
	const { data: products = [] } = useProducts();
	const { data: uoms = [] } = useUoms();

	const finishedProducts = useMemo(
		() => products.filter((p) => p.product_type === 'finished' || p.product_type === 'semi'),
		[products]
	);

	const itemId   = watch(`items.${index}.item`);
	const uomId    = watch(`items.${index}.uom`);
	const quantity = watch(`items.${index}.quantity`);
	const rate     = watch(`items.${index}.rate`);

	const { data: variantsPage } = useVariants(
		{ product: itemId, page_size: 200 },
		{ enabled: !!itemId }
	);
	const variants = variantsPage?.results || [];

	useEffect(() => {
		if (!itemId) return;
		const prod = products.find((p) => p.id === itemId);
		if (prod?.base_uom && !uomId) {
			setValue(`items.${index}.uom`, prod.base_uom);
		}
	}, [itemId]); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => {
		if (!customerId || !itemId || !uomId) return;
		api
			.get('sales/customer-item-rates/active-rate/', {
				searchParams: {
					customer: String(customerId),
					product: String(itemId),
					uom: String(uomId)
				}
			})
			.json<{ rate: string; source: string }>()
			.then((res) => {
				setValue(`items.${index}.rate`, Number(res.rate));
				setValue(
					`items.${index}.rate_source`,
					res.source === 'customer_rate' ? 'customer_rate' : 'manual_override'
				);
			})
			.catch(() => {});
	}, [customerId, itemId, uomId]); // eslint-disable-line react-hooks/exhaustive-deps

	const amount = Number(quantity || 0) * Number(rate || 0);

	return (
		<TableRow>
			<TableCell sx={{ width: 36, textAlign: 'center', color: 'text.secondary', fontSize: 12 }}>
				{index + 1}
			</TableCell>

			<TableCell sx={{ minWidth: 200 }}>
				<Controller
					name={`items.${index}.item`}
					control={control}
					render={({ field, fieldState }) => (
						<Autocomplete
							options={finishedProducts}
							getOptionLabel={(o) => `${o.product_code} – ${o.name}`}
							isOptionEqualToValue={(o, v) => o.id === v.id}
							value={finishedProducts.find((p) => p.id === field.value) ?? null}
							onChange={(_, v) => {
								field.onChange(v?.id ?? null);
								setValue(`items.${index}.item_name`, v?.name ?? '');
								setValue(`items.${index}.item_code`, v?.product_code ?? '');
								setValue(`items.${index}.item_variant`, null);
								setValue(`items.${index}.uom`, undefined as any);
							}}
							renderInput={(params) => (
								<TextField
									{...params}
									size="small"
									placeholder="Select item"
									error={!!fieldState.error}
									sx={inputSx}
								/>
							)}
						/>
					)}
				/>
			</TableCell>

			<TableCell sx={{ minWidth: 160 }}>
				<Controller
					name={`items.${index}.item_variant`}
					control={control}
					render={({ field }) => (
						<Autocomplete
							options={variants}
							getOptionLabel={(o) => o.variant_name}
							isOptionEqualToValue={(o, v) => o.id === v.id}
							value={variants.find((v) => v.id === field.value) ?? null}
							onChange={(_, v) => field.onChange(v?.id ?? null)}
							disabled={!itemId}
							renderInput={(params) => (
								<TextField {...params} size="small" placeholder="Variant (opt.)" sx={inputSx} />
							)}
						/>
					)}
				/>
			</TableCell>

			<TableCell sx={{ width: 110 }}>
				<Controller
					name={`items.${index}.quantity`}
					control={control}
					render={({ field, fieldState }) => (
						<TextField
							{...field}
							size="small"
							type="number"
							slotProps={{ htmlInput: { min: 0, step: 'any' } }}
							error={!!fieldState.error}
							fullWidth
							sx={inputSx}
						/>
					)}
				/>
			</TableCell>

			<TableCell sx={{ width: 140 }}>
				<Controller
					name={`items.${index}.uom`}
					control={control}
					render={({ field, fieldState }) => (
						<Autocomplete
							options={uoms}
							getOptionLabel={(o) => o.code}
							isOptionEqualToValue={(o, v) => o.id === v.id}
							value={uoms.find((u) => u.id === field.value) ?? null}
							onChange={(_, v) => field.onChange(v?.id ?? null)}
							renderInput={(params) => (
								<TextField
									{...params}
									size="small"
									placeholder="UOM"
									error={!!fieldState.error}
									sx={inputSx}
								/>
							)}
						/>
					)}
				/>
			</TableCell>

			<TableCell sx={{ width: 120 }}>
				<Controller
					name={`items.${index}.rate`}
					control={control}
					render={({ field, fieldState }) => (
						<TextField
							{...field}
							size="small"
							type="number"
							slotProps={{ htmlInput: { min: 0, step: 'any' } }}
							error={!!fieldState.error}
							fullWidth
							sx={inputSx}
						/>
					)}
				/>
			</TableCell>

			<TableCell align="right" sx={{ width: 110 }}>
				<Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13 }}>
					{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
				</Typography>
			</TableCell>

			<TableCell sx={{ minWidth: 140 }}>
				<Controller
					name={`items.${index}.remarks`}
					control={control}
					render={({ field }) => (
						<TextField {...field} size="small" placeholder="Remarks" fullWidth sx={inputSx} />
					)}
				/>
			</TableCell>

			<TableCell sx={{ width: 40 }}>
				<Tooltip title="Remove line">
					<IconButton size="small" color="error" onClick={() => remove(index)}>
						<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
					</IconButton>
				</Tooltip>
			</TableCell>
		</TableRow>
	);
}

/* ───────────────────────── Main form ───────────────────────── */
function SalesOrderForm() {
	const {
		control,
		watch,
		setValue,
		formState: { errors }
	} = useFormContext<SalesOrderFormValues>();
	const { fields, append, remove } = useFieldArray({ control, name: 'items' });
	const { fields: chargeFields, append: appendCharge, remove: removeCharge } = useFieldArray({
		control,
		name: 'charges'
	});

	const { data: customers = [] } = useCustomers();
	const { data: taxes = [] } = useTaxes(true);
	const customerId = watch('customer');
	const { data: selectedCustomer } = useCustomer(customerId!);
	const contacts = selectedCustomer?.contacts || [];

	const items = watch('items') || [];
	const selectedTaxIds = watch('tax_ids') || [];
	const chargeRows = watch('charges') || [];

	const subTotal = items.reduce(
		(sum, it) => sum + Number(it.quantity || 0) * Number(it.rate || 0),
		0
	);

	const chargesTotal = chargeRows.reduce((sum, ch) => {
		const r = Number(ch.rate || 0);
		const amt = ch.calculation_type === 'percentage' ? (subTotal * r) / 100 : r;
		return sum + (ch.charge_type === 'deduction' ? -amt : amt);
	}, 0);

	const taxBase = subTotal + chargesTotal;
	const selectedTaxes = taxes.filter((t) => selectedTaxIds.includes(t.id));
	const taxTotal = selectedTaxes.reduce(
		(sum, t) => sum + (taxBase * Number(t.rate)) / 100,
		0
	);

	const preTotal = taxBase + taxTotal;
	const roundOff = parseFloat((Math.round(preTotal) - preTotal).toFixed(2));

	useEffect(() => {
		setValue('round_off', roundOff);
	}, [preTotal]); // eslint-disable-line react-hooks/exhaustive-deps

	const grandTotal = preTotal + roundOff;

	function addLine() {
		append({
			item: undefined as any,
			item_variant: null,
			quantity: 1,
			uom: undefined as any,
			rate: 0,
			rate_source: 'manual_override',
			remarks: ''
		});
	}

	return (
		<div className="flex flex-col gap-5">
			{/* ── PI note ── */}
			<Alert
				severity="info"
				icon={<FuseSvgIcon size={20}>lucide:file-text</FuseSvgIcon>}
				sx={{ borderRadius: 3 }}
			>
				<Typography variant="body2" fontWeight={700} sx={{ mb: 0.25 }}>
					Proforma Invoice (PI)
				</Typography>
				<Typography variant="caption">
					A Proforma Invoice is a preliminary bill of sale sent to the customer <strong>before</strong> goods
					are delivered. It confirms order details — items, quantities, pricing, and terms — but is not a
					demand for payment. The PI number (e.g. PI-20241015-0001) is auto-assigned when you save. Use{' '}
					<strong>Terms &amp; Conditions</strong> below to add payment or delivery terms for the customer.
				</Typography>
			</Alert>

			{/* ── Order details ── */}
			<FormSectionCard
				accent={accent}
				icon="lucide:file-text"
				title="Order details"
				subtitle="Customer, dates, priority and terms"
			>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{/* Customer */}
					<Controller
						name="customer"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								options={customers}
								getOptionLabel={(o) => `${o.customer_code} – ${o.name}`}
								isOptionEqualToValue={(o, v) => o.id === v.id}
								value={customers.find((c) => c.id === field.value) ?? null}
								onChange={(_, v) => {
									field.onChange(v?.id ?? null);
									setValue('sales_staff', null);
								}}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Customer *"
										size="small"
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									/>
								)}
							/>
						)}
					/>

					{/* Sales staff */}
					<Controller
						name="sales_staff"
						control={control}
						render={({ field }) => (
							<Autocomplete
								options={contacts}
								getOptionLabel={(o: any) =>
									`${o.name}${o.designation ? ` (${o.designation})` : ''}`
								}
								isOptionEqualToValue={(o: any, v: any) => o.id === v.id}
								value={contacts.find((c: any) => String(c.id) === String(field.value)) ?? null}
								onChange={(_, v: any) => field.onChange(v?.id ?? null)}
								disabled={!customerId || contacts.length === 0}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Sales staff"
										size="small"
										placeholder={!customerId ? 'Select customer first' : undefined}
										sx={inputSx}
									/>
								)}
							/>
						)}
					/>

					{/* Customer PO ref */}
					<Controller
						name="customer_po_ref"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Customer PO ref."
								size="small"
								fullWidth
								sx={inputSx}
							/>
						)}
					/>

					{/* Delivery date */}
					<Controller
						name="delivery_date"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								value={field.value ?? ''}
								label="Delivery / due date"
								type="date"
								size="small"
								fullWidth
								slotProps={{ inputLabel: { shrink: true } }}
								sx={inputSx}
							/>
						)}
					/>

					{/* Priority */}
					<Controller
						name="priority"
						control={control}
						render={({ field }) => (
							<TextField
								select
								{...field}
								label="Priority"
								size="small"
								fullWidth
								sx={inputSx}
							>
								{PRIORITY_OPTIONS.map((o) => (
									<MenuItem key={o.value} value={o.value}>
										{o.label}
									</MenuItem>
								))}
							</TextField>
						)}
					/>
				</div>

				<div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
					<Controller
						name="remarks_customer"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Terms & Conditions"
								size="small"
								multiline
								rows={2}
								fullWidth
								placeholder="e.g. All payments must be made in full before commencement of work."
								helperText="Shown to the customer on the Proforma Invoice"
								sx={inputSx}
							/>
						)}
					/>
					<Controller
						name="remarks_sales_team"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Internal remarks (sales team only)"
								size="small"
								multiline
								rows={2}
								fullWidth
								sx={inputSx}
							/>
						)}
					/>
				</div>
			</FormSectionCard>

			{/* ── Line items ── */}
			<FormSectionCard
				accent={accent}
				icon="lucide:package"
				title="Order items"
				subtitle="Line items, taxes, charges and totals"
				action={
					<Stack direction="row" gap={1} alignItems="center">
						<Chip
							label={`${fields.length} line${fields.length !== 1 ? 's' : ''}`}
							size="small"
							variant="outlined"
							sx={{ height: 26, fontSize: 12, fontWeight: 600, borderRadius: 1.5 }}
						/>
						<Button
							size="small"
							variant="outlined"
							startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
							onClick={addLine}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							Add item
						</Button>
					</Stack>
				}
			>
				{errors.items && !Array.isArray(errors.items) && (errors.items as any).message && (
					<Typography color="error" variant="caption" sx={{ display: 'block', mb: 1 }}>
						{(errors.items as any).message}
					</Typography>
				)}

				<Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 2, mb: 3 }}>
					<Box sx={{ overflowX: 'auto' }}>
						<Table size="small">
							<TableHead>
								<TableRow sx={{ bgcolor: 'grey.50' }}>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>#</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Item</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Variant</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Qty</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>UOM</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Rate</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }} align="right">
										Amount
									</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Remarks</TableCell>
									<TableCell />
								</TableRow>
							</TableHead>
							<TableBody>
								{fields.map((field, index) => (
									<SalesOrderLineItem
										key={field.id}
										index={index}
										remove={remove}
										customerId={customerId}
									/>
								))}
								{fields.length === 0 && (
									<TableRow>
										<TableCell colSpan={9} align="center" sx={{ py: 4 }}>
											<Typography variant="body2" color="text.secondary">
												No items yet — click "Add item" to start
											</Typography>
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					</Box>
				</Paper>

				{/* Taxes */}
				<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
					Taxes
				</Typography>
				<Controller
					name="tax_ids"
					control={control}
					render={({ field }) => (
						<Autocomplete
							multiple
							options={taxes}
							getOptionLabel={(t) => `${t.name} (${t.rate}%)`}
							isOptionEqualToValue={(o, v) => o.id === v.id}
							value={taxes.filter((t) => (field.value || []).includes(t.id))}
							onChange={(_, vals) => field.onChange(vals.map((v) => v.id))}
							renderTags={(vals, getTagProps) =>
								vals.map((t, i) => {
									const { key, ...tagProps } = getTagProps({ index: i }) as any;
									return (
										<Chip
											key={key}
											{...tagProps}
											label={`${t.name} – ${t.rate}%`}
											size="small"
											color="primary"
											variant="outlined"
										/>
									);
								})
							}
							renderInput={(params) => (
								<TextField
									{...params}
									size="small"
									placeholder={taxes.length ? 'Select taxes to apply…' : 'No taxes configured'}
									fullWidth
									sx={inputSx}
								/>
							)}
							sx={{ maxWidth: 520, mb: 3 }}
						/>
					)}
				/>

				{/* Other charges */}
				<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
					<Typography variant="subtitle2" fontWeight={700}>
						Other charges
					</Typography>
					<Button
						size="small"
						variant="outlined"
						startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
						onClick={() =>
							appendCharge({
								name: '',
								charge_type: 'addition',
								calculation_type: 'fixed',
								rate: 0
							})
						}
						sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
					>
						Add charge
					</Button>
				</Box>

				{chargeFields.length > 0 && (
					<Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 2, mb: 3 }}>
						<Box sx={{ overflowX: 'auto' }}>
							<Table size="small">
								<TableHead>
									<TableRow sx={{ bgcolor: 'grey.50' }}>
										<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Name</TableCell>
										<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Type</TableCell>
										<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Calculation</TableCell>
										<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Rate</TableCell>
										<TableCell sx={{ fontWeight: 700, fontSize: 12 }} align="right">
											Value
										</TableCell>
										<TableCell />
									</TableRow>
								</TableHead>
								<TableBody>
									{chargeFields.map((cf, ci) => {
										const r = Number(chargeRows[ci]?.rate || 0);
										const calcType = chargeRows[ci]?.calculation_type;
										const chargeType = chargeRows[ci]?.charge_type;
										const amt = calcType === 'percentage' ? (subTotal * r) / 100 : r;
										const signedAmt = chargeType === 'deduction' ? -amt : amt;
										return (
											<TableRow key={cf.id}>
												<TableCell sx={{ minWidth: 160 }}>
													<Controller
														name={`charges.${ci}.name`}
														control={control}
														render={({ field, fieldState }) => (
															<TextField
																{...field}
																size="small"
																placeholder="e.g. Freight"
																error={!!fieldState.error}
																helperText={fieldState.error?.message}
																fullWidth
																sx={inputSx}
															/>
														)}
													/>
												</TableCell>
												<TableCell sx={{ width: 150 }}>
													<Controller
														name={`charges.${ci}.charge_type`}
														control={control}
														render={({ field }) => (
															<TextField
																select
																{...field}
																size="small"
																fullWidth
																sx={inputSx}
															>
																{CHARGE_TYPE_OPTIONS.map((o) => (
																	<MenuItem key={o.value} value={o.value}>
																		{o.label}
																	</MenuItem>
																))}
															</TextField>
														)}
													/>
												</TableCell>
												<TableCell sx={{ width: 170 }}>
													<Controller
														name={`charges.${ci}.calculation_type`}
														control={control}
														render={({ field }) => (
															<TextField
																select
																{...field}
																size="small"
																fullWidth
																sx={inputSx}
															>
																{CALC_TYPE_OPTIONS.map((o) => (
																	<MenuItem key={o.value} value={o.value}>
																		{o.label}
																	</MenuItem>
																))}
															</TextField>
														)}
													/>
												</TableCell>
												<TableCell sx={{ width: 120 }}>
													<Controller
														name={`charges.${ci}.rate`}
														control={control}
														render={({ field, fieldState }) => (
															<TextField
																{...field}
																size="small"
																type="number"
																slotProps={{ htmlInput: { min: 0, step: 'any' } }}
																error={!!fieldState.error}
																fullWidth
																sx={inputSx}
															/>
														)}
													/>
												</TableCell>
												<TableCell align="right" sx={{ width: 120 }}>
													<Typography
														variant="body2"
														sx={{ fontFamily: 'monospace', fontSize: 13 }}
														color={signedAmt < 0 ? 'error' : 'text.primary'}
													>
														{signedAmt < 0 ? '–' : ''}
														{Math.abs(signedAmt).toLocaleString(undefined, {
															minimumFractionDigits: 2,
															maximumFractionDigits: 2
														})}
													</Typography>
												</TableCell>
												<TableCell sx={{ width: 40 }}>
													<Tooltip title="Remove charge">
														<IconButton
															size="small"
															color="error"
															onClick={() => removeCharge(ci)}
														>
															<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
														</IconButton>
													</Tooltip>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</Box>
					</Paper>
				)}

				{/* Grand totals */}
				<Divider sx={{ my: 2 }} />
				<Stack direction="row" justifyContent="flex-end">
					<Box sx={{ minWidth: 340 }}>
						<Stack direction="row" justifyContent="space-between" sx={{ py: 0.5 }}>
							<Typography variant="body2" color="text.secondary">
								Sub total
							</Typography>
							<Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
								{subTotal.toLocaleString(undefined, {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2
								})}
							</Typography>
						</Stack>

						{chargeRows.map((ch, ci) => {
							const r = Number(ch.rate || 0);
							const amt = ch.calculation_type === 'percentage' ? (subTotal * r) / 100 : r;
							const signedAmt = ch.charge_type === 'deduction' ? -amt : amt;
							return (
								<Stack key={ci} direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
									<Typography variant="body2" color="text.secondary">
										{ch.name || `Charge ${ci + 1}`}
										{ch.calculation_type === 'percentage' ? ` (${ch.rate}%)` : ''}
									</Typography>
									<Typography
										variant="body2"
										sx={{ fontFamily: 'monospace' }}
										color={signedAmt < 0 ? 'error' : 'text.primary'}
									>
										{signedAmt < 0 ? '–' : ''}
										{Math.abs(signedAmt).toLocaleString(undefined, {
											minimumFractionDigits: 2,
											maximumFractionDigits: 2
										})}
									</Typography>
								</Stack>
							);
						})}

						{selectedTaxes.map((t) => {
							const taxAmt = (taxBase * Number(t.rate)) / 100;
							return (
								<Stack key={t.id} direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
									<Typography variant="body2" color="text.secondary">
										{t.name} ({t.rate}%)
									</Typography>
									<Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
										{taxAmt.toLocaleString(undefined, {
											minimumFractionDigits: 2,
											maximumFractionDigits: 2
										})}
									</Typography>
								</Stack>
							);
						})}

						{roundOff !== 0 && (
							<Stack direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
								<Typography variant="body2" color="text.secondary">
									Round off
								</Typography>
								<Typography
									variant="body2"
									sx={{ fontFamily: 'monospace' }}
									color={roundOff < 0 ? 'error' : 'text.primary'}
								>
									{roundOff < 0 ? '–' : '+'}
									{Math.abs(roundOff).toLocaleString(undefined, {
										minimumFractionDigits: 2,
										maximumFractionDigits: 2
									})}
								</Typography>
							</Stack>
						)}

						<Divider sx={{ my: 1 }} />
						<Stack direction="row" justifyContent="space-between" sx={{ py: 0.5 }}>
							<Typography variant="subtitle2" fontWeight={700}>
								Grand total
							</Typography>
							<Typography
								component="span"
								variant="subtitle1"
								fontWeight={800}
								color="primary"
								sx={{ fontFamily: 'monospace' }}
							>
								{grandTotal.toLocaleString(undefined, {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2
								})}
							</Typography>
						</Stack>
					</Box>
				</Stack>
			</FormSectionCard>
		</div>
	);
}

export default SalesOrderForm;