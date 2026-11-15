import { useState, useEffect, useCallback } from 'react';
import {
	Alert, Autocomplete, Box, Button, Chip, Divider, FormControlLabel,
	IconButton, Paper, Stack, Switch, Table, TableBody, TableCell,
	TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useTaxes } from 'src/app/(control-panel)/accounting/api/hooks/useTaxes';
import type { Tax } from 'src/app/(control-panel)/accounting/api/types';
import { usePreviewFromDeliveries, useCreateInvoiceFromDeliveries } from '../../api/hooks/useSales';
import type { DeliveryInvoicePreviewItem, SalesInvoiceCharge } from '../../api/types';

// ─── Local types ──────────────────────────────────────────────
interface EditableItem extends DeliveryInvoicePreviewItem {
	taxes: number[];
}

interface EditableCharge {
	name: string;
	charge_type: 'addition' | 'deduction';
	calculation_type: 'fixed' | 'percentage';
	rate: string;
	taxable: boolean;
	taxes: number[];
}

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return first[0] as string;
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

function fmt2(v: string | number): string {
	return parseFloat(String(v) || '0').toFixed(2);
}

// ─── Totals Calculator ────────────────────────────────────────
const r2 = (v: number) => Math.round(v * 100) / 100;

function calcTotals(items: EditableItem[], charges: EditableCharge[], allTaxes: Tax[], discountAmount: string) {
	let subtotal = 0;
	let taxTotal = 0;

	for (const item of items) {
		const base = r2(parseFloat(item.quantity) * parseFloat(item.rate));
		subtotal = r2(subtotal + base);
		for (const taxId of item.taxes) {
			const tax = allTaxes.find(t => t.id === taxId);
			if (tax) taxTotal = r2(taxTotal + r2(base * (tax.rate / 100)));
		}
	}

	const baseForPct = subtotal;

	for (const ch of charges) {
		const rate = parseFloat(ch.rate) || 0;
		const cbase = r2(ch.calculation_type === 'percentage' ? r2(baseForPct * rate / 100) : rate);
		let ctax = 0;
		if (ch.taxable) {
			for (const taxId of ch.taxes) {
				const tax = allTaxes.find(t => t.id === taxId);
				if (tax) ctax = r2(ctax + r2(cbase * (tax.rate / 100)));
			}
		}
		if (ch.charge_type === 'addition') {
			subtotal = r2(subtotal + cbase);
			taxTotal = r2(taxTotal + ctax);
		} else {
			subtotal = r2(subtotal - cbase);
			taxTotal = r2(taxTotal - ctax);
		}
	}

	const discount = r2(parseFloat(discountAmount) || 0);
	const totalBeforeRoundOff = r2(r2(subtotal + taxTotal) - discount);
	// Auto round-off to nearest rupee
	const roundOff = r2(Math.round(totalBeforeRoundOff) - totalBeforeRoundOff);
	const grandTotal = r2(totalBeforeRoundOff + roundOff);

	// Tax breakdown
	const breakdown: Record<number, { id: number; name: string; rate: number; amount: number }> = {};
	for (const item of items) {
		const base = r2(parseFloat(item.quantity) * parseFloat(item.rate));
		for (const taxId of item.taxes) {
			const tax = allTaxes.find(t => t.id === taxId);
			if (!tax) continue;
			if (!breakdown[tax.id]) breakdown[tax.id] = { id: tax.id, name: tax.name, rate: tax.rate, amount: 0 };
			breakdown[tax.id].amount = r2(breakdown[tax.id].amount + r2(base * (tax.rate / 100)));
		}
	}
	for (const ch of charges) {
		if (!ch.taxable) continue;
		const rate = parseFloat(ch.rate) || 0;
		const cbase = r2(ch.calculation_type === 'percentage' ? r2(baseForPct * rate / 100) : rate);
		for (const taxId of ch.taxes) {
			const tax = allTaxes.find(t => t.id === taxId);
			if (!tax) continue;
			if (!breakdown[tax.id]) breakdown[tax.id] = { id: tax.id, name: tax.name, rate: tax.rate, amount: 0 };
			breakdown[tax.id].amount = r2(breakdown[tax.id].amount + r2(cbase * (tax.rate / 100)));
		}
	}

	return { subtotal, taxTotal, totalBeforeRoundOff, roundOff, grandTotal, breakdown: Object.values(breakdown) };
}

