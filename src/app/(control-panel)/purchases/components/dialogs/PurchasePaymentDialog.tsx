import { useEffect, useState } from 'react';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { format } from 'date-fns/format';
import {
	Autocomplete,
	Box,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	MenuItem,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import { useAvailableDebitNotes } from '../../api/hooks/useAvailableDebitNotes';
import { DebitNoteMinimal } from '../../api/types';

type PaymentMode = 'cash' | 'bank' | 'debit_note';

const TDS_RATE_OPTIONS = [
	{ label: 'None', value: 0 },
	{ label: '0.1%', value: 0.1 },
	{ label: '1%', value: 1 },
	{ label: '2%', value: 2 },
	{ label: '5%', value: 5 },
	{ label: '10%', value: 10 },
	{ label: '20%', value: 20 },
];

interface FormState {
	payment_date: string;
	payment_mode: PaymentMode;
	amount: number;
	tds_amount: number;
	reference_number: string;
	remarks: string;
	debit_note?: number;
}

interface Props {
	open: boolean;
	onClose: () => void;
	onSubmit: (data: FormState) => void;
	supplierName: string;
	supplierId: number;
	invoiceId: number;
	outstandingAmount: number;
}

function PurchasePaymentDialog({
	open,
	onClose,
	onSubmit,
	supplierName,
	supplierId,
	invoiceId,
	outstandingAmount,
}: Props) {
	const getInitialForm = (): FormState => ({
		payment_date: new Date().toISOString().slice(0, 10),
		payment_mode: 'cash',
		amount: outstandingAmount || 0,
		tds_amount: 0,
		reference_number: '',
		remarks: '',
		debit_note: undefined,
	});

	const [form, setForm] = useState<FormState>(getInitialForm());
	const [errors, setErrors] = useState<{ amount?: string; tds_amount?: string; debit_note?: string }>({});
	const [selectedDN, setSelectedDN] = useState<DebitNoteMinimal | null>(null);
	const [tdsRate, setTdsRate] = useState<number>(0);

	const { data: availableDNs = [], isLoading: dnsLoading } = useAvailableDebitNotes(
		form.payment_mode === 'debit_note' ? supplierId : undefined
	);

	useEffect(() => {
		if (open) {
			setForm(getInitialForm());
			setErrors({});
			setSelectedDN(null);
			setTdsRate(0);
		}
	}, [open, outstandingAmount]);

	const handleChange = (field: keyof FormState, value: unknown) => {
		setForm((prev) => ({ ...prev, [field]: value }));
	};

	const handleModeChange = (mode: PaymentMode) => {
		setForm((prev) => ({
			...prev,
			payment_mode: mode,
			debit_note: undefined,
			amount: outstandingAmount || 0,
			tds_amount: 0,
			reference_number: '',
		}));
		setSelectedDN(null);
		setTdsRate(0);
		setErrors({});
	};

	const handleDNSelect = (dn: DebitNoteMinimal | null) => {
		setSelectedDN(dn);
		setForm((prev) => ({
			...prev,
			debit_note: dn?.id ?? undefined,
			amount: dn ? Math.min(outstandingAmount, Number(dn.available_amount)) : outstandingAmount,
			tds_amount: 0,
		}));
		setTdsRate(0);
	};

	// When TDS rate button changes, recalculate TDS amount from current cash amount
	const handleTdsRateChange = (_: unknown, rate: number | null) => {
		const r = rate ?? 0;
		setTdsRate(r);
		const newTds = r > 0 ? parseFloat((form.amount * r / 100).toFixed(2)) : 0;
		setForm((prev) => ({ ...prev, tds_amount: newTds }));
	};

	// When cash amount changes manually, keep TDS rate and recalculate TDS
	const handleAmountChange = (val: number) => {
		const newTds = tdsRate > 0 ? parseFloat((val * tdsRate / 100).toFixed(2)) : form.tds_amount;
		setForm((prev) => ({ ...prev, amount: val, tds_amount: newTds }));
	};

	// When TDS amount is edited manually, clear the rate shortcut
	const handleTdsAmountChange = (val: number) => {
		setTdsRate(0);
		setForm((prev) => ({ ...prev, tds_amount: val }));
	};

	const maxAllowed =
		form.payment_mode === 'debit_note' && selectedDN
			? Math.min(outstandingAmount, Number(selectedDN.available_amount))
			: outstandingAmount;

	const totalSettlement = form.amount + form.tds_amount;

	const validate = () => {
		const errs: typeof errors = {};
		if (!form.amount || form.amount <= 0) {
			errs.amount = 'Amount must be greater than 0';
		} else if (totalSettlement > maxAllowed) {
			errs.amount = `Cash + TDS (₹${totalSettlement.toFixed(2)}) cannot exceed outstanding (₹${maxAllowed.toFixed(2)})`;
		}
		if (form.tds_amount < 0) {
			errs.tds_amount = 'TDS amount cannot be negative';
		}
		if (form.payment_mode === 'debit_note' && !form.debit_note) {
			errs.debit_note = 'Please select a debit note';
		}
		setErrors(errs);
		return Object.keys(errs).length === 0;
	};

	const handleSubmit = () => {
		if (!validate()) return;
		onSubmit(form);
		onClose();
	};

	const isValid =
		form.amount > 0 &&
		form.tds_amount >= 0 &&
		totalSettlement <= maxAllowed &&
		(form.payment_mode !== 'debit_note' || !!form.debit_note);

	const showTds = form.payment_mode !== 'debit_note';

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle>Record Payment for {supplierName}</DialogTitle>

			<DialogContent>
				<Box mt={1} mb={2}>
					<Typography variant="subtitle2" color="error">
						Outstanding Amount: ₹{outstandingAmount.toFixed(2)}
					</Typography>
				</Box>

				<DatePicker
					label="Payment Date"
					value={form.payment_date ? new Date(form.payment_date) : null}
					onChange={(date) => handleChange('payment_date', date ? format(date, 'yyyy-MM-dd') : '')}
					slotProps={{ textField: { fullWidth: true, margin: 'normal', size: 'small' } }}
				/>

				<TextField
					select
					label="Payment Mode"
					value={form.payment_mode}
					onChange={(e) => handleModeChange(e.target.value as PaymentMode)}
					fullWidth
					margin="normal"
					size="small"
				>
					<MenuItem value="cash">Cash</MenuItem>
					<MenuItem value="bank">Bank Transfer</MenuItem>
					<MenuItem value="debit_note">Debit Note</MenuItem>
				</TextField>

				{form.payment_mode === 'debit_note' && (
					<Box mt={1} mb={1}>
						<Autocomplete
							size="small"
							options={availableDNs}
							loading={dnsLoading}
							getOptionLabel={(o) =>
								`${o.debit_note_number} — ₹${Number(o.available_amount).toFixed(2)} available`
							}
							value={selectedDN}
							onChange={(_, v) => handleDNSelect(v)}
							noOptionsText="No approved debit notes with remaining balance"
							disablePortal
							renderInput={(params) => (
								<TextField
									{...params}
									label="Select Debit Note"
									margin="normal"
									size="small"
									error={!!errors.debit_note}
									helperText={errors.debit_note}
								/>
							)}
						/>
						{selectedDN && (
							<Box sx={{ display: 'flex', gap: 1, mt: 0.5, flexWrap: 'wrap' }}>
								<Chip
									size="small"
									label={`DN Total: ₹${Number(selectedDN.grand_total).toFixed(2)}`}
									variant="outlined"
								/>
								<Chip
									size="small"
									color="success"
									label={`Available: ₹${Number(selectedDN.available_amount).toFixed(2)}`}
								/>
							</Box>
						)}
					</Box>
				)}

				<TextField
					label="Amount (Cash Paid to Vendor)"
					type="number"
					value={form.amount}
					onChange={(e) => handleAmountChange(Number(e.target.value))}
					error={!!errors.amount}
					helperText={errors.amount}
					fullWidth
					margin="normal"
					size="small"
					inputProps={{ min: 0, max: maxAllowed, step: '0.01' }}
				/>

				{/* ── TDS Section (not for debit note payments) ── */}
				{showTds && (
					<Box sx={{ mt: 2, mb: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'grey.50' }}>
						<Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
							TDS (Tax Deducted at Source)
						</Typography>

						{/* Quick rate selector */}
						<ToggleButtonGroup
							value={tdsRate}
							exclusive
							onChange={handleTdsRateChange}
							size="small"
							sx={{ flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}
						>
							{TDS_RATE_OPTIONS.map((opt) => (
								<ToggleButton
									key={opt.value}
									value={opt.value}
									sx={{ px: 1.5, py: 0.5, fontSize: '0.75rem', minWidth: 52 }}
								>
									{opt.label}
								</ToggleButton>
							))}
						</ToggleButtonGroup>

						<TextField
							label="TDS Amount"
							type="number"
							value={form.tds_amount}
							onChange={(e) => handleTdsAmountChange(Number(e.target.value))}
							error={!!errors.tds_amount}
							helperText={errors.tds_amount || 'Auto-calculated from rate above, or enter manually'}
							fullWidth
							size="small"
							inputProps={{ min: 0, step: '0.01' }}
						/>
					</Box>
				)}

				{/* ── Settlement Summary ── */}
				{showTds && form.tds_amount > 0 && (
					<Box sx={{ mt: 1, mb: 1 }}>
						<Divider sx={{ mb: 1 }} />
						<Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
							<Chip
								size="small"
								variant="outlined"
								label={`Cash paid: ₹${form.amount.toFixed(2)}`}
							/>
							<Chip
								size="small"
								variant="outlined"
								color="warning"
								label={`TDS withheld: ₹${form.tds_amount.toFixed(2)}`}
							/>
							<Chip
								size="small"
								color={totalSettlement <= maxAllowed ? 'success' : 'error'}
								label={`Total settled: ₹${totalSettlement.toFixed(2)}`}
							/>
						</Box>
					</Box>
				)}

				{form.payment_mode !== 'debit_note' && (
					<TextField
						label="Reference Number"
						value={form.reference_number}
						onChange={(e) => handleChange('reference_number', e.target.value)}
						fullWidth
						margin="normal"
						size="small"
						disabled={form.payment_mode === 'cash'}
						helperText={form.payment_mode === 'cash' ? 'Not required for cash payments' : ''}
					/>
				)}

				<TextField
					label="Remarks"
					value={form.remarks}
					onChange={(e) => handleChange('remarks', e.target.value)}
					multiline
					rows={3}
					fullWidth
					margin="normal"
					size="small"
				/>
			</DialogContent>

			<DialogActions>
				<Button onClick={onClose}>Cancel</Button>
				<Button variant="contained" onClick={handleSubmit} disabled={!isValid}>
					Record Payment
				</Button>
			</DialogActions>
		</Dialog>
	);
}

export default PurchasePaymentDialog;
