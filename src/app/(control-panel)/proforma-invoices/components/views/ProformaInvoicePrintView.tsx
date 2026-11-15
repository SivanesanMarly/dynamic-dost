import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { motion } from 'motion/react';
import {
	Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent,
	DialogTitle, TextField, Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FuseLoading from '@fuse/core/FuseLoading';

import { useProformaInvoice, useSendPIEmail } from '../../api/hooks/useProformaInvoices';
import { useCompany } from 'src/app/(control-panel)/companies/api/hooks/useCompany';
import { useCustomer } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import { CustomerAddress } from 'src/app/(control-panel)/customers/api/types';
import { ProformaInvoice, ProformaInvoiceItem, ProformaInvoiceCharge } from '../../api/types';

const PI_ACCENT = '#C17327';
const PI_LIGHT  = '#FDF3E7';

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
	'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function toWords(n: number): string {
	if (n === 0) return 'Zero';
	if (n < 0) return 'Minus ' + toWords(-n);

	const chunks: string[] = [];

	function group(num: number, label: string) {
		if (num === 0) return;
		let s = '';
		if (num >= 100) { s += ONES[Math.floor(num / 100)] + ' Hundred '; num %= 100; }
		if (num >= 20)  { s += TENS[Math.floor(num / 10)] + (num % 10 ? ' ' + ONES[num % 10] : ''); }
		else if (num > 0) { s += ONES[num]; }
		chunks.push(s.trim() + (label ? ' ' + label : ''));
	}

	const crore = Math.floor(n / 10_000_000); n %= 10_000_000;
	const lakh  = Math.floor(n / 100_000);    n %= 100_000;
	const thou  = Math.floor(n / 1_000);      n %= 1_000;
	const rem   = n;

	group(crore, 'Crore');
	group(lakh,  'Lakh');
	group(thou,  'Thousand');
	group(rem,   '');

	return chunks.join(' ').trim();
}

function amountInWords(amount: number): string {
	const rupees = Math.floor(amount);
	const paise  = Math.round((amount - rupees) * 100);
	let result   = 'Rupees ' + toWords(rupees);
	if (paise > 0) result += ' and ' + toWords(paise) + ' Paise';
	return result + ' Only';
}

