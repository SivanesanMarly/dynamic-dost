import { useEffect, useRef, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	Collapse,
	IconButton,
	ListItemText,
	Menu,
	MenuItem,
	TableCell,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import DeleteIcon from '@mui/icons-material/Delete';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { format } from 'date-fns/format';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useActiveSupplierRates } from '@/app/(control-panel)/supplier-rates/api/hooks/useSupplierRates';
import { SupplierRateMaster } from '@/app/(control-panel)/supplier-rates/api/types';
import { Tax } from '@/app/(control-panel)/accounting/api/types';

function PurchaseOrderItemRow({ index, control, remove, products, uoms, supplierId, gstType, allTaxes = [] }: {
	index: number;
	control: any;
	remove: (index: number) => void;
	products: any[];
	uoms: any[];
	supplierId: number | undefined;
	gstType: 'intra' | 'inter' | null;
	allTaxes: Tax[];
}) {
	const { watch, setValue } = useFormContext();
	const [scheduleOpen, setScheduleOpen] = useState(false);
	const [rateMenuAnchor, setRateMenuAnchor] = useState<null | HTMLElement>(null);

	const {
		fields: scheduleFields,
		append: appendSchedule,
		remove: removeSchedule
	} = useFieldArray({
		control,
		name: `items.${index}.delivery_schedules`
	});

	const itemQty = watch(`items.${index}.quantity`) || 0;
	const schedules = watch(`items.${index}.delivery_schedules`) || [];
	const totalScheduled = schedules.reduce((sum, s) => sum + (Number(s?.quantity) || 0), 0);
	const remaining = itemQty - totalScheduled;
	const receivedQty = Number(watch(`items.${index}.received_quantity`) ?? 0);
	const pendingGRNQty = Math.max(0, itemQty - receivedQty);

	const selectedProductId = watch(`items.${index}.product`);
	const selectedTaxIds: number[] = watch(`items.${index}.taxes`) || [];

	// Filter taxes by GST type for this supplier
	const filteredTaxes = allTaxes.filter((t) => {
		if (!gstType) return true;
		if (gstType === 'intra') return t.tax_type === 'cgst' || t.tax_type === 'sgst';
		if (gstType === 'inter') return t.tax_type === 'igst';
		return true;
	});

	// Compute item tax amount from selected taxes
	const itemAmount = (Number(watch(`items.${index}.quantity`) || 0)) * (Number(watch(`items.${index}.rate`) || 0));
	const itemTaxAmount = selectedTaxIds.reduce((sum, id) => {
		const tax = allTaxes.find((t) => t.id === id);
		return sum + (tax ? itemAmount * (tax.rate / 100) : 0);
	}, 0);

	// Auto-select taxes based on gstType when it changes
	const autoTaxAppliedRef = useRef<string | null>(null);
	useEffect(() => {
		const key = `${gstType}-${supplierId}`;
		if (gstType && autoTaxAppliedRef.current !== key && filteredTaxes.length > 0) {
			autoTaxAppliedRef.current = key;
			setValue(`items.${index}.taxes`, filteredTaxes.map((t) => t.id));
		}
		if (!gstType && autoTaxAppliedRef.current !== 'none') {
			autoTaxAppliedRef.current = 'none';
			setValue(`items.${index}.taxes`, []);
		}
	}, [gstType, supplierId]); // eslint-disable-line react-hooks/exhaustive-deps

	// Fetch active rates for this supplier + product combination
	const { data: activeRates = [] } = useActiveSupplierRates(
		supplierId || undefined,
		selectedProductId || undefined
	);

	function applyRate(rateRecord: SupplierRateMaster) {
		const currentQty = Number(watch(`items.${index}.quantity`) || 0);
		const tiers = rateRecord.tiers ?? [];
		const matchedTier = tiers.find(
			(t) => currentQty >= t.from_qty && (t.to_qty == null || currentQty <= t.to_qty)
		) ?? tiers[0];
		if (matchedTier) {
			setValue(`items.${index}.rate`, Number(matchedTier.rate));
			if (matchedTier.uom) {
				setValue(`items.${index}.uom`, matchedTier.uom);
			}
		}
		setRateMenuAnchor(null);
	}

	function handleProductChange(field, val) {
		field.onChange(val?.id);
		// Will be handled by the useEffect below via activeRates
		// Fallback: use product's purchase_price if no rate master found
		if (val?.purchase_price != null) {
			setValue(`items.${index}.rate`, Number(val.purchase_price));
		}
	}

	// Auto-apply the first active rate when activeRates loads for a newly selected product.
	// We track the last product we auto-applied for so a manual rate change isn't overwritten
	// if the query re-fetches from cache.
	const autoAppliedRef = useRef<number | undefined>(undefined);
	useEffect(() => {
		if (activeRates.length > 0 && selectedProductId && autoAppliedRef.current !== selectedProductId) {
			autoAppliedRef.current = selectedProductId;
			applyRate(activeRates[0]);
		}
	}, [activeRates, selectedProductId]); // eslint-disable-line react-hooks/exhaustive-deps

	const firstTier = activeRates[0]?.tiers?.[0];
	const rateMasterLabel =
		activeRates.length === 0
			? null
			: activeRates.length === 1
				? `Rate from master: ${Number(firstTier?.rate ?? 0).toFixed(2)} ${firstTier?.uom_symbol ?? ''}`
				: `${activeRates.length} rates available`;

	return (
		<>
			<TableRow hover>
				{/* Product */}
				<TableCell sx={{ minWidth: 200 }}>
					<Controller
						name={`items.${index}.product`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								options={products || []}
								value={products?.find((p) => p.id === field.value) || null}
								onChange={(_, val) => handleProductChange(field, val)}
								getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
								size="small"
								renderInput={(params) => (
									<TextField
										{...params}
										placeholder="Product"
										variant="standard"
									/>
								)}
							/>
						)}
					/>
				</TableCell>

				{/* Qty */}
				<TableCell sx={{ width: 90 }}>
					<Controller
						name={`items.${index}.quantity`}
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								type="number"
								variant="standard"
								size="small"
								inputProps={{ min: 0, step: 0.001 }}
								sx={{ width: 80 }}
							/>
						)}
					/>
				</TableCell>

				{/* UOM */}
				<TableCell sx={{ minWidth: 120 }}>
					<Controller
						name={`items.${index}.uom`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								options={uoms || []}
								value={uoms?.find((u) => u.id === field.value) || null}
								onChange={(_, val) => field.onChange(val?.id)}
								getOptionLabel={(o) => o.name}
								size="small"
								renderInput={(params) => (
									<TextField
										{...params}
										placeholder="UOM"
										variant="standard"
									/>
								)}
							/>
						)}
					/>
				</TableCell>

				{/* Rate + Rate Master picker */}
				<TableCell sx={{ width: 160 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
						<Controller
							name={`items.${index}.rate`}
							control={control}
							render={({ field }) => (
								<TextField
									{...field}
									type="number"
									variant="standard"
									size="small"
									inputProps={{ min: 0, step: 0.01 }}
									sx={{ width: 80 }}
								/>
							)}
						/>

						{/* Rate master indicator / picker */}
						{activeRates.length === 1 && (
							<Tooltip title={rateMasterLabel}>
								<Chip
									label="RM"
									size="small"
									color="success"
									variant="outlined"
									onClick={() => applyRate(activeRates[0])}
									sx={{ fontSize: '0.65rem', height: 18, cursor: 'pointer' }}
								/>
							</Tooltip>
						)}

						{activeRates.length > 1 && (
							<>
								<Tooltip title="Multiple rates available — click to pick">
									<Chip
										label={`${activeRates.length} rates`}
										size="small"
										color="warning"
										variant="outlined"
										onClick={(e) => setRateMenuAnchor(e.currentTarget)}
										sx={{ fontSize: '0.65rem', height: 18, cursor: 'pointer' }}
									/>
								</Tooltip>

								<Menu
									anchorEl={rateMenuAnchor}
									open={Boolean(rateMenuAnchor)}
									onClose={() => setRateMenuAnchor(null)}
									slotProps={{ paper: { sx: { minWidth: 260 } } }}
								>
									<Typography variant="caption" sx={{ px: 2, py: 0.5, display: 'block', color: 'text.secondary' }}>
										Select rate from master
									</Typography>
									{activeRates.map((r) => (
										<MenuItem key={r.id} onClick={() => applyRate(r)} dense>
											<ListItemText
												primary={
													<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
														{(r.tiers ?? []).map((tier, ti) => (
															<Box key={ti} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
																<Typography variant="body2" fontWeight={600}>
																	{tier.to_qty
																		? `${tier.from_qty}–${tier.to_qty}`
																		: `${tier.from_qty}+`
																	}{' → '}{Number(tier.rate).toFixed(4)} / {tier.uom_symbol}
																</Typography>
															</Box>
														))}
													</Box>
												}
												secondary={`Effective: ${r.effective_date}${r.expiry_date ? ` → ${r.expiry_date}` : ' (no expiry)'}`}
											/>
										</MenuItem>
									))}
								</Menu>
							</>
						)}
					</Box>
				</TableCell>

				{/* Tax */}
				<TableCell sx={{ minWidth: 200 }}>
					<Controller
						name={`items.${index}.taxes`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								multiple
								options={filteredTaxes}
								value={filteredTaxes.filter((t) => (field.value || []).includes(t.id))}
								onChange={(_, val) => field.onChange(val.map((t) => t.id))}
								getOptionLabel={(t) => `${t.name} (${t.rate}%)`}
								size="small"
								disableCloseOnSelect
								renderInput={(params) => (
									<TextField
										{...params}
										placeholder={gstType ? (gstType === 'intra' ? 'CGST/SGST' : 'IGST') : 'Tax'}
										variant="standard"
									/>
								)}
								renderTags={(value, getTagProps) =>
									value.map((option, i) => (
										<Chip
											{...getTagProps({ index: i })}
											key={option.id}
											label={`${option.name} ${option.rate}%`}
											size="small"
											sx={{ fontSize: '0.65rem', height: 18 }}
										/>
									))
								}
							/>
						)}
					/>
				</TableCell>

				{/* Tax Amount */}
				<TableCell align="right" sx={{ width: 90 }}>
					<Typography variant="body2" color={itemTaxAmount > 0 ? 'primary' : 'text.secondary'}>
						{itemTaxAmount.toFixed(2)}
					</Typography>
				</TableCell>

				{/* Amount (calculated) */}
				<TableCell align="right" sx={{ width: 100 }}>
					<Typography variant="body2">
						{(
							Number(watch(`items.${index}.quantity`) || 0) *
							Number(watch(`items.${index}.rate`) || 0)
						).toFixed(2)}
					</Typography>
				</TableCell>

				{/* Actions */}
				<TableCell sx={{ width: 90 }}>
					<IconButton
						size="small"
						onClick={() => setScheduleOpen((v) => !v)}
						color={scheduleFields.length > 0 ? 'primary' : 'default'}
						title="Delivery schedule"
					>
						<FuseSvgIcon size={16}>lucide:calendar</FuseSvgIcon>
					</IconButton>
					<IconButton
						size="small"
						onClick={() => remove(index)}
						color="error"
						title="Remove"
					>
						<DeleteIcon fontSize="small" />
					</IconButton>
				</TableCell>
			</TableRow>

			{/* Delivery schedule sub-row */}
			{scheduleOpen && (
				<TableRow>
					<TableCell colSpan={8} sx={{ py: 0, backgroundColor: 'grey.50' }}>
						<Collapse in={scheduleOpen}>
							<div className="p-3">
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
									<Typography variant="caption" fontWeight={600} color="text.secondary">
										Delivery Schedule
									</Typography>
									<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
										<Chip
											size="small"
											label={`Ordered: ${Number(itemQty).toLocaleString()}`}
											variant="outlined"
											sx={{ fontSize: '0.7rem', height: 20 }}
										/>
										<Chip
											size="small"
											label={`Received: ${receivedQty.toLocaleString()}`}
											color={receivedQty > 0 ? 'success' : 'default'}
											variant="outlined"
											sx={{ fontSize: '0.7rem', height: 20 }}
										/>
										<Chip
											size="small"
											label={`Pending GRN: ${pendingGRNQty.toLocaleString()}`}
											color={pendingGRNQty > 0 ? 'warning' : 'success'}
											variant={pendingGRNQty > 0 ? 'filled' : 'outlined'}
											sx={{ fontSize: '0.7rem', height: 20, fontWeight: 700 }}
										/>
									</Box>
								</Box>

								{scheduleFields.map((schedule, sIndex) => (
									<div key={schedule.id} className="mb-2 grid grid-cols-12 gap-3">
										<Controller
											name={`items.${index}.delivery_schedules.${sIndex}.expected_date`}
											control={control}
											render={({ field }) => (
												<DatePicker
													label="Expected Date"
													value={field.value ? new Date(field.value) : null}
													onChange={(date) =>
														field.onChange(date ? format(date, 'yyyy-MM-dd') : '')
													}
													slotProps={{ textField: { className: 'col-span-3', size: 'small' } }}
												/>
											)}
										/>
										<Controller
											name={`items.${index}.delivery_schedules.${sIndex}.quantity`}
											control={control}
											render={({ field }) => (
												<TextField
													{...field}
													type="number"
													className="col-span-2"
													size="small"
													placeholder="Quantity"
												/>
											)}
										/>
										<Controller
											name={`items.${index}.delivery_schedules.${sIndex}.remarks`}
											control={control}
											render={({ field }) => (
												<TextField
													{...field}
													className="col-span-5"
													size="small"
													placeholder="Remarks"
												/>
											)}
										/>
										<IconButton onClick={() => removeSchedule(sIndex)} color="error" size="small">
											<DeleteIcon fontSize="small" />
										</IconButton>
									</div>
								))}

								{remaining < 0 && (
									<Alert severity="error" className="mt-2">
										Scheduled quantity exceeds item quantity
									</Alert>
								)}

								<Button
									size="small"
									disabled={remaining <= 0}
									onClick={() => appendSchedule({ expected_date: '', quantity: 0, remarks: '' })}
								>
									+ Add Schedule
								</Button>
							</div>
						</Collapse>
					</TableCell>
				</TableRow>
			)}
		</>
	);
}

export default PurchaseOrderItemRow;
