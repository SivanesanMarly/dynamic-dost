import { useRef, useState } from 'react';
import {
	Alert,
	Box,
	Button,
	CircularProgress,
	Collapse,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	IconButton,
	TextField,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { format } from 'date-fns/format';
import { PurchasePayment } from '../../api/types';
import { useSendPaymentDetailsEmail } from '../../api/hooks/useSendPaymentDetailsEmail';

// ── Indian-number-system amount-in-words ──────────────────────────────────────
function amountInWords(amount: number): string {
	const ones = [
		'', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
		'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
		'Seventeen', 'Eighteen', 'Nineteen',
	];
	const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

	function lt1000(n: number): string {
		if (n < 20) return ones[n];
		if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
		return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + lt1000(n % 100) : '');
	}

	const n = Math.round(amount);
	if (n === 0) return 'Zero Rupees Only';

	const crore = Math.floor(n / 10_000_000);
	const lakh = Math.floor((n % 10_000_000) / 100_000);
	const thousand = Math.floor((n % 100_000) / 1_000);
	const rest = n % 1_000;

	const parts: string[] = [];
	if (crore) parts.push(lt1000(crore) + ' Crore');
	if (lakh) parts.push(lt1000(lakh) + ' Lakh');
	if (thousand) parts.push(lt1000(thousand) + ' Thousand');
	if (rest) parts.push(lt1000(rest));

	return parts.join(' ') + ' Rupees Only';
}

function fmt(n: number | string | undefined): string {
	return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d?: string): string {
	if (!d) return '—';
	try { return format(new Date(d), 'dd.MM.yyyy'); } catch { return d; }
}

// ── Types ─────────────────────────────────────────────────────────────────────
interface Props {
	payments: PurchasePayment[];
	open: boolean;
	onClose: () => void;
}

// ── Shared table cell style ───────────────────────────────────────────────────
const cell = (extra?: React.CSSProperties): React.CSSProperties => ({
	border: '1px solid #3333cc',
	padding: '5px 10px',
	...extra,
});

