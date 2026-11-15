'use client';

import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import { motion } from 'motion/react';
import { Button, TextField, Typography } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import FuseLoading from '@fuse/core/FuseLoading';
import { usePurchaseInvoice } from '../../api/hooks/usePurchaseInvoice';
import { useVerifyPurchaseInvoice } from '../../api/hooks/useVerifyPurchaseInvoice';
import { PurchaseInvoiceItem } from '../../api/types';
import { convertToRupeesWords, formatRupees } from '@/utils/number_to_rupees';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { parseApiError } from '@/utils/drfErrors';

const STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
	draft: { label: 'Draft', bg: '#F3F4F6', text: '#6B7280' },
	verified: { label: 'Verified', bg: '#EFF6FF', text: '#2563EB' },
	approved: { label: 'Approved', bg: '#F0FDF4', text: '#16A34A' },
	posted: { label: 'Posted', bg: '#F0FDF4', text: '#16A34A' },
	cancelled: { label: 'Cancelled', bg: '#FEF2F2', text: '#DC2626' }
};

function Label({ children }: { children: React.ReactNode }) {
	return (
		<p
			style={{
				fontSize: 9,
				fontWeight: 700,
				letterSpacing: '0.12em',
				textTransform: 'uppercase',
				color: '#9CA3AF',
				marginBottom: 4
			}}
		>
			{children}
		</p>
	);
}

function AddressBlock({ label, addr }: { label: string; addr }) {
	if (!addr) return null;

	return (
		<div>
			<Label>{label}</Label>
			{addr.name && (
				<p style={{ fontWeight: 600, color: '#111827', fontSize: 13, marginBottom: 2 }}>{addr.name}</p>
			)}
			<p style={{ color: '#4B5563', fontSize: 12, lineHeight: 1.6 }}>
				{addr.address_line1}
				{addr.address_line2 ? <>, {addr.address_line2}</> : null}
				<br />
				{addr.city}
				{addr.state ? `, ${addr.state}` : ''} {addr.postal_code}
				<br />
				{addr.country}
			</p>
			{addr.gst_no && (
				<p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>
					GSTIN: <span style={{ fontWeight: 600, color: '#374151' }}>{addr.gst_no}</span>
				</p>
			)}
		</div>
	);
}

function TotalsRow({
	label,
	value,
	bold,
	large,
	muted,
	sign,
	topBorder
}: {
	label: string;
	value: string;
	bold?: boolean;
	large?: boolean;
	muted?: boolean;
	sign?: '+' | '-';
	topBorder?: boolean;
}) {
	const valueColor = sign === '-' ? '#DC2626' : sign === '+' ? '#059669' : bold ? '#111827' : '#374151';
	return (
		<div
			style={{
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'baseline',
				padding: large ? '8px 0' : '4px 0',
				borderTop: topBorder ? '1px solid #E5E7EB' : undefined,
				marginTop: topBorder ? 8 : undefined
			}}
		>
			<span
				style={{
					fontSize: large ? 14 : 12,
					fontWeight: bold ? 700 : 400,
					color: muted ? '#9CA3AF' : '#4B5563'
				}}
			>
				{label}
			</span>
			<span style={{ fontSize: large ? 15 : 12, fontWeight: bold ? 700 : 500, color: valueColor }}>
				{sign === '-' ? '−\u202F' : sign === '+' ? '+\u202F' : ''}
				{value}
			</span>
		</div>
	);
}

