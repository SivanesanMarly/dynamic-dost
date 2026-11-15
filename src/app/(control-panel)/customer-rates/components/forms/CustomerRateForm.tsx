import { useState } from 'react';
import {
	Alert, Box, Button, Checkbox, Chip, Collapse, FormControl, FormControlLabel,
	FormHelperText, IconButton, MenuItem, Paper, Switch, Table, TableBody,
	TableCell, TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useCustomers } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import { useProducts } from 'src/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from 'src/app/(control-panel)/products/api/hooks/useUoms';
import { useActiveCustomerRates, useCustomerRateHistory } from '../../api/hooks/useCustomerRates';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.customerRates;

function CustomerRateForm() {
	const { control, watch, formState: { errors } } = useFormContext();
	const { rateId } = useParams<{ rateId: string }>();
	const isNew = rateId === 'new';

	const { data: customers = [] } = useCustomers();
	const { data: products = [] } = useProducts();
	const { data: uoms = [] } = useUoms();

	const [historyOpen, setHistoryOpen] = useState(false);

	const selectedCustomerId = watch('customer') as number | undefined;
	const selectedProductId = watch('product') as number | undefined;
	const effectiveDate = watch('effective_date') as string | undefined;
	const deactivateExisting = watch('deactivate_existing') as boolean | undefined;

	const excludeId = isNew ? undefined : Number(rateId);
	const { data: activeRates = [] } = useActiveCustomerRates(
		selectedCustomerId || undefined,
		selectedProductId || undefined,
		excludeId
	);

	const { data: rateHistory = [] } = useCustomerRateHistory(
		selectedCustomerId || undefined,
		selectedProductId || undefined
	);

	const closeDate = effectiveDate
		? new Date(new Date(effectiveDate).getTime() - 86400000).toISOString().split('T')[0]
		: null;

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			{/* MAIN COLUMN */}
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard
					accent={accent}
					icon="lucide:users"
					title="Customer & item"
					subtitle="Who and what this rate applies to"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="customer"
							control={control}
							render={({ field, fieldState }) => (
								<FormControl fullWidth error={!!fieldState.error}>
									<TextField
										{...field}
										select
										label="Customer *"
										value={field.value || ''}
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									>
										<MenuItem value="">Select customer…</MenuItem>
										{customers.map((c) => (
											<MenuItem key={c.id} value={c.id}>
												{c.customer_code} – {c.name}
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
										label="Item *"
										value={field.value || ''}
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									>
										<MenuItem value="">Select item…</MenuItem>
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

				<FormSectionCard
					accent={accent}
					icon="lucide:layers"
					title="Rate details"
					subtitle="Price per UOM and minimum order quantity"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<Controller
							name="rate"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									type="number"
									label="Rate *"
									slotProps={{ htmlInput: { step: '0.0001', min: '0' } }}
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="uom"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									select
									label="UOM *"
									value={field.value || ''}
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								>
									<MenuItem value="">Select UOM…</MenuItem>
									{uoms.map((u) => (
										<MenuItem key={u.id} value={u.id}>
											{u.name} ({u.code})
										</MenuItem>
									))}
								</TextField>
							)}
						/>
						<Controller
							name="minimum_order_quantity"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									type="number"
									label="Min order qty"
									slotProps={{ htmlInput: { step: '0.001', min: '0' } }}
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
					</div>
				</FormSectionCard>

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
								<TextField
									{...field}
									type="date"
									label="Effective date *"
									slotProps={{ inputLabel: { shrink: true } }}
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="expiry_date"
							control={control}
							render={({ field, fieldState }) => (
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
							)}
						/>
					</div>
				</FormSectionCard>

				{selectedCustomerId && selectedProductId && rateHistory.length > 0 && (
					<FormSectionCard
						accent={accent}
						icon="lucide:history"
						title="Rate history"
						subtitle="All previous rates for this customer + item"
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
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Rate</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>UOM</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Min qty</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Effective</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Expiry</TableCell>
											<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Status</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{rateHistory.map((r) => {
											const isCurrent = !isNew && r.id === Number(rateId);
											return (
												<TableRow key={r.id} sx={isCurrent ? { bgcolor: 'action.selected' } : undefined}>
													<TableCell>
														<Typography variant="body2" fontWeight={isCurrent ? 700 : 400} sx={{ fontSize: 12.5 }}>
															{Number(r.rate).toFixed(4)}
															{isCurrent && (
																<Chip
																	label="this record" size="small" color="primary" variant="outlined"
																	sx={{ ml: 1, height: 16, fontSize: '0.6rem' }}
																/>
															)}
														</Typography>
													</TableCell>
													<TableCell sx={{ fontSize: 12.5 }}>{r.uom_symbol}</TableCell>
													<TableCell sx={{ fontSize: 12.5 }}>{Number(r.minimum_order_quantity).toFixed(3)}</TableCell>
													<TableCell sx={{ fontSize: 12.5 }}>{r.effective_date}</TableCell>
													<TableCell sx={{ fontSize: 12.5 }}>{r.expiry_date || '—'}</TableCell>
													<TableCell>
														{r.is_currently_active
															? <Chip label="Active" color="success" size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
															: <Chip label="Inactive" size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary' }} />}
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

			{/* SIDE COLUMN */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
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
										display: 'flex', alignItems: 'center', gap: 1.5,
										px: 2, py: 1.25, borderRadius: 2, border: 1,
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
										variant="body2" fontWeight={600} sx={{ flex: 1 }}
										color={enabled ? 'success.dark' : 'warning.dark'}
									>
										{enabled ? 'Enabled' : 'Disabled'}
									</Typography>
									<Chip
										label={enabled ? 'Active' : 'Inactive'}
										color={enabled ? 'success' : 'warning'}
										size="small" variant="outlined"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
									/>
								</Box>
							);
						}}
					/>
				</FormSectionCard>

				<Collapse in={activeRates.length > 0 && !!selectedCustomerId && !!selectedProductId}>
					<Alert severity={isNew ? 'warning' : 'info'} sx={{ borderRadius: 3 }}>
						<Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>
							{isNew
								? `${activeRates.length} currently active rate${activeRates.length > 1 ? 's' : ''} exist for this customer + item`
								: `${activeRates.length} other active rate${activeRates.length > 1 ? 's' : ''} for this customer + item`}
						</Typography>
						<Table size="small" sx={{ mt: 1, mb: isNew ? 1.5 : 0 }}>
							<TableHead>
								<TableRow>
									<TableCell sx={{ py: 0.5, fontWeight: 700, fontSize: 11 }}>Rate</TableCell>
									<TableCell sx={{ py: 0.5, fontWeight: 700, fontSize: 11 }}>Effective</TableCell>
									<TableCell sx={{ py: 0.5, fontWeight: 700, fontSize: 11 }}>Expires</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{activeRates.map((r) => (
									<TableRow key={r.id}>
										<TableCell sx={{ py: 0.5, fontSize: 12 }}>
											{Number(r.rate).toFixed(4)} / {r.uom_symbol}
										</TableCell>
										<TableCell sx={{ py: 0.5, fontSize: 12 }}>{r.effective_date}</TableCell>
										<TableCell sx={{ py: 0.5, fontSize: 12 }}>
											{deactivateExisting && closeDate ? (
												<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
													<Typography variant="body2" sx={{ textDecoration: 'line-through', color: 'text.disabled', fontSize: 12 }}>
														{r.expiry_date || '—'}
													</Typography>
													<Typography variant="body2" color="warning.main" fontWeight={600} sx={{ fontSize: 12 }}>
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
										control={<Checkbox {...field} checked={!!field.value} size="small" />}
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

				<FormSectionCard accent={accent} icon="lucide:file-text" title="Notes" subtitle="Internal remarks">
					<Controller
						name="notes"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								multiline rows={4} fullWidth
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

export default CustomerRateForm;