function PrintDocument({
	pi,
	companyName,
	companyAddress,
	billingAddress,
	shippingAddress,
}: {
	pi: ProformaInvoice;
	companyName?: string;
	companyAddress?: string;
	billingAddress?: CustomerAddress | null;
	shippingAddress?: CustomerAddress | null;
}) {
	const items      = pi.items || [];
	const taxDetails = pi.tax_details || [];
	const charges    = pi.charges || [];
	const subTotal   = Number(pi.total_amount || 0);
	const grandTotal = Number(pi.grand_total || subTotal);

	const piDate = pi.pi_date
		? new Date(pi.pi_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
		: '—';
	const validUntil = pi.valid_until
		? new Date(pi.valid_until).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
		: '—';

	return (
		<div
			style={{
				maxWidth: 860,
				margin: '0 auto',
				background: 'white',
				borderRadius: 12,
				boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
				fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
				color: '#111827',
				overflow: 'hidden',
			}}
			className="print:max-w-none print:rounded-none print:shadow-none"
		>
			{/* Company + Title header */}
			<div style={{ padding: '28px 40px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
				<div style={{ width: 64, height: 64, borderRadius: '50%', background: PI_ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
					<span style={{ fontSize: 28, fontWeight: 800, color: 'white' }}>
						{companyName?.charAt(0) || 'C'}
					</span>
				</div>
				<div style={{ textAlign: 'right' }}>
					<p style={{ fontSize: 15, fontWeight: 700, color: PI_ACCENT, marginBottom: 4 }}>
						{companyName || 'Company'}
					</p>
					{companyAddress && (
						<p style={{ fontSize: 11, color: '#6B7280', lineHeight: 1.6 }}>{companyAddress}</p>
					)}
				</div>
			</div>

			{/* PROFORMA INVOICE title */}
			<div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '8px 40px' }}>
				<div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
				<p style={{ fontSize: 18, fontWeight: 800, letterSpacing: 4, color: PI_ACCENT, whiteSpace: 'nowrap' }}>
					PROFORMA INVOICE
				</p>
				<div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
			</div>

			{/* Bill To + Invoice Details */}
			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, padding: '16px 40px 24px' }}>
				<div>
					<p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 6 }}>
						Bill To
					</p>
					<p style={{ fontSize: 14, fontWeight: 700, color: '#111827', marginBottom: 2 }}>{pi.customer_name}</p>
					{pi.customer_code && (
						<p style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>{pi.customer_code}</p>
					)}
					{billingAddress && (
						<p style={{ fontSize: 11, color: '#374151', lineHeight: 1.7 }}>
							{billingAddress.address_line1}{billingAddress.address_line2 ? <><br />{billingAddress.address_line2}</> : null}
							<br />{billingAddress.city}{billingAddress.state ? `, ${billingAddress.state}` : ''}
							{billingAddress.postal_code ? ` – ${billingAddress.postal_code}` : ''}
							<br />{billingAddress.country}
							{billingAddress.gst_no ? <><br /><span style={{ color: '#6B7280' }}>GST: {billingAddress.gst_no}</span></> : null}
						</p>
					)}

					<div style={{ marginTop: 20 }}>
						<p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 6 }}>
							Ship To
						</p>
						<p style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 4 }}>{pi.customer_name}</p>
						{(shippingAddress || billingAddress) && (
							(() => {
								const addr = shippingAddress || billingAddress!;
								return (
									<p style={{ fontSize: 11, color: '#374151', lineHeight: 1.7 }}>
										{addr.address_line1}{addr.address_line2 ? <><br />{addr.address_line2}</> : null}
										<br />{addr.city}{addr.state ? `, ${addr.state}` : ''}
										{addr.postal_code ? ` – ${addr.postal_code}` : ''}
										<br />{addr.country}
									</p>
								);
							})()
						)}
					</div>
				</div>

				<div>
					<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
						<tbody>
							{[
								{ label: 'Invoice #',    value: pi.pi_number },
								{ label: 'Invoice Date', value: piDate },
								{ label: 'Valid Until',  value: validUntil },
								{ label: 'Status',       value: pi.status_display || pi.status || '—' },
							].map(({ label, value }) => (
								<tr key={label}>
									<td style={{ background: '#F3F4F6', color: '#374151', fontWeight: 700, padding: '7px 12px', fontSize: 11, whiteSpace: 'nowrap' }}>
										{label}
									</td>
									<td style={{ border: '1px solid #E5E7EB', borderLeft: 'none', padding: '7px 12px', color: '#374151' }}>
										{value}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>

			{/* Items */}
			<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
				<thead>
					<tr style={{ background: '#F3F4F6' }}>
						{['#', 'Item & Description', 'Variant', 'Qty', 'UOM', 'Rate', 'Amount'].map((h, i) => (
							<th
								key={h}
								style={{
									padding: i === 0 ? '9px 8px 9px 40px' : i === 6 ? '9px 40px 9px 8px' : '9px 8px',
									textAlign: i >= 3 && i <= 6 ? 'right' : 'left',
									fontWeight: 700,
									color: '#374151',
									fontSize: 11,
								}}
							>
								{h}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{items.map((item: ProformaInvoiceItem, idx: number) => (
						<tr
							key={item.id ?? idx}
							style={{ borderBottom: '1px solid #F1F5F9', background: idx % 2 === 0 ? '#FFFFFF' : '#FAFBFC' }}
						>
							<td style={{ padding: '9px 8px 9px 40px', color: '#9CA3AF', fontSize: 11 }}>{idx + 1}</td>
							<td style={{ padding: '9px 8px' }}>
								<p style={{ fontWeight: 600, color: '#111827', marginBottom: 1 }}>{item.item_name}</p>
								{item.item_code && <p style={{ fontSize: 10, color: '#9CA3AF' }}>{item.item_code}</p>}
							</td>
							<td style={{ padding: '9px 8px', color: '#6B7280', fontSize: 11 }}>
								{item.item_variant_name || '—'}
							</td>
							<td style={{ padding: '9px 8px', textAlign: 'right', fontWeight: 600, fontFamily: 'monospace' }}>
								{Number(item.quantity).toLocaleString()}
							</td>
							<td style={{ padding: '9px 8px', textAlign: 'right', color: '#6B7280', fontSize: 11 }}>
								{item.uom_code}
							</td>
							<td style={{ padding: '9px 8px', textAlign: 'right', fontFamily: 'monospace', color: '#374151' }}>
								{Number(item.rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
							</td>
							<td style={{ padding: '9px 40px 9px 8px', textAlign: 'right', fontWeight: 700, fontFamily: 'monospace' }}>
								{Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
							</td>
						</tr>
					))}
				</tbody>
			</table>

			{/* Totals */}
			<div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 40px' }}>
				<div style={{ minWidth: 320 }}>
					<div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 12 }}>
						<span style={{ color: '#6B7280' }}>Sub Total</span>
						<span style={{ fontFamily: 'monospace' }}>
							₹ {subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
						</span>
					</div>

					{taxDetails.map((t) => {
						const taxAmt = (subTotal * Number(t.rate)) / 100;
						return (
							<div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 }}>
								<span style={{ color: '#6B7280' }}>{t.name} ({t.rate}%)</span>
								<span style={{ fontFamily: 'monospace' }}>
									{taxAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
								</span>
							</div>
						);
					})}

					{charges.map((ch: ProformaInvoiceCharge, ci: number) => {
						const r         = Number(ch.rate || 0);
						const amt       = ch.calculation_type === 'percentage' ? (subTotal * r) / 100 : r;
						const signedAmt = ch.charge_type === 'deduction' ? -amt : amt;
						return (
							<div key={ch.id ?? ci} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 }}>
								<span style={{ color: '#6B7280' }}>
									{ch.name}{ch.calculation_type === 'percentage' ? ` (${ch.rate}%)` : ''}
								</span>
								<span style={{ fontFamily: 'monospace', color: signedAmt < 0 ? '#DC2626' : '#111827' }}>
									{signedAmt < 0 ? '–' : ''}
									{Math.abs(signedAmt).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
								</span>
							</div>
						);
					})}

					<div style={{ borderTop: '1px solid #E5E7EB', margin: '8px 0' }} />
					<div style={{ background: '#F3F4F6', color: '#111827', borderRadius: 6, padding: '8px 14px', display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, fontWeight: 700 }}>
						<span>Grand Total</span>
						<span style={{ fontFamily: 'monospace' }}>
							₹ {grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
						</span>
					</div>

					<div style={{ marginTop: 8, padding: '6px 10px', background: '#FAFAFA', border: '1px dashed #D1D5DB', borderRadius: 4 }}>
						<span style={{ fontSize: 10, color: '#6B7280', fontStyle: 'italic' }}>
							{amountInWords(grandTotal)}
						</span>
					</div>
				</div>
			</div>

			{/* Terms & Conditions */}
			{pi.remarks_customer && (
				<>
					<div style={{ borderTop: '1px solid #E5E7EB', margin: '0 40px' }} />
					<div style={{ padding: '16px 40px 24px' }}>
						<p style={{ fontSize: 11, color: '#6B7280', marginBottom: 6 }}>Thanks for your business.</p>
						<p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>
							Terms &amp; Conditions
						</p>
						<p style={{ fontSize: 11, color: '#374151', lineHeight: 1.6 }}>{pi.remarks_customer}</p>
					</div>
				</>
			)}

			{/* Footer */}
			<div style={{ background: '#F8FAFC', padding: '10px 40px', borderTop: '1px solid #F3F4F6', display: 'flex', justifyContent: 'space-between' }}>
				<p style={{ fontSize: 10, color: '#9CA3AF' }}>Generated on {new Date().toLocaleString()}</p>
				<p style={{ fontSize: 10, color: '#CBD5E1' }}>{pi.pi_number} · {pi.customer_name}</p>
			</div>
		</div>
	);
}

export default function ProformaInvoicePrintView() {
	const { piId } = useParams() as { piId: string };
	const { data: pi, isLoading, isError } = useProformaInvoice(Number(piId));
	const companyId = localStorage.getItem('company_id');
	const { data: company }  = useCompany(companyId);
	const { data: customer } = useCustomer(pi?.customer ?? 0);
	const printRef = useRef<HTMLDivElement>(null);

	const [emailOpen, setEmailOpen] = useState(false);
	const [emailTo,   setEmailTo]   = useState('');
	const [emailCc,   setEmailCc]   = useState('');
	const [emailNote, setEmailNote] = useState('');

	const { mutate: sendEmail, isPending: isSending, isSuccess: emailSent, isError: emailFailed, reset: resetEmail } = useSendPIEmail();

	const billingAddress  = customer?.addresses?.find((a) => a.address_type === 'billing'  && a.is_default)
		?? customer?.addresses?.find((a) => a.address_type === 'billing')
		?? null;
	const shippingAddress = customer?.addresses?.find((a) => a.address_type === 'shipping' && a.is_default)
		?? customer?.addresses?.find((a) => a.address_type === 'shipping')
		?? null;

	const companyAddress = company?.billing_address
		? [
				company.billing_address.address_line1,
				company.billing_address.address_line2,
				company.billing_address.city,
				company.billing_address.state,
				company.billing_address.postal_code,
				company.billing_address.country,
		  ]
				.filter(Boolean)
				.join(', ')
		: undefined;

	function openEmailDialog() {
		setEmailTo(customer?.email ?? '');
		setEmailCc(company?.email_proforma_invoice || company?.email || '');
		setEmailNote('');
		resetEmail();
		setEmailOpen(true);
	}

	function handleSendEmail() {
		if (!pi?.id) return;
		const toEmails = emailTo.split(',').map((e) => e.trim()).filter(Boolean);
		const ccEmails = emailCc.split(',').map((e) => e.trim()).filter(Boolean);
		sendEmail({ id: pi.id, emails: toEmails, cc: ccEmails, note: emailNote || undefined }, {
			onSuccess: () => setEmailNote(''),
		});
	}

	const handlePrint = () => {
		const style = document.createElement('style');
		style.textContent = `@media print { body > *:not(#pi-print-root) { display: none !important; } #pi-print-root { position: fixed; inset: 0; background: white; z-index: 9999; overflow: auto; } }`;
		document.head.appendChild(style);
		const root = document.createElement('div');
		root.id = 'pi-print-root';
		root.innerHTML = printRef.current?.innerHTML ?? '';
		document.body.appendChild(root);
		window.print();
		document.body.removeChild(root);
		document.head.removeChild(style);
	};

	if (isLoading) return <FuseLoading />;

	if (isError || !pi) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				className="flex h-full flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">Proforma Invoice not found.</Typography>
				<Button className="mt-6" component={Link} to="/apps/proforma-invoices/list" variant="outlined">
					Back to List
				</Button>
			</motion.div>
		);
	}

	return (
		<div
			style={{ minHeight: '100vh', background: '#F1F5F9', padding: '32px 24px' }}
			className="print:bg-white print:p-0"
		>
			{/* Action bar */}
			<div
				className="print:hidden"
				style={{ maxWidth: 860, margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
			>
				<div>
					<p style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
						Proforma Invoice
					</p>
					<p style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>{pi.pi_number}</p>
				</div>
				<div style={{ display: 'flex', gap: 8 }}>
					<Button component={Link} to={`/apps/proforma-invoices/${piId}/view`} variant="outlined" size="small">
						← Back
					</Button>
					<Button
						variant="outlined"
						size="small"
						startIcon={<FuseSvgIcon size={16}>lucide:mail</FuseSvgIcon>}
						onClick={openEmailDialog}
					>
						Send Email
					</Button>
					<Button variant="contained" size="small" onClick={handlePrint}>
						Print / Save PDF
					</Button>
				</div>
			</div>

			<motion.div
				ref={printRef}
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0, transition: { duration: 0.25 } }}
			>
				<PrintDocument
					pi={pi}
					companyName={company?.name}
					companyAddress={companyAddress}
					billingAddress={billingAddress}
					shippingAddress={shippingAddress}
				/>
			</motion.div>

			{/* Send Email Dialog */}
			<Dialog open={emailOpen} onClose={() => { setEmailOpen(false); resetEmail(); }} maxWidth="sm" fullWidth>
				<DialogTitle>Send Proforma Invoice by Email</DialogTitle>
				<DialogContent className="flex flex-col gap-4 pt-2">
					{emailSent && (
						<Alert severity="success">
							Proforma Invoice sent successfully to {emailTo}
						</Alert>
					)}
					{emailFailed && (
						<Alert severity="error">
							Failed to send email. Please check SMTP settings and try again.
						</Alert>
					)}
					<TextField
						label="To"
						value={emailTo}
						onChange={(e) => setEmailTo(e.target.value)}
						size="small"
						fullWidth
						placeholder="customer@example.com"
						helperText="Customer's email address"
						disabled={isSending || emailSent}
					/>
					<TextField
						label="CC"
						value={emailCc}
						onChange={(e) => setEmailCc(e.target.value)}
						size="small"
						fullWidth
						placeholder="company@example.com"
						helperText="From Company → Document CC Emails → Proforma Invoice"
						disabled={isSending || emailSent}
					/>
					<TextField
						label="Note (optional)"
						value={emailNote}
						onChange={(e) => setEmailNote(e.target.value)}
						size="small"
						fullWidth
						multiline
						rows={3}
						placeholder="Add a personal note to the customer…"
						disabled={isSending || emailSent}
					/>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button onClick={() => { setEmailOpen(false); resetEmail(); }} color="inherit">
						{emailSent ? 'Close' : 'Cancel'}
					</Button>
					{!emailSent && (
						<Button
							variant="contained"
							color="secondary"
							startIcon={isSending
								? <CircularProgress size={16} color="inherit" />
								: <FuseSvgIcon size={16}>lucide:send</FuseSvgIcon>}
							onClick={handleSendEmail}
							disabled={isSending || !emailTo.trim()}
						>
							{isSending ? 'Sending…' : 'Send'}
						</Button>
					)}
				</DialogActions>
			</Dialog>
		</div>
	);
}