// ── Component ─────────────────────────────────────────────────────────────────
export default function PaymentDetailsPrintDialog({ payments, open, onClose }: Props) {
	const printRef = useRef<HTMLDivElement>(null);
	const [showEmail, setShowEmail] = useState(false);
	const [emailInput, setEmailInput] = useState('');
	const [emailStatus, setEmailStatus] = useState<'idle' | 'success' | 'error'>('idle');
	const { mutate: sendEmail, isPending: isSending } = useSendPaymentDetailsEmail();

	if (!payments.length) return null;

	// Use the most recent payment for the header block (UTR, date, bank)
	const latestPayment = payments[0];

	// ── Derived values from latest payment ─────────────────────────────────
	const invoice = (latestPayment as any).invoice_detail as {
		id: number;
		invoice_number: string;
		invoice_date: string;
		grand_total: string | number;
		company?: {
			name: string;
			billing_address?: {
				address_line1?: string;
				address_line2?: string;
				city?: string;
				state?: string;
				postal_code?: string;
			};
		};
	} | null;

	const supplier = (latestPayment as any).supplier_detail as {
		supplier_code?: string;
		name: string;
		billing_city?: string;
		bank_name?: string;
	} | null;

	const company = invoice?.company;
	const billingAddr = company?.billing_address;

	// ── Per-payment row data ────────────────────────────────────────────────
	const rows = payments.map((p) => {
		const pInvoice = (p as any).invoice_detail as typeof invoice;
		const cash = Number(p.amount || 0);
		const tds = Number(p.tds_amount || 0);
		const gross = cash + tds;   // total settlement for this payment
		return { p, pInvoice, cash, tds, gross };
	});

	// ── Aggregate totals ────────────────────────────────────────────────────
	const totalGross = rows.reduce((s, r) => s + r.gross, 0);
	const totalTds   = rows.reduce((s, r) => s + r.tds, 0);
	const totalCash  = rows.reduce((s, r) => s + r.cash, 0);

	const paymentModeLabel = (p: PurchasePayment) =>
		p.payment_mode === 'bank'
			? ((latestPayment as any).supplier_detail?.bank_name || 'Bank Transfer')
			: p.payment_mode === 'cash'
				? 'Cash'
				: 'Debit Note';

	// ── Print ───────────────────────────────────────────────────────────────
	function handlePrint() {
		if (!printRef.current) return;
		const contents = printRef.current.innerHTML;
		const orig = document.body.innerHTML;
		document.body.innerHTML = `
			<style>
				body { font-family: 'Courier New', monospace; color: #00008B; font-size: 13px; padding: 32px; }
				table { border-collapse: collapse; }
				@media print { @page { margin: 20mm; } }
			</style>
			${contents}`;
		window.print();
		document.body.innerHTML = orig;
		window.location.reload();
	}

	// ── Email (uses latest payment id) ──────────────────────────────────────
	function handleSendEmail() {
		if (!latestPayment.id || !emailInput.trim()) return;
		const emails = emailInput.split(',').map((e) => e.trim()).filter(Boolean);
		sendEmail(
			{ paymentId: latestPayment.id, emails },
			{
				onSuccess: () => {
					setEmailStatus('success');
					setEmailInput('');
					setTimeout(() => { setEmailStatus('idle'); setShowEmail(false); }, 2500);
				},
				onError: () => setEmailStatus('error'),
			}
		);
	}

	// ── Document ─────────────────────────────────────────────────────────────
	const doc = (
		<div
			ref={printRef}
			style={{
				fontFamily: "'Courier New', monospace",
				color: '#00008B',
				fontSize: 13,
				padding: 24,
			}}
		>
			{/* ── Title + Company ── */}
			<div style={{ textAlign: 'center', marginBottom: 20 }}>
				<div style={{ fontSize: 16, fontWeight: 700, textDecoration: 'underline', letterSpacing: 2 }}>
					PAYMENT DETAILS
				</div>
				<div style={{ marginTop: 6, fontSize: 15, fontWeight: 700 }}>
					{company?.name ?? ''}
				</div>
				{billingAddr && (
					<>
						{billingAddr.address_line1 && <div>{billingAddr.address_line1}</div>}
						{billingAddr.address_line2 && <div>{billingAddr.address_line2}</div>}
						<div>
							{[billingAddr.city, billingAddr.state].filter(Boolean).join(', ')}
							{billingAddr.postal_code ? ` - ${billingAddr.postal_code}` : ''}
						</div>
					</>
				)}
			</div>

			{/* ── Payer / UTR block (latest payment) ── */}
			<table style={{ width: '100%', borderTop: '1px solid #3333cc', borderBottom: '1px solid #3333cc', marginBottom: 16 }}>
				<tbody>
					<tr>
						<td style={{ width: '50%', verticalAlign: 'top', padding: '8px 12px' }}>
							<div>Debit A/C</div>
							{supplier?.supplier_code && <div>{supplier.supplier_code}</div>}
							<div style={{ fontWeight: 700 }}>{supplier?.name ?? ''}</div>
							{supplier?.billing_city && <div>{supplier.billing_city}</div>}
						</td>
						<td style={{ width: '50%', verticalAlign: 'top', padding: '8px 12px', borderLeft: '1px solid #3333cc' }}>
							<div>UTR No &nbsp;: {latestPayment.reference_number || '—'}</div>
							<div>Date &nbsp;&nbsp;&nbsp;: {fmtDate(latestPayment.payment_date)}</div>
							<div>Bank Name : {paymentModeLabel(latestPayment)}</div>
							<div>Amount&nbsp;&nbsp;: Rs. {fmt(totalGross)}</div>
						</td>
					</tr>
				</tbody>
			</table>

			{/* ── Payments table (one row per payment) ── */}
			<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 8 }}>
				<thead>
					<tr style={{ background: '#E8E8FF' }}>
						{['SN', 'Bill No', 'Bill Date', 'Payment Date', 'Mode', 'Gross Amount', 'TDS Amount', 'Net Amount'].map((h, i) => (
							<th
								key={h}
								style={cell({
									textAlign: i === 0 ? 'center' : i >= 5 ? 'right' : 'left',
									fontWeight: 700,
									whiteSpace: 'nowrap',
								})}
							>
								{h}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map(({ p, pInvoice, gross, tds, cash }, idx) => (
						<tr key={p.id ?? idx}>
							<td style={cell({ textAlign: 'center' })}>{idx + 1}</td>
							<td style={cell()}>{pInvoice?.invoice_number ?? invoice?.invoice_number ?? '—'}</td>
							<td style={cell({ textAlign: 'center', whiteSpace: 'nowrap' })}>
								{fmtDate(pInvoice?.invoice_date ?? invoice?.invoice_date)}
							</td>
							<td style={cell({ textAlign: 'center', whiteSpace: 'nowrap' })}>
								{fmtDate(p.payment_date)}
							</td>
							<td style={cell()}>{paymentModeLabel(p)}</td>
							<td style={cell({ textAlign: 'right' })}>{fmt(gross)}</td>
							<td style={cell({ textAlign: 'right' })}>{fmt(tds)}</td>
							<td style={cell({ textAlign: 'right' })}>{fmt(cash)}</td>
						</tr>
					))}
					{/* Padding rows */}
					{rows.length < 3 && [...Array(3 - rows.length)].map((_, i) => (
						<tr key={`pad-${i}`}>
							{[...Array(8)].map((__, j) => (
								<td key={j} style={cell({ height: 22 })} />
							))}
						</tr>
					))}
					{/* Totals row */}
					{rows.length > 1 && (
						<tr style={{ background: '#E8E8FF' }}>
							<td colSpan={5} style={cell({ fontWeight: 700, textAlign: 'right' })}>Total</td>
							<td style={cell({ textAlign: 'right', fontWeight: 700 })}>{fmt(totalGross)}</td>
							<td style={cell({ textAlign: 'right', fontWeight: 700 })}>{fmt(totalTds)}</td>
							<td style={cell({ textAlign: 'right', fontWeight: 700 })}>{fmt(totalCash)}</td>
						</tr>
					)}
				</tbody>
			</table>

			{/* ── Against Bill ── */}
			<table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
				<tbody>
					<tr>
						<td style={cell({ fontWeight: 700 })}>AGAINST BILL</td>
						<td style={cell({ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' })}>
							{fmt(totalGross)}
						</td>
					</tr>
				</tbody>
			</table>

			{/* ── Amount in words ── */}
			<div style={{ marginBottom: 32 }}>
				Amt in Words: {amountInWords(totalGross).toUpperCase()}
			</div>

			{/* ── Signatory ── */}
			<div style={{ textAlign: 'right', fontWeight: 700, marginTop: 40 }}>
				{company?.name ?? ''}
			</div>
		</div>
	);

	return (
		<Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
			<DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
				<Typography variant="h6">
					Payment Details
					{payments.length > 1 && (
						<Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
							({payments.length} payments)
						</Typography>
					)}
				</Typography>
				<IconButton size="small" onClick={onClose}>
					<FuseSvgIcon size={18}>lucide:x</FuseSvgIcon>
				</IconButton>
			</DialogTitle>

			<Divider />

			<DialogContent sx={{ bgcolor: '#f9f9f9' }}>
				<Box sx={{ bgcolor: 'white', border: '1px solid', borderColor: 'divider', p: 1 }}>
					{doc}
				</Box>
			</DialogContent>

			<Divider />

			{/* ── Email panel ── */}
			<Collapse in={showEmail}>
				<Box sx={{ px: 3, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
					<Typography variant="subtitle2">Send Payment Details via Email</Typography>
					<Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
						<TextField
							size="small"
							fullWidth
							label="Recipient email(s)"
							placeholder="email1@example.com, email2@example.com"
							value={emailInput}
							onChange={(e) => { setEmailInput(e.target.value); setEmailStatus('idle'); }}
							disabled={isSending}
						/>
						<Button
							variant="contained"
							onClick={handleSendEmail}
							disabled={isSending || !emailInput.trim()}
							startIcon={isSending
								? <CircularProgress size={14} />
								: <FuseSvgIcon size={16}>lucide:send</FuseSvgIcon>}
						>
							Send
						</Button>
					</Box>
					{emailStatus === 'success' && (
						<Alert severity="success" sx={{ py: 0 }}>Email sent successfully.</Alert>
					)}
					{emailStatus === 'error' && (
						<Alert severity="error" sx={{ py: 0 }}>Failed to send. Please try again.</Alert>
					)}
				</Box>
				<Divider />
			</Collapse>

			<DialogActions>
				<Button onClick={onClose}>Close</Button>
				<Button
					startIcon={<FuseSvgIcon size={16}>lucide:mail</FuseSvgIcon>}
					onClick={() => { setShowEmail((v) => !v); setEmailStatus('idle'); }}
				>
					{showEmail ? 'Cancel Email' : 'Send Email'}
				</Button>
				<Button
					variant="contained"
					startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}
					onClick={handlePrint}
				>
					Print
				</Button>
			</DialogActions>
		</Dialog>
	);
}
