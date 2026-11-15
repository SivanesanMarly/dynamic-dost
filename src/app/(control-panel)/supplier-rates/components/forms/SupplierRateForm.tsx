'use client';

import { useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Checkbox,
	Chip,
	Collapse,
	FormControl,
	FormControlLabel,
	FormHelperText,
	IconButton,
	MenuItem,
	Paper,
	Switch,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useSuppliers } from 'src/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useProducts } from 'src/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from 'src/app/(control-panel)/products/api/hooks/useUoms';
import { useActiveSupplierRates, useSupplierRateHistory } from '../../api/hooks/useSupplierRates';
import { SupplierRateTier } from '../../api/types';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.supplierRates;

function SupplierRateForm() {
	const {
		control,
		watch,
		formState: { errors }
	} = useFormContext();
	const routeParams = useParams<{ rateId: string }>();
	const isNew = routeParams.rateId === 'new';

	const { data: suppliers = [] } = useSuppliers();
	const { data: products = [] } = useProducts();
	const { data: uoms = [] } = useUoms();

	const [historyOpen, setHistoryOpen] = useState(false);

	const selectedSupplierId = watch('supplier') as number | undefined;
	const selectedProductId = watch('product') as number | undefined;
	const effectiveDate = watch('effective_date') as string | undefined;
	const deactivateExisting = watch('deactivate_existing') as boolean | undefined;

	const excludeId = isNew ? undefined : Number(routeParams.rateId);
	const { data: activeRates = [] } = useActiveSupplierRates(
		selectedSupplierId || undefined,
		selectedProductId || undefined,
		excludeId
	);

	const { data: rateHistory = [] } = useSupplierRateHistory(
		selectedSupplierId || undefined,
		selectedProductId || undefined
	);

	const closeDate = effectiveDate
		? new Date(new Date(effectiveDate).getTime() - 86400000).toISOString().split('T')[0]
		: null;

	// ── Tier field array ──────────────────────────────────────────────────────
	const {
		fields: tierFields,
		append: appendTier,
		remove: removeTier
	} = useFieldArray({ control, name: 'tiers' });

	const tiersError = (errors as any)?.tiers?.message as string | undefined;

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			{/* ─────────────────── MAIN COLUMN ─────────────────── */}
			<div className="flex min-w-0 flex-col gap-5">
				{/* ===== SUPPLIER & PRODUCT ===== */}
				<FormSectionCard
					accent={accent}
					icon="lucide:users"
					title="Supplier & item"
					subtitle="Who and what this rate applies to"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="supplier"
							control={control}
							render={({ field, fieldState }) => (
								<FormControl fullWidth error={!!fieldState.error}>
									<TextField
										{...field}
										select
										label="Supplier *"
										value={field.value || ''}
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									>
										<MenuItem value="">Select supplier…</MenuItem>
										{suppliers.map((s) => (
											<MenuItem key={s.id} value={s.id}>
												{s.supplier_code} – {s.name}
											</MenuItem>
										))}
									</TextField>
								</FormControl>
							)}
						/>

						<Controller
							name="product"
							control={control}
							render={({ field, fieldState }) => (
								<FormControl fullWidth error={!!fieldState.error}>
									<TextField
										{...field}
										select
										label="Product *"
										value={field.value || ''}
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									>
										<MenuItem value="">Select product…</MenuItem>
										{products.map((p) => (
											<MenuItem key={p.id} value={p.id}>
												{p.product_code} – {p.name}
											</MenuItem>
										))}
									</TextField>
								</FormControl>
							)}
						/>
					</div>
				</FormSectionCard>

				{/* ===== RATE TIERS ===== */}
				<FormSectionCard
					accent={accent}
					icon="lucide:layers"
					title="Rate list"
					subtitle="Quantity break points with UOM"
					action={
						<Button
							size="small"
							variant="outlined"
							startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
							onClick={() => appendTier({ from_qty: 1, to_qty: null, rate: 0, uom: 0 })}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							Add rate tier
						</Button>
					}
				>
					{tiersError && (
						<FormHelperText error sx={{ mb: 1 }}>
							{tiersError}
						</FormHelperText>
					)}

					<Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 2 }}>
						<Table size="small">
							<TableHead>
								<TableRow sx={{ bgcolor: 'grey.50' }}>
									<TableCell sx={{ fontWeight: 700, fontSize: 12, width: 140 }}>
										From qty *
									</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12, width: 140 }}>
										To qty
									</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12, width: 160 }}>
										Rate *
									</TableCell>
									<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>UOM *</TableCell>
									<TableCell sx={{ width: 48 }} />
								</TableRow>
							</TableHead>
							<TableBody>
								{tierFields.map((field, index) => (
									<TableRow key={field.id}>
										{/* From Qty */}
										<TableCell sx={{ py: 0.75 }}>
											<Controller
												name={`tiers.${index}.from_qty`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														type="number"
														size="small"
														fullWidth
														slotProps={{ htmlInput: { step: '0.001', min: '0' } }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														sx={inputSx}
													/>
												)}
											/>
										</TableCell>

										{/* To Qty */}
										<TableCell sx={{ py: 0.75 }}>
											<Controller
												name={`tiers.${index}.to_qty`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														type="number"
														size="small"
														fullWidth
														placeholder="Open-ended"
														value={f.value ?? ''}
														onChange={(e) =>
															f.onChange(e.target.value === '' ? null : e.target.value)
														}
														slotProps={{ htmlInput: { step: '0.001', min: '0' } }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														sx={inputSx}
													/>
												)}
											/>
										</TableCell>

										{/* Rate */}
										<TableCell sx={{ py: 0.75 }}>
											<Controller
												name={`tiers.${index}.rate`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														type="number"
														size="small"
														fullWidth
														slotProps={{ htmlInput: { step: '0.0001', min: '0' } }}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														sx={inputSx}
													/>
												)}
											/>
										</TableCell>

										{/* UOM */}
										<TableCell sx={{ py: 0.75 }}>
											<Controller
												name={`tiers.${index}.uom`}
												control={control}
												render={({ field: f, fieldState }) => (
													<TextField
														{...f}
														select
														size="small"
														fullWidth
														value={f.value || ''}
														error={!!fieldState.error}
														helperText={fieldState.error?.message}
														sx={inputSx}
													>
														<MenuItem value="">Select…</MenuItem>
														{uoms.map((u) => (
															<MenuItem key={u.id} value={u.id}>
																{u.name} ({u.code})
															</MenuItem>
														))}
													</TextField>
												)}
											/>
										</TableCell>

										{/* Remove */}
										<TableCell sx={{ py: 0.75 }}>
											<Tooltip title="Remove tier">
												<span>
													<IconButton
														size="small"
														color="error"
														disabled={tierFields.length === 1}
														onClick={() => removeTier(index)}
													>
														<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
													</IconButton>
												</span>
											</Tooltip>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</Paper>
				</FormSectionCard>

				{/* ===== DATES ===== */}
				<FormSectionCard
					accent={accent}
					icon="lucide:calendar-range"
					title="Validity"
					subtitle="Effective and expiry dates"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="effective_date"
							control={control}
							render={({ field, fieldState }) => (
								<FormControl fullWidth error={!!fieldState.error}>
									<TextField
										{...field}
										type="date"
										label="Effective date *"
										slotProps={{ inputLabel: { shrink: true } }}
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									/>
								</FormControl>
							)}
						/>

						<Controller
							name="expiry_date"
							control={control}
							render={({ field, fieldState }) => (
								<FormControl fullWidth error={!!fieldState.error}>
									<TextField
										{...field}
										type="date"
										label="Expiry date"
										value={field.value || ''}
										slotProps={{ inputLabel: { shrink: true } }}
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									/>
								</FormControl>
							)}
						/>
					</div>
				</FormSectionCard>

				{/* ===== RATE HISTORY ===== */}
				{selectedSupplierId && selectedProductId && rateHistory.length > 0 && (
					<FormSectionCard
						accent={accent}
						icon="lucide:history"
						title="Rate history"
						subtitle="All previous rates for this supplier + item"
						action={
							<Button
								size="small"
								variant="outlined"
								onClick={() => setHistoryOpen((v) => !v)}
								startIcon={
									<FuseSvgIcon size={14}>
										{historyOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'}
									</FuseSvgIcon>
								}
								sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
							>
								{historyOpen ? 'Hide' : `Show ${rateHistory.length}`}
							</Button>
						}
					>
						<Collapse in={historyOpen}>
							<Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 2 }}>
								<Table size="small">
									<TableHead>
										<TableRow sx={{ bgcolor: 'grey.50' }}>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Tiers</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Effective</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Expiry</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Status</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{rateHistory.map((r) => {
											const isCurrent =
												!isNew && r.id === Number(routeParams.rateId);
											return (
												<TableRow
													key={r.id}
													sx={isCurrent ? { bgcolor: 'action.selected' } : undefined}
												>
													<TableCell>
														{(r.tiers ?? []).map((t: SupplierRateTier, i: number) => (
															<Typography
																key={i}
																variant="body2"
																fontWeight={isCurrent ? 700 : 400}
																sx={{ fontSize: 12.5 }}
															>
																{t.to_qty
																	? `${t.from_qty}–${t.to_qty}`
																	: `${t.from_qty}+`}{' '}
																→ {Number(t.rate).toFixed(4)} / {t.uom_symbol}
																{isCurrent && i === 0 && (
																	<Chip
																		label="this record"
																		size="small"
																		color="primary"
																		variant="outlined"
																		sx={{ ml: 1, height: 16, fontSize: '0.6rem' }}
																	/>
																)}
															</Typography>
														))}
													</TableCell>
													<TableCell sx={{ fontSize: 12.5 }}>
														{r.effective_date}
													</TableCell>
													<TableCell sx={{ fontSize: 12.5 }}>
														{r.expiry_date || '—'}
													</TableCell>
													<TableCell>
														{r.is_currently_active ? (
															<Chip
																label="Active"
																color="success"
																size="small"
																sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
															/>
														) : (
															<Chip
																label="Inactive"
																size="small"
																sx={{
																	height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
																	bgcolor: 'action.hover', color: 'text.secondary'
																}}
															/>
														)}
													</TableCell>
												</TableRow>
											);
										})}
									</TableBody>
								</Table>
							</Paper>
						</Collapse>
					</FormSectionCard>
				)}
			</div>

			{/* ─────────────────── SIDE COLUMN ─────────────────── */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				{/* ===== ENABLE / DISABLE ===== */}
				<FormSectionCard
					accent={accent}
					icon="lucide:toggle-right"
					title="Status"
					subtitle="Enable or disable this rate"
				>
					<Controller
						name="is_active"
						control={control}
						render={({ field }) => {
							const enabled = !!field.value;
							return (
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: 1.5,
										px: 2,
										py: 1.25,
										borderRadius: 2,
										border: 1,
										borderColor: enabled ? 'success.light' : 'warning.light',
										bgcolor: enabled ? 'success.50' : 'warning.50'
									}}
								>
									<Switch
										checked={enabled}
										onChange={(e) => field.onChange(e.target.checked)}
										color="success"
										size="small"
									/>
									<Typography
										variant="body2"
										fontWeight={600}
										color={enabled ? 'success.dark' : 'warning.dark'}
										sx={{ flex: 1 }}
									>
										{enabled ? 'Enabled' : 'Disabled'}
									</Typography>
									<Chip
										label={enabled ? 'Active' : 'Inactive'}
										color={enabled ? 'success' : 'warning'}
										size="small"
										variant="outlined"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
									/>
								</Box>
							);
						}}
					/>
				</FormSectionCard>

				{/* ===== EXISTING ACTIVE RATES ===== */}
				<Collapse in={activeRates.length > 0 && !!selectedSupplierId && !!selectedProductId}>
					<Alert severity={isNew ? 'warning' : 'info'} sx={{ borderRadius: 3 }}>
						<Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>
							{isNew
								? `${activeRates.length} currently active rate${activeRates.length > 1 ? 's' : ''} exist for this supplier + item`
								: `${activeRates.length} other active rate${activeRates.length > 1 ? 's' : ''} for this supplier + item`}
						</Typography>

						<Table size="small" sx={{ mt: 1, mb: isNew ? 1.5 : 0 }}>
							<TableHead>
								<TableRow>
									<TableCell sx={{ py: 0.5, fontWeight: 700, fontSize: 11 }}>Tiers</TableCell>
									<TableCell sx={{ py: 0.5, fontWeight: 700, fontSize: 11 }}>Effective</TableCell>
									<TableCell sx={{ py: 0.5, fontWeight: 700, fontSize: 11 }}>Expires</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{activeRates.map((r) => (
									<TableRow key={r.id}>
										<TableCell sx={{ py: 0.5 }}>
											{(r.tiers ?? []).map((t, i) => (
												<Typography key={i} variant="body2" sx={{ fontSize: 12 }}>
													{t.to_qty
														? `${t.from_qty}–${t.to_qty}`
														: `${t.from_qty}+`}{' '}
													→ {Number(t.rate).toFixed(4)} / {t.uom_symbol}
												</Typography>
											))}
										</TableCell>
										<TableCell sx={{ py: 0.5, fontSize: 12 }}>
											{r.effective_date}
										</TableCell>
										<TableCell sx={{ py: 0.5, fontSize: 12 }}>
											{deactivateExisting && closeDate ? (
												<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
													<Typography
														variant="body2"
														sx={{ textDecoration: 'line-through', color: 'text.disabled', fontSize: 12 }}
													>
														{r.expiry_date || '—'}
													</Typography>
													<Typography
														variant="body2"
														color="warning.main"
														fontWeight={600}
														sx={{ fontSize: 12 }}
													>
														→ {closeDate}
													</Typography>
												</Box>
											) : (
												r.expiry_date || '—'
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>

						{isNew && (
							<Controller
								name="deactivate_existing"
								control={control}
								render={({ field }) => (
									<FormControlLabel
										control={
											<Checkbox
												{...field}
												checked={!!field.value}
												size="small"
											/>
										}
										label={
											<Typography variant="body2" sx={{ fontSize: 12.5 }}>
												{closeDate
													? `Close existing active rate${activeRates.length > 1 ? 's' : ''} — set their expiry to ${closeDate}`
													: 'Close existing active rates when the new rate takes effect'}
											</Typography>
										}
									/>
								)}
							/>
						)}
					</Alert>
				</Collapse>

				{/* ===== NOTES ===== */}
				<FormSectionCard
					accent={accent}
					icon="lucide:file-text"
					title="Notes"
					subtitle="Internal remarks"
				>
					<Controller
						name="notes"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								multiline
								rows={4}
								fullWidth
								placeholder="Any remarks about this rate…"
								sx={inputSx}
							/>
						)}
					/>
				</FormSectionCard>
			</div>
		</div>
	);
}

export default SupplierRateForm;