// ─── Main Component ───────────────────────────────────────────
export default function SalesInvoicePreviewView() {
	const location = useLocation();
	const navigate  = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const state = location.state as { cdc_ids?: number[]; invoice_date?: string } | null;
	const cdcIds     = state?.cdc_ids ?? [];
	const initDate   = state?.invoice_date ?? new Date().toISOString().slice(0, 10);

	const [invoiceDate, setInvoiceDate]       = useState(initDate);
	const [remarks, setRemarks]               = useState('');
	const [discountAmount, setDiscountAmount] = useState('0');
	const [items, setItems]                   = useState<EditableItem[]>([]);
	const [charges, setCharges]               = useState<EditableCharge[]>([]);
	const [error, setError]                   = useState('');
	const [previewLoaded, setPreviewLoaded]   = useState(false);

	const { data: allTaxes = [] } = useTaxes();
	const previewMutation  = usePreviewFromDeliveries();
	const createMutation   = useCreateInvoiceFromDeliveries();

	// Load preview from backend on mount
	useEffect(() => {
		if (!cdcIds.length) return;
		previewMutation.mutateAsync({ cdc_ids: cdcIds, invoice_date: invoiceDate })
			.then(preview => {
				setItems(preview.items.map(it => ({ ...it, taxes: it.taxes })));
				setPreviewLoaded(true);
			})
			.catch(async e => setError(await parseApiError(e)));
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Redirect if no state
	if (!cdcIds.length) {
		return (
			<Box sx={{ p: 4 }}>
				<Alert severity="warning" action={
					<Button size="small" onClick={() => navigate('/apps/sales/create-invoice-from-deliveries')}>
						Go Back
					</Button>
				}>
					No deliveries selected. Please go back and select deliveries.
				</Alert>
			</Box>
		);
	}

	// ── Item helpers ─────────────────────────────────────────
	const setItemTaxes = useCallback((idx: number, taxIds: number[]) => {
		setItems(prev => prev.map((it, i) => i === idx ? { ...it, taxes: taxIds } : it));
	}, []);

	const setItemRate = useCallback((idx: number, rate: string) => {
		setItems(prev => prev.map((it, i) => i === idx ? { ...it, rate } : it));
	}, []);

	// ── Charge helpers ────────────────────────────────────────
	const addCharge = () => setCharges(prev => [...prev, {
		name: '', charge_type: 'addition', calculation_type: 'fixed',
		rate: '0', taxable: false, taxes: [],
	}]);

	const removeCharge = (idx: number) => setCharges(prev => prev.filter((_, i) => i !== idx));

	const updateCharge = <K extends keyof EditableCharge>(idx: number, key: K, value: EditableCharge[K]) => {
		setCharges(prev => prev.map((ch, i) => i === idx ? { ...ch, [key]: value } : ch));
	};

	// ── Totals ────────────────────────────────────────────────
	const { subtotal, taxTotal, totalBeforeRoundOff, roundOff, grandTotal, breakdown } = calcTotals(items, charges, allTaxes, discountAmount);

	// ── Create invoice ────────────────────────────────────────
	async function handleCreate() {
		setError('');
		const item_taxes: Record<string, number[]> = {};
		for (const item of items) {
			item_taxes[String(item.cdc_item_id)] = item.taxes;
		}
		try {
			const invoice = await createMutation.mutateAsync({
				cdc_ids: cdcIds,
				invoice_date: invoiceDate,
				remarks,
				discount_amount: discountAmount,
				round_off: String(roundOff),
				item_taxes,
				charges: charges as Omit<SalesInvoiceCharge, 'id' | 'amount' | 'tax_amount' | 'total_amount'>[],
			});
			enqueueSnackbar(`Invoice ${invoice.invoice_number} created.`, { variant: 'success' });
			navigate(`/apps/sales/invoices/${invoice.id}/print`);
		} catch (e) {
			setError(await parseApiError(e));
		}
	}

	const loading = previewMutation.isPending || createMutation.isPending;

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'auto' }}>
			{/* ── Sticky header ── */}
			<Box sx={{
				position: 'sticky', top: 0, zIndex: 10,
				bgcolor: 'background.paper',
				borderBottom: '1px solid', borderColor: 'divider',
				px: 3, py: 1.5,
			}}>
				<Stack direction="row" alignItems="center" spacing={1}>
					<Tooltip title="Back to delivery selection">
						<IconButton size="small" onClick={() => navigate(-1)}>
							<FuseSvgIcon size={18}>lucide:arrow-left</FuseSvgIcon>
						</IconButton>
					</Tooltip>
					<FuseSvgIcon sx={{ color: 'primary.main' }}>lucide:file-text</FuseSvgIcon>
					<Typography variant="h6" fontWeight={700}>Invoice Preview</Typography>
					<Box sx={{ flex: 1 }} />
					<Button
						variant="contained"
						color="primary"
						startIcon={<FuseSvgIcon size={16}>lucide:check</FuseSvgIcon>}
						onClick={handleCreate}
						disabled={loading || !previewLoaded}
					>
						{createMutation.isPending ? 'Creating…' : 'Create Invoice'}
					</Button>
				</Stack>
			</Box>

			<Box sx={{ p: 3, flex: 1 }}>
				{error && (
					<Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>
						{error}
					</Alert>
				)}

				{/* ── Invoice Header ── */}
				<Paper sx={{ p: 2, mb: 3 }}>
					<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>Invoice Details</Typography>
					<Stack direction="row" spacing={2} flexWrap="wrap">
						<TextField
							size="small"
							label="Invoice Date *"
							type="date"
							value={invoiceDate}
							onChange={e => setInvoiceDate(e.target.value)}
							InputLabelProps={{ shrink: true }}
							sx={{ minWidth: 180 }}
						/>
						<TextField
							size="small"
							label="Discount Amount"
							type="number"
							value={discountAmount}
							onChange={e => setDiscountAmount(e.target.value)}
							inputProps={{ min: 0, step: '0.01' }}
							sx={{ minWidth: 160 }}
						/>
						<TextField
							size="small"
							label="Round Off (auto)"
							value={(roundOff >= 0 ? '+' : '') + fmt2(roundOff)}
							InputProps={{ readOnly: true }}
							helperText="Rounded to nearest ₹1"
							sx={{ minWidth: 160 }}
						/>
						<TextField
							size="small"
							label="Remarks"
							value={remarks}
							onChange={e => setRemarks(e.target.value)}
							multiline
							rows={1}
							sx={{ flex: 1, minWidth: 280 }}
						/>
					</Stack>
				</Paper>

				{/* ── Items ── */}
				<Paper sx={{ p: 2, mb: 3 }}>
					<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
						Invoice Items
						<Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
							(taxes auto-filled from product master — adjust per item if needed)
						</Typography>
					</Typography>

					{previewMutation.isPending && (
						<Typography color="text.secondary" sx={{ py: 2 }}>Loading items…</Typography>
					)}

					{previewLoaded && items.length > 0 && (
						<Table size="small">
							<TableHead>
								<TableRow sx={{ '& th': { fontWeight: 700, bgcolor: 'grey.50' } }}>
									<TableCell>DC No.</TableCell>
									<TableCell>Product</TableCell>
									<TableCell align="right" sx={{ width: 90 }}>Qty</TableCell>
									<TableCell align="right" sx={{ width: 110 }}>Rate</TableCell>
									<TableCell align="right" sx={{ width: 110 }}>Amount</TableCell>
									<TableCell sx={{ minWidth: 260 }}>Taxes</TableCell>
									<TableCell align="right" sx={{ width: 110 }}>Tax Amt</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{items.map((item, idx) => {
									const base = parseFloat(item.quantity) * parseFloat(item.rate);
									let itemTax = 0;
									for (const taxId of item.taxes) {
										const tax = allTaxes.find(t => t.id === taxId);
										if (tax) itemTax += base * (tax.rate / 100);
									}
									return (
										<TableRow key={item.cdc_item_id} hover>
											<TableCell>
												<Typography variant="caption" fontFamily="monospace">
													{item.dc_number}
												</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="body2" fontWeight={600}>{item.product_name}</Typography>
												<Typography variant="caption" color="text.secondary">{item.product_code}</Typography>
											</TableCell>
											<TableCell align="right">
												<Typography variant="body2" fontFamily="monospace">
													{parseFloat(item.quantity).toFixed(3)} {item.uom_code}
												</Typography>
											</TableCell>
											<TableCell align="right">
												<TextField
													size="small"
													type="number"
													value={item.rate}
													onChange={e => setItemRate(idx, e.target.value)}
													inputProps={{ min: 0, step: '0.0001', style: { textAlign: 'right', fontFamily: 'monospace' } }}
													sx={{ width: 100 }}
												/>
											</TableCell>
											<TableCell align="right">
												<Typography variant="body2" fontFamily="monospace">
													{fmt2(base)}
												</Typography>
											</TableCell>
											<TableCell>
												<Autocomplete
													multiple
													size="small"
													options={allTaxes}
													value={allTaxes.filter(t => item.taxes.includes(t.id))}
													onChange={(_, val) => setItemTaxes(idx, val.map(t => t.id))}
													getOptionLabel={(t: Tax) => t.name}
													isOptionEqualToValue={(o, v) => o.id === v.id}
													renderTags={(value, getTagProps) =>
														value.map((t, i) => (
															<Chip
																{...getTagProps({ index: i })}
																key={t.id}
																label={t.name}
																size="small"
																color="info"
																variant="outlined"
																sx={{ fontSize: 10 }}
															/>
														))
													}
													renderInput={params => (
														<TextField {...params} placeholder={item.taxes.length ? '' : 'No tax'} />
													)}
													sx={{ minWidth: 240 }}
												/>
											</TableCell>
											<TableCell align="right">
												<Typography variant="body2" fontFamily="monospace" color={itemTax > 0 ? 'text.primary' : 'text.disabled'}>
													{fmt2(itemTax)}
												</Typography>
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					)}
				</Paper>

				{/* ── Other Charges ── */}
				<Paper sx={{ p: 2, mb: 3 }}>
					<Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
						<Typography variant="subtitle2" fontWeight={700}>Other Charges</Typography>
						<Button
							size="small"
							variant="outlined"
							startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
							onClick={addCharge}
						>
							Add Charge
						</Button>
					</Stack>

					{charges.length === 0 && (
						<Typography variant="body2" color="text.disabled" sx={{ py: 1 }}>
							No charges added.
						</Typography>
					)}

					{charges.map((ch, idx) => (
						<Box
							key={idx}
							sx={{
								display: 'flex', flexWrap: 'wrap', alignItems: 'center',
								gap: 1.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider',
								'&:last-child': { borderBottom: 'none' },
							}}
						>
							<TextField
								size="small"
								label="Charge Name"
								value={ch.name}
								onChange={e => updateCharge(idx, 'name', e.target.value)}
								sx={{ minWidth: 160 }}
							/>

							<TextField
								size="small"
								select
								label="Type"
								value={ch.charge_type}
								onChange={e => updateCharge(idx, 'charge_type', e.target.value as 'addition' | 'deduction')}
								SelectProps={{ native: true }}
								sx={{ width: 130 }}
							>
								<option value="addition">Addition</option>
								<option value="deduction">Deduction</option>
							</TextField>

							<TextField
								size="small"
								select
								label="Calculation"
								value={ch.calculation_type}
								onChange={e => updateCharge(idx, 'calculation_type', e.target.value as 'fixed' | 'percentage')}
								SelectProps={{ native: true }}
								sx={{ width: 130 }}
							>
								<option value="fixed">Fixed</option>
								<option value="percentage">Percentage</option>
							</TextField>

							<TextField
								size="small"
								label="Rate"
								type="number"
								value={ch.rate}
								onChange={e => updateCharge(idx, 'rate', e.target.value)}
								inputProps={{ min: 0, step: '0.01' }}
								sx={{ width: 110 }}
							/>

							{/* Computed charge amount preview */}
							<TextField
								size="small"
								label="Amount"
								value={fmt2(
									ch.calculation_type === 'percentage'
										? (subtotal * parseFloat(ch.rate || '0')) / 100
										: parseFloat(ch.rate || '0')
								)}
								InputProps={{ readOnly: true }}
								sx={{ width: 110 }}
							/>

							<FormControlLabel
								control={
									<Switch
										size="small"
										checked={ch.taxable}
										onChange={e => updateCharge(idx, 'taxable', e.target.checked)}
									/>
								}
								label={<Typography variant="body2">Taxable</Typography>}
							/>

							{ch.taxable && (
								<Autocomplete
									multiple
									size="small"
									options={allTaxes}
									value={allTaxes.filter(t => ch.taxes.includes(t.id))}
									onChange={(_, val) => updateCharge(idx, 'taxes', val.map(t => t.id))}
									getOptionLabel={(t: Tax) => t.name}
									isOptionEqualToValue={(o, v) => o.id === v.id}
									renderTags={(value, getTagProps) =>
										value.map((t, i) => (
											<Chip
												{...getTagProps({ index: i })}
												key={t.id}
												label={t.name}
												size="small"
												color="info"
												variant="outlined"
												sx={{ fontSize: 10 }}
											/>
										))
									}
									renderInput={params => <TextField {...params} placeholder="Select taxes" />}
									sx={{ minWidth: 220 }}
								/>
							)}

							<IconButton
								size="small"
								color="error"
								onClick={() => removeCharge(idx)}
								sx={{ ml: 'auto' }}
							>
								<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
							</IconButton>
						</Box>
					))}
				</Paper>

				{/* ── Totals ── */}
				<Paper sx={{ p: 2 }}>
					<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>Summary</Typography>
					<Stack spacing={0.5} sx={{ maxWidth: 360, ml: 'auto' }}>
						<Stack direction="row" justifyContent="space-between">
							<Typography variant="body2" color="text.secondary">Subtotal</Typography>
							<Typography variant="body2" fontFamily="monospace">₹ {fmt2(subtotal)}</Typography>
						</Stack>

						{breakdown.map(b => (
							<Stack key={b.id} direction="row" justifyContent="space-between">
								<Typography variant="body2" color="text.secondary">
									{b.name} ({b.rate}%)
								</Typography>
								<Typography variant="body2" fontFamily="monospace">₹ {fmt2(b.amount)}</Typography>
							</Stack>
						))}

						{parseFloat(discountAmount) > 0 && (
							<Stack direction="row" justifyContent="space-between">
								<Typography variant="body2" color="text.secondary">Discount</Typography>
								<Typography variant="body2" fontFamily="monospace" color="error.main">
									− ₹ {fmt2(discountAmount)}
								</Typography>
							</Stack>
						)}

						<Divider sx={{ my: 0.5 }} />

						<Stack direction="row" justifyContent="space-between">
							<Typography variant="body2" fontWeight={600}>Total (before round off)</Typography>
							<Typography variant="body2" fontWeight={600} fontFamily="monospace">
								₹ {fmt2(totalBeforeRoundOff)}
							</Typography>
						</Stack>

						<Stack direction="row" justifyContent="space-between">
							<Typography variant="body2" color="text.secondary">Round Off</Typography>
							<Typography
								variant="body2"
								fontFamily="monospace"
								color={roundOff >= 0 ? 'success.main' : 'error.main'}
							>
								{roundOff >= 0 ? '+ ₹ ' : '− ₹ '}{fmt2(Math.abs(roundOff))}
							</Typography>
						</Stack>

						<Divider sx={{ my: 0.5 }} />

						<Stack direction="row" justifyContent="space-between">
							<Typography variant="subtitle1" fontWeight={700}>Grand Total</Typography>
							<Typography variant="subtitle1" fontWeight={700} fontFamily="monospace" color="primary.main">
								₹ {fmt2(grandTotal)}
							</Typography>
						</Stack>
					</Stack>
				</Paper>
			</Box>

			{/* ── Sticky footer ── */}
			<Box sx={{
				position: 'sticky', bottom: 0, zIndex: 10,
				bgcolor: 'background.paper',
				borderTop: '1px solid', borderColor: 'divider',
				px: 3, py: 1.5,
			}}>
				<Stack direction="row" justifyContent="space-between" alignItems="center">
					<Stack direction="row" spacing={2}>
						<Typography variant="body2" color="text.secondary">
							Subtotal: <strong>₹ {fmt2(subtotal)}</strong>
						</Typography>
						<Typography variant="body2" color="text.secondary">
							Tax: <strong>₹ {fmt2(taxTotal)}</strong>
						</Typography>
						<Typography variant="body2" fontWeight={700} color="primary.main">
							Grand Total: ₹ {fmt2(grandTotal)}
						</Typography>
					</Stack>
					<Stack direction="row" spacing={1}>
						<Button variant="outlined" color="inherit" onClick={() => navigate(-1)}>
							Back
						</Button>
						<Button
							variant="contained"
							color="primary"
							startIcon={<FuseSvgIcon size={16}>lucide:check</FuseSvgIcon>}
							onClick={handleCreate}
							disabled={loading || !previewLoaded}
						>
							{createMutation.isPending ? 'Creating…' : 'Create Invoice'}
						</Button>
					</Stack>
				</Stack>
			</Box>
		</Box>
	);
}
