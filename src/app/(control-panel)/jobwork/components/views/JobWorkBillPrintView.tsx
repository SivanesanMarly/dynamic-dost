import { useRef } from 'react';
import { useParams } from 'react-router';
import { useReactToPrint } from 'react-to-print';
import { Box, Button, Stack, Typography } from '@mui/material';
import Link from '@fuse/core/Link';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useCompany } from '@/app/(control-panel)/companies/api/hooks/useCompany';
import { convertToRupeesWords } from '@/utils/number_to_rupees';
import { useJobWorkBillDetail } from '../../api/hooks/useJobWorkOperations';
import { fmtCurrency, fmtDate, fmtQty } from '../ui/format';

export default function JobWorkBillPrintView() {
	const { billId } = useParams();
	const id = Number(billId);
	const { data: bill, isLoading, isError } = useJobWorkBillDetail(id);
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);
	const contentRef = useRef<HTMLDivElement>(null);

	const handlePrint = useReactToPrint({
		contentRef,
		documentTitle: bill ? `JobWork-Bill-${bill.bill_number}` : 'JobWork-Bill'
	});

	if (isLoading) return <FuseLoading />;
	if (isError || !bill) {
		return (
			<Box sx={{ p: 6, textAlign: 'center' }}>
				<Typography variant="h6">Worker Bill not found.</Typography>
				<Button
					sx={{ mt: 2 }}
					component={Link}
					to="/apps/jobwork/operations"
					variant="outlined"
				>
					Back to Operations
				</Button>
			</Box>
		);
	}

	const addr = company?.billing_address;
	const postedPayments = (bill.payments ?? []).filter((p) => p.status === 'posted');
	const paidAmt = Number(bill.paid_amount ?? 0);
	const balanceAmt = Number(bill.balance_amount ?? Math.max(0, Number(bill.payable_amount || 0) - paidAmt));

	return (
		<Box sx={{ minHeight: '100vh', bgcolor: '#F1F5F9', p: { xs: 2, sm: 4 } }}>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1}
				sx={{ maxWidth: 880, mx: 'auto', mb: 2.5 }}
				className="print:hidden"
			>
				<Box>
					<Typography
						variant="caption"
						color="text.secondary"
						sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}
					>
						Job Work Invoice & Multi-Term Settlement Voucher
					</Typography>
					<Typography
						variant="h5"
						sx={{ fontWeight: 800 }}
					>
						{bill.bill_number} · {bill.status_display}
					</Typography>
				</Box>
				<Stack
					direction="row"
					spacing={1}
				>
					<Button
						variant="outlined"
						size="small"
						component={Link}
						to="/apps/accounting/jobwork-payments?tab=bills"
					>
						← Accounts
					</Button>
					<Button
						variant="outlined"
						size="small"
						component={Link}
						to="/apps/jobwork/operations?tab=bills"
					>
						Operations
					</Button>
					<Button
						variant="contained"
						size="small"
						onClick={() => handlePrint()}
						startIcon={<FuseSvgIcon size={15}>lucide:printer</FuseSvgIcon>}
					>
						Print / Save PDF
					</Button>
				</Stack>
			</Stack>

			<div
				ref={contentRef}
				style={{
					maxWidth: 880,
					margin: '0 auto',
					background: '#fff',
					color: '#111827',
					borderRadius: 10,
					boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
					padding: '32px 36px',
					fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif"
				}}
			>
				{/* Header */}
				<div
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						borderBottom: '2px solid #0F172A',
						paddingBottom: 14,
						marginBottom: 20
					}}
				>
					<div>
						<div style={{ fontSize: 19, fontWeight: 800, letterSpacing: '0.02em' }}>DYNAMIC DOST</div>
						{addr && (
							<div style={{ fontSize: 11, color: '#4B5563', marginTop: 3 }}>
								{[addr.address_line1, addr.city, addr.state, addr.postal_code]
									.filter(Boolean)
									.join(', ')}
							</div>
						)}
						{company?.gst_no && (
							<div style={{ fontSize: 11, fontWeight: 600, marginTop: 3 }}>GSTIN: {company.gst_no}</div>
						)}
					</div>
					<div style={{ textAlign: 'right' }}>
						<div
							style={{
								fontSize: 11,
								fontWeight: 700,
								textTransform: 'uppercase',
								letterSpacing: '0.08em',
								color: '#D97706'
							}}
						>
							Job Work Invoice & Payment Voucher
						</div>
						<div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{bill.bill_number}</div>
						<div style={{ fontSize: 12 }}>
							Date: {fmtDate(bill.bill_date)} · Status: <b>{bill.status_display}</b>
						</div>
					</div>
				</div>

				{/* Worker & Bank Details */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '1fr 1fr',
						gap: 16,
						marginBottom: 20,
						fontSize: 12
					}}
				>
					<div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
							Payee (Job Worker)
						</div>
						<div style={{ fontWeight: 700, fontSize: 14, marginTop: 3 }}>
							{bill.worker_name} ({bill.worker_code})
						</div>
						<div style={{ color: '#4B5563', marginTop: 2 }}>
							{[bill.worker_address, bill.worker_city, bill.worker_state].filter(Boolean).join(', ') ||
								'—'}
						</div>
						{bill.worker_phone && <div>Phone: {bill.worker_phone}</div>}
						{bill.worker_gst && <div>GSTIN: {bill.worker_gst}</div>}
						{bill.worker_pan && <div>PAN: {bill.worker_pan}</div>}
					</div>
					<div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
							Bank & Settlement Details
						</div>
						<div style={{ marginTop: 3 }}>Bank: {bill.worker_bank_name || '—'}</div>
						<div>Account No: {bill.worker_bank_account || '—'}</div>
						<div>IFSC: {bill.worker_bank_ifsc || '—'}</div>
						{bill.payment_mode && (
							<div style={{ marginTop: 4, fontWeight: 600, color: '#059669' }}>
								Latest Payment: {bill.payment_mode}
								{bill.payment_reference ? ` · Ref: ${bill.payment_reference}` : ''}
							</div>
						)}
					</div>
				</div>

				{/* Lines */}
				<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 20 }}>
					<thead>
						<tr style={{ background: '#F8FAFC', borderBottom: '2px solid #CBD5E1' }}>
							<th style={{ textAlign: 'left', padding: '8px 8px' }}>#</th>
							<th style={{ textAlign: 'left', padding: '8px 8px' }}>Receipt / Date</th>
							<th style={{ textAlign: 'left', padding: '8px 8px' }}>Order / Stage</th>
							<th style={{ textAlign: 'left', padding: '8px 8px' }}>Work & Item</th>
							<th style={{ textAlign: 'right', padding: '8px 8px' }}>Good Qty</th>
							<th style={{ textAlign: 'right', padding: '8px 8px' }}>Rate</th>
							<th style={{ textAlign: 'right', padding: '8px 8px' }}>Gross</th>
							<th style={{ textAlign: 'right', padding: '8px 8px' }}>Shortage</th>
							<th style={{ textAlign: 'right', padding: '8px 8px' }}>Net</th>
						</tr>
					</thead>
					<tbody>
						{bill.lines.map((l, idx) => (
							<tr
								key={l.id}
								style={{ borderBottom: '1px solid #E5E7EB' }}
							>
								<td style={{ padding: '8px 8px' }}>{idx + 1}</td>
								<td style={{ padding: '8px 8px' }}>
									<b>{l.receipt_number}</b>
									<div style={{ fontSize: 10, color: '#6B7280' }}>{fmtDate(l.receipt_date)}</div>
								</td>
								<td style={{ padding: '8px 8px' }}>
									{l.order_number}
									<div style={{ fontSize: 10, color: '#6B7280' }}>{l.stage_name}</div>
								</td>
								<td style={{ padding: '8px 8px' }}>
									{l.job_type_name}
									<div style={{ fontSize: 10, color: '#6B7280' }}>{l.output_product_name}</div>
								</td>
								<td style={{ textAlign: 'right', padding: '8px 8px' }}>
									<div>
										{fmtQty(l.qty)} {l.uom_code}
									</div>
									{(Number(l.damaged_qty || 0) > 0 || Number(l.missing_qty || 0) > 0) && (
										<div style={{ fontSize: 10, color: '#B45309' }}>
											{Number(l.damaged_qty || 0) > 0 ? `Dmg: ${fmtQty(l.damaged_qty)}` : ''}
											{Number(l.damaged_qty || 0) > 0 && Number(l.missing_qty || 0) > 0 ? ' · ' : ''}
											{Number(l.missing_qty || 0) > 0 ? `Miss: ${fmtQty(l.missing_qty)}` : ''}
										</div>
									)}
								</td>
								<td style={{ textAlign: 'right', padding: '8px 8px' }}>{fmtCurrency(l.rate)}</td>
								<td style={{ textAlign: 'right', padding: '8px 8px' }}>{fmtCurrency(l.amount)}</td>
								<td style={{ textAlign: 'right', padding: '8px 8px', color: '#DC2626' }}>
									{Number(l.deduction) > 0 ? `-${fmtCurrency(l.deduction)}` : '—'}
								</td>
								<td style={{ textAlign: 'right', padding: '8px 8px', fontWeight: 700 }}>
									{fmtCurrency(l.net)}
								</td>
							</tr>
						))}
					</tbody>
				</table>

				{/* Totals */}
				<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20 }}>
					<div style={{ flex: 1, fontSize: 12 }}>
						<div style={{ fontWeight: 700, color: '#374151' }}>Amount in Words:</div>
						<div style={{ marginTop: 4, textTransform: 'capitalize', color: '#111827' }}>
							{convertToRupeesWords(Number(bill.payable_amount || 0))}
						</div>
						{bill.remarks && (
							<div style={{ marginTop: 10, color: '#4B5563' }}>
								<b>Remarks:</b> {bill.remarks}
							</div>
						)}
					</div>
					<div style={{ width: 290, fontSize: 12, border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<TotalRow
							label="Gross Labor Amount"
							value={fmtCurrency(bill.gross_amount)}
						/>
						<TotalRow
							label="Less: Shortage Deductions"
							value={`- ${fmtCurrency(bill.deduction_amount)}`}
						/>
						{Number(bill.gst_amount) > 0 && (
							<TotalRow
								label={`Add: GST (${fmtQty(bill.gst_percent)}%)`}
								value={`+ ${fmtCurrency(bill.gst_amount)}`}
							/>
						)}
						{Number(bill.tds_amount) > 0 && (
							<TotalRow
								label={`Less: TDS (${fmtQty(bill.tds_percent)}%)`}
								value={`- ${fmtCurrency(bill.tds_amount)}`}
							/>
						)}
						<div
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								borderTop: '2px solid #0F172A',
								marginTop: 8,
								paddingTop: 8,
								fontWeight: 800,
								fontSize: 14
							}}
						>
							<span>Net Payable</span>
							<span>{fmtCurrency(bill.payable_amount)}</span>
						</div>
						{paidAmt > 0 && (
							<>
								<div
									style={{
										display: 'flex',
										justifyContent: 'space-between',
										marginTop: 6,
										color: '#059669',
										fontWeight: 700
									}}
								>
									<span>Paid ({postedPayments.length} term{postedPayments.length === 1 ? '' : 's'})</span>
									<span>- {fmtCurrency(paidAmt)}</span>
								</div>
								<div
									style={{
										display: 'flex',
										justifyContent: 'space-between',
										borderTop: '1px dashed #CBD5E1',
										marginTop: 6,
										paddingTop: 6,
										fontWeight: 800,
										color: balanceAmt > 0 ? '#D97706' : '#059669'
									}}
								>
									<span>Balance Due</span>
									<span>{fmtCurrency(balanceAmt)}</span>
								</div>
							</>
						)}
					</div>
				</div>

				{/* Multi-Term Installment History */}
				{postedPayments.length > 0 && (
					<div style={{ marginTop: 22 }}>
						<div
							style={{
								fontSize: 11,
								fontWeight: 700,
								textTransform: 'uppercase',
								color: '#4B5563',
								marginBottom: 6
							}}
						>
							Payment Terms / Installments Recorded ({postedPayments.length})
						</div>
						<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
							<thead>
								<tr style={{ background: '#F8FAFC', borderBottom: '1px solid #CBD5E1' }}>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Payment #</th>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Date</th>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Term</th>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Mode & Ref</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>Paid</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>TDS</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>Settled</th>
								</tr>
							</thead>
							<tbody>
								{postedPayments.map((p) => (
									<tr
										key={p.id}
										style={{ borderBottom: '1px solid #E5E7EB' }}
									>
										<td style={{ padding: '6px 8px', fontWeight: 700 }}>{p.payment_number}</td>
										<td style={{ padding: '6px 8px' }}>{fmtDate(p.payment_date)}</td>
										<td style={{ padding: '6px 8px' }}>{p.term_label || p.payment_type_display}</td>
										<td style={{ padding: '6px 8px' }}>
											{p.payment_mode}
											{p.payment_reference ? ` · ${p.payment_reference}` : ''}
										</td>
										<td style={{ textAlign: 'right', padding: '6px 8px' }}>
											{fmtCurrency(p.amount)}
										</td>
										<td style={{ textAlign: 'right', padding: '6px 8px' }}>
											{Number(p.tds_amount) > 0 ? fmtCurrency(p.tds_amount) : '—'}
										</td>
										<td style={{ textAlign: 'right', padding: '6px 8px', fontWeight: 700 }}>
											{fmtCurrency(p.total_settled)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}

				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '1fr 1fr 1fr',
						gap: 24,
						marginTop: 44,
						fontSize: 11,
						color: '#4B5563',
						textAlign: 'center'
					}}
				>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>
						Prepared By ({bill.created_by_name || 'Accounts'})
					</div>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>
						For DYNAMIC DOST ({bill.approved_by_name || 'Authorized Signatory'})
					</div>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Receiver Signature</div>
				</div>
			</div>
		</Box>
	);
}

const TotalRow = ({ label, value }: { label: string; value: string }) => (
	<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
		<span style={{ color: '#4B5563' }}>{label}</span>
		<span style={{ fontWeight: 600 }}>{value}</span>
	</div>
);