function PurchaseInvoicePrintView() {
	const { hasPermission } = useAppPermission();
	const canVerify = hasPermission(['perm:purchase-invoices.verify']);
	const { purchaseInvoiceId } = useParams() as { purchaseInvoiceId: string };
	const { data: invoice, isLoading, isError } = usePurchaseInvoice(Number(purchaseInvoiceId));
	const verifyInvoice = useVerifyPurchaseInvoice();
	const printRef = useRef<HTMLDivElement>(null);
	const [remarks, setRemarks] = useState('');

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

	if (isError || !invoice) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				className="flex h-full flex-col items-center justify-center"
			>
				<Typography
					color="text.secondary"
					variant="h5"
				>
					Invoice not found.
				</Typography>
			</motion.div>
		);
	}

	const billing = invoice.purchase_order_detail?.billing_address_detail;
	const shipping = invoice.purchase_order_detail?.shipping_address_detail;
	const companyAddr = invoice.company?.billing_address;
	const additions = invoice.charges?.filter((c) => c.charge_type === 'addition') ?? [];
	const deductions = invoice.charges?.filter((c) => c.charge_type === 'deduction') ?? [];
	const statusMeta = STATUS_META[invoice.status ?? 'draft'] ?? STATUS_META.draft;
	const roundOff = Number(invoice.round_off ?? 0);

	return (
		<div
			style={{ minHeight: '100vh', background: '#F1F5F9', padding: '32px 24px' }}
			className="print:bg-white print:p-0"
		>
			{/* Action bar */}
			<div
				className="print:hidden"
				style={{
					maxWidth: 860,
					margin: '0 auto 20px',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 12
				}}
			>
				<div>
					<p
						style={{
							fontSize: 11,
							color: '#94A3B8',
							fontWeight: 600,
							letterSpacing: '0.08em',
							textTransform: 'uppercase'
						}}
					>
						Purchase Invoice
					</p>
					<p style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>
						{invoice.invoice_number}
					</p>
				</div>
				<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
					{invoice.status === 'draft' && canVerify && (
						<>
							<TextField
								label="Remarks"
								value={remarks}
								onChange={(e) => setRemarks(e.target.value)}
								size="small"
								variant="outlined"
								placeholder="Optional verification remarks…"
								InputLabelProps={{ shrink: true }}
								sx={{ minWidth: 220 }}
							/>
							<Button
								variant="contained"
								color="warning"
								size="small"
								loading={verifyInvoice.isPending}
								onClick={() =>
									verifyInvoice.mutate(
										{ invoiceId: Number(invoice.id), remarks },
										{
											onSuccess: () =>
												enqueueSnackbar(`${invoice.invoice_number} verified`, {
													variant: 'success'
												}),
											onError: async (error: HTTPError) => {
												const { messages } = await parseApiError(error, 'Verification failed.');
												messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
											}
										}
									)
								}
							>
								Verify Invoice
							</Button>
						</>
					)}
					<Button
						variant="outlined"
						size="small"
						onClick={handlePrint}
					>
						Print / Save PDF
					</Button>
				</div>
			</div>

			{/* Paper */}
			<motion.div
				ref={printRef}
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0, transition: { duration: 0.25 } }}
				style={{
					maxWidth: 860,
					margin: '0 auto',
					background: 'white',
					borderRadius: 12,
					boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
					fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
					color: '#111827',
					overflow: 'hidden'
				}}
				className="print:max-w-none print:rounded-none print:shadow-none"
			>
				{/* HEADER BAND */}
				<div
					style={{
						// background: '#0F172A',
						padding: '28px 40px',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'flex-start',
						gap: 24
					}}
				>
					<div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
						<div
							style={{
								width: 44,
								height: 44,
								borderRadius: 10,
								background: 'rgba(255,255,255,0.12)',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								flexShrink: 0
							}}
						>
							<img
								src="/assets/images/logo/logo.svg"
								alt="Logo"
								style={{
									width: 28,
									height: 28,
									objectFit: 'contain'
									// filter: 'brightness(0) invert(1)'
								}}
							/>
						</div>
						<div>
							<p style={{ fontSize: 17, fontWeight: 700, color: 'black', lineHeight: 1.2 }}>
								{invoice.company?.name ?? '—'}
							</p>
							{companyAddr && (
								<p
									style={{
										fontSize: 11,
										// color: 'rgba(255,255,255,0.5)',
										marginTop: 4,
										lineHeight: 1.7
									}}
								>
									{companyAddr.address_line1}
									{companyAddr.address_line2 ? `, ${companyAddr.address_line2}` : ''}
									<br />
									{companyAddr.city}, {companyAddr.state} {companyAddr.postal_code}
									<br />
									{companyAddr.gst_no && <>GSTIN: {companyAddr.gst_no}</>}
								</p>
							)}
						</div>
					</div>
					<div style={{ textAlign: 'right', flexShrink: 0 }}>
						<p
							style={{
								fontSize: 11,
								fontWeight: 700,
								letterSpacing: '0.14em',
								// color: 'rgba(255,255,255,0.4)',
								textTransform: 'uppercase'
							}}
						>
							Purchase Invoice
						</p>
						<p
							style={{
								fontSize: 22,
								fontWeight: 800,
								color: 'black',
								letterSpacing: '-0.02em',
								marginTop: 2
							}}
						>
							{invoice.invoice_number}
						</p>
						<div
							style={{
								display: 'inline-block',
								marginTop: 6,
								padding: '3px 10px',
								borderRadius: 20,
								background: statusMeta.bg,
								color: statusMeta.text,
								fontSize: 10,
								fontWeight: 700,
								letterSpacing: '0.1em',
								textTransform: 'uppercase'
							}}
						>
							{statusMeta.label}
						</div>
						<div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
							{[
								['Invoice Date', invoice.invoice_date],
								['Supplier Inv. No.', invoice.supplier_invoice_number],
								['Supplier Inv. Date', invoice.supplier_invoice_date],
								['PO Number', invoice.purchase_order_detail?.order_number]
								// ['GRN Number', invoice.grn_detail?.grn_number]
							]
								.filter(([, v]) => v)
								.map(([label, value]) => (
									<div
										key={label as string}
										style={{
											display: 'flex',
											justifyContent: 'flex-end',
											gap: 12,
											alignItems: 'baseline'
										}}
									>
										<span style={{ fontSize: 10, color: 'rgba(0,0,0,0.7)' }}>{label}</span>
										<span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(0,0,0,0.9)' }}>
											{value}
										</span>
									</div>
								))}
						</div>
					</div>
				</div>

				{/* ADDRESSES */}
				<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid #F3F4F6' }}>
					<div style={{ padding: '20px 40px', borderRight: '1px solid #F3F4F6' }}>
						<AddressBlock
							label="Bill From (Vendor)"
							addr={billing}
						/>
					</div>
					<div style={{ padding: '20px 40px' }}>
						<AddressBlock
							label="Ship To"
							addr={shipping}
						/>
					</div>
				</div>

				{/* ITEMS TABLE */}
				<div style={{ padding: '24px 40px 0' }}>
					<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
						<thead>
							<tr style={{ borderBottom: '2px solid #E5E7EB' }}>
								{[
									'#',
									'Item Description',
									'UOM',
									'Qty',
									'Rate (₹)',
									'Tax',
									'Tax Amt',
									'Amount (₹)'
								].map((h, i) => (
									<th
										key={h}
										style={{
											padding: '6px 8px 9px',
											fontSize: 9,
											fontWeight: 700,
											letterSpacing: '0.1em',
											textTransform: 'uppercase',
											color: '#9CA3AF',
											textAlign: i <= 1 ? 'left' : 'right',
											whiteSpace: 'nowrap'
										}}
									>
										{h}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{invoice.items.map((item: PurchaseInvoiceItem, i: number) => (
								<tr
									key={item.id ?? i}
									style={{ borderBottom: '1px solid #F9FAFB' }}
								>
									<td
										style={{
											padding: '10px 8px',
											textAlign: 'right',
											color: '#D1D5DB',
											fontSize: 11,
											width: 24
										}}
									>
										{i + 1}
									</td>
									<td style={{ padding: '10px 8px' }}>
										<p style={{ fontWeight: 600, color: '#111827' }}>
											{item.product_detail?.name ?? '—'}
										</p>
										{item.product_detail?.product_code && (
											<p style={{ fontSize: 10, color: '#9CA3AF', marginTop: 1 }}>
												{item.product_detail.product_code}
											</p>
										)}
									</td>
									<td style={{ padding: '10px 8px', textAlign: 'right', color: '#6B7280' }}>
										{item.uom_detail?.name ?? '—'}
									</td>
									<td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 500 }}>
										{Number(item.quantity).toFixed(2)}
									</td>
									<td style={{ padding: '10px 8px', textAlign: 'right', color: '#374151' }}>
										{Number(item.rate).toFixed(2)}
									</td>
									<td
										style={{
											padding: '10px 8px',
											textAlign: 'right',
											color: '#9CA3AF',
											fontSize: 11
										}}
									>
										{item.taxes_detail?.length
											? item.taxes_detail.map((t) => t.name).join(', ')
											: '—'}
									</td>
									<td style={{ padding: '10px 8px', textAlign: 'right', color: '#6B7280' }}>
										{Number(item.tax_amount ?? 0).toFixed(2)}
									</td>
									<td
										style={{
											padding: '10px 8px',
											textAlign: 'right',
											fontWeight: 700,
											color: '#111827'
										}}
									>
										{Number(item.amount ?? 0).toFixed(2)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				{/* SUMMARY */}
				<div
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						gap: 32,
						padding: '20px 40px 28px',
						alignItems: 'flex-start'
					}}
				>
					{/* Left */}
					<div style={{ flex: 1, maxWidth: 340 }}>
						<Label>Amount in Words</Label>
						<p
							style={{
								fontSize: 12,
								fontWeight: 500,
								fontStyle: 'italic',
								color: '#374151',
								lineHeight: 1.6
							}}
						>
							{convertToRupeesWords(Number(invoice.grand_total))}
						</p>

						{invoice.supplier_invoice_amount && (
							<div
								style={{
									marginTop: 14,
									background: '#F8FAFC',
									border: '1px solid #E2E8F0',
									borderRadius: 8,
									padding: '10px 14px'
								}}
							>
								<Label>Supplier Invoice Amount</Label>
								<p style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
									{formatRupees(Number(invoice.supplier_invoice_amount))}
								</p>
							</div>
						)}

						<div
							style={{
								marginTop: 14,
								background: '#F8FAFC',
								border: '1px solid #E2E8F0',
								borderRadius: 8,
								padding: '10px 14px'
							}}
						>
							<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
								<span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>Paid</span>
								<span style={{ fontSize: 12, fontWeight: 500, color: '#64748B' }}>
									{formatRupees(Number(invoice.paid_amount ?? 0))}
								</span>
							</div>
							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									borderTop: '1px solid #E2E8F0',
									paddingTop: 6
								}}
							>
								<span style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>Balance Due</span>
								<span
									style={{
										fontSize: 13,
										fontWeight: 700,
										color: Number(invoice.pending_amount) > 0 ? '#DC2626' : '#16A34A'
									}}
								>
									{formatRupees(Number(invoice.pending_amount ?? invoice.grand_total))}
								</span>
							</div>
						</div>
					</div>

					{/* Right: totals */}
					<div style={{ width: 260, flexShrink: 0 }}>
						<TotalsRow
							label="Subtotal"
							value={formatRupees(Number(invoice.total_amount))}
						/>

						{additions.map((c, i) => (
							<TotalsRow
								key={`add-${i}`}
								label={c.name}
								value={formatRupees(Number(c.amount))}
								sign="+"
							/>
						))}
						{deductions.map((c, i) => (
							<TotalsRow
								key={`ded-${i}`}
								label={c.name}
								value={formatRupees(Number(c.amount))}
								sign="-"
							/>
						))}

						{(invoice.tax_breakdown_detail?.length ?? 0) > 0 && (
							<div
								style={{
									background: '#F8FAFC',
									border: '1px solid #F1F5F9',
									borderRadius: 6,
									padding: '6px 10px',
									margin: '8px 0'
								}}
							>
								<p
									style={{
										fontSize: 9,
										fontWeight: 700,
										letterSpacing: '0.1em',
										textTransform: 'uppercase',
										color: '#94A3B8',
										marginBottom: 4
									}}
								>
									Tax Breakdown
								</p>
								{invoice.tax_breakdown_detail!.map((t, i) => (
									<TotalsRow
										key={i}
										label={`${t.name} (${t.rate}%)`}
										value={formatRupees(Number(t.amount))}
										muted
									/>
								))}
							</div>
						)}

						{roundOff !== 0 && (
							<TotalsRow
								label="Round Off"
								value={formatRupees(Math.abs(roundOff))}
								sign={roundOff < 0 ? '-' : '+'}
								muted
							/>
						)}

						<div
							style={{
								marginTop: 8,
								borderTop: '2px solid #0F172A',
								paddingTop: 10,
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'center'
							}}
						>
							<span style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>Grand Total</span>
							<span style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
								{formatRupees(Number(invoice.grand_total))}
							</span>
						</div>
					</div>
				</div>

				{/* REMARKS */}
				{(invoice.remarks || invoice.verified_remarks) && (
					<div
						style={{
							borderTop: '1px solid #F3F4F6',
							padding: '16px 40px',
							display: 'grid',
							gridTemplateColumns: '1fr 1fr',
							gap: 24
						}}
					>
						{invoice.remarks && (
							<div>
								<Label>Remarks</Label>
								<p style={{ fontSize: 12, color: '#4B5563', lineHeight: 1.6 }}>{invoice.remarks}</p>
							</div>
						)}
						{invoice.verified_remarks && (
							<div>
								<Label>Quality Approval Remarks</Label>
								<p style={{ fontSize: 12, color: '#4B5563', lineHeight: 1.6 }}>
									{invoice.verified_remarks}
								</p>
							</div>
						)}
					</div>
				)}

				{/* VERIFY (screen + draft only) */}
				{invoice.status === 'draft' && (
					<div
						className="print:hidden"
						style={{ borderTop: '1px solid #F3F4F6', padding: '16px 40px' }}
					>
						<Label>Quality Verification</Label>
						<div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginTop: 8 }}>
							<TextField
								label="Approval Remarks"
								value={remarks}
								onChange={(e) => setRemarks(e.target.value)}
								multiline
								rows={2}
								fullWidth
								variant="outlined"
								size="small"
								InputLabelProps={{ shrink: true }}
							/>
							<Button
								variant="contained"
								color="warning"
								disabled={!canVerify}
								loading={verifyInvoice.isPending}
								sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
								onClick={() =>
									verifyInvoice.mutate(
										{ invoiceId: Number(invoice.id), remarks },
										{
											onSuccess: () =>
												enqueueSnackbar(`${invoice.invoice_number} verified`, {
													variant: 'success'
												}),
											onError: async (error: HTTPError) => {
												const { messages } = await parseApiError(error, 'Verification failed.');
												messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
											}
										}
									)
								}
							>
								Verify Invoice
							</Button>
						</div>
					</div>
				)}

				{/* ATTACHMENTS (screen only) */}
				{(invoice.attachments?.length ?? 0) > 0 && (
					<div
						className="print:hidden"
						style={{ borderTop: '1px solid #F3F4F6', padding: '16px 40px' }}
					>
						<Label>Attachments</Label>
						<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
							{invoice.attachments!.map((att, i) => (
								<a
									key={i}
									href={att.file}
									target="_blank"
									rel="noopener noreferrer"
									style={{
										display: 'inline-flex',
										alignItems: 'center',
										gap: 6,
										padding: '4px 12px',
										borderRadius: 6,
										border: '1px solid #BFDBFE',
										background: '#EFF6FF',
										color: '#2563EB',
										fontSize: 12,
										fontWeight: 500,
										textDecoration: 'none'
									}}
								>
									📎 {att.file_name || `Attachment ${i + 1}`}
								</a>
							))}
						</div>
					</div>
				)}

				{/* FOOTER */}
				<div
					style={{
						background: '#0F172A',
						padding: '12px 40px',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center'
					}}
				>
					<p style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.04em' }}>
						This is a computer-generated document. No signature required.
					</p>
					<p style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>{invoice.invoice_number}</p>
				</div>
			</motion.div>
		</div>
	);
}

export default PurchaseInvoicePrintView;
