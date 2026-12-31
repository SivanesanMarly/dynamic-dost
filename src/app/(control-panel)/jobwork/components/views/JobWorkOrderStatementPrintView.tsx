'use client';

import { useMemo, useRef } from 'react';
import { useParams } from 'react-router';
import { useReactToPrint } from 'react-to-print';
import { Box, Button, Stack, Typography } from '@mui/material';
import Link from '@fuse/core/Link';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useCompany } from '@/app/(control-panel)/companies/api/hooks/useCompany';
import { convertToRupeesWords } from '@/utils/number_to_rupees';
import { useJobWorkOrder } from '../../api/hooks/useJobWorkOrders';
import { useOrderAccounts } from '../../api/hooks/useJobWorkOperations';
import { fmtCurrency, fmtDate, fmtQty } from '../ui/format';

export default function JobWorkOrderStatementPrintView() {
	const { orderId } = useParams();
	const id = Number(orderId);
	const { data: order, isLoading: loadingOrder, isError: orderErr } = useJobWorkOrder(id);
	const { data: accounts, isLoading: loadingAcc, isError: accErr } = useOrderAccounts(id);
	const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
	const { data: company } = useCompany(companyId);
	const contentRef = useRef<HTMLDivElement>(null);

	const handlePrint = useReactToPrint({
		contentRef,
		documentTitle: order ? `WorkOrder-Account-Bill-${order.order_number}` : 'WorkOrder-Account-Bill'
	});

	const chronological = useMemo(() => {
		if (!accounts) return [];
		const rows: {
			id: string;
			date: string;
			ref: string;
			worker: string;
			particulars: string;
			modeRef: string;
			credit: number;
			debit: number;
			sortKey: [string, number, number];
			running: number;
		}[] = [];

		for (const b of accounts.bills) {
			if (b.status === 'cancelled' || b.status === 'draft') continue;
			rows.push({
				id: `b-${b.id}`,
				date: b.bill_date,
				ref: b.bill_number,
				worker: b.worker_name,
				particulars: `Worker Bill (${b.status_display}) · ${b.lines.length} receipt(s)`,
				modeRef: '',
				credit: Number(b.payable_amount || 0),
				debit: 0,
				sortKey: [b.bill_date, 0, b.id],
				running: 0
			});
		}

		for (const p of accounts.payments) {
			if (p.status === 'cancelled') continue;
			rows.push({
				id: `p-${p.id}`,
				date: p.payment_date,
				ref: p.payment_number,
				worker: p.worker_name || 'In-House / Direct',
				particulars: `${p.term_label || p.payment_type_display}${p.bill_number ? ` (${p.bill_number})` : ' (Advance)'}`,
				modeRef: `${p.payment_mode}${p.payment_reference ? ` · ${p.payment_reference}` : ''}`,
				credit: 0,
				debit: Number(p.total_settled || p.amount || 0),
				sortKey: [p.payment_date, 1, p.id],
				running: 0
			});
		}

		rows.sort((a, b) => {
			if (a.sortKey[0] !== b.sortKey[0]) return a.sortKey[0].localeCompare(b.sortKey[0]);
			if (a.sortKey[1] !== b.sortKey[1]) return a.sortKey[1] - b.sortKey[1];
			return a.sortKey[2] - b.sortKey[2];
		});

		let run = 0;
		for (const r of rows) {
			run = Number((run + r.credit - r.debit).toFixed(2));
			r.running = run;
		}
		return rows;
	}, [accounts]);

	if (loadingOrder || loadingAcc) return <FuseLoading />;
	if (orderErr || accErr || !order || !accounts) {
		return (
			<Box sx={{ p: 6, textAlign: 'center' }}>
				<Typography variant="h6">Work Order Account Statement not found.</Typography>
				<Button
					sx={{ mt: 2 }}
					component={Link}
					to="/apps/accounting/jobwork-payments?tab=ledger"
					variant="outlined"
				>
					Back to Accounts
				</Button>
			</Box>
		);
	}

	const addr = company?.billing_address;
	const s = accounts.summary;

	return (
		<Box sx={{ minHeight: '100vh', bgcolor: '#F1F5F9', p: { xs: 2, sm: 4 } }}>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1}
				sx={{ maxWidth: 900, mx: 'auto', mb: 2.5 }}
				className="print:hidden"
			>
				<Box>
					<Typography
						variant="caption"
						color="text.secondary"
						sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}
					>
						Work Order Account Bill & Multi-Term Payment Statement
					</Typography>
					<Typography
						variant="h5"
						sx={{ fontWeight: 800 }}
					>
						{order.order_number} · {order.product_name}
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
						to="/apps/accounting/jobwork-payments?tab=ledger"
					>
						← Accounts Ledger
					</Button>
					<Button
						variant="outlined"
						size="small"
						component={Link}
						to={`/apps/jobwork/orders/${order.id}`}
					>
						Order Detail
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
					maxWidth: 900,
					margin: '0 auto',
					background: '#fff',
					color: '#111827',
					borderRadius: 10,
					boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
					padding: '32px 36px',
					fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
					fontSize: 12
				}}
			>
				{/* Company + Document Header */}
				<div
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						borderBottom: '2px solid #0F172A',
						paddingBottom: 14,
						marginBottom: 18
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
							Work Order Account Bill & Statement
						</div>
						<div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{order.order_number}</div>
						<div style={{ fontSize: 11.5, color: '#4B5563' }}>
							Order Date: {fmtDate(order.order_date)} · Mode: <b>{order.job_work_mode_display}</b>
						</div>
					</div>
				</div>

				{/* Order Summary Grid */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '1fr 1fr',
						gap: 14,
						marginBottom: 18
					}}
				>
					<div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
							Work Order Details
						</div>
						<div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 3 }}>{order.product_name}</div>
						<div>
							Qty: <b>{fmtQty(order.qty_for_job_work)} {order.uom_code}</b> · Status: {order.status_display}
						</div>
						{order.customer_name && <div>Customer: {order.customer_name}</div>}
						{order.sales_order_number && <div>Sales Order: {order.sales_order_number}</div>}
					</div>
					<div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
							Accounts Summary
						</div>
						<SummaryLine label="Order / Billed Value" value={fmtCurrency(s.contract_total)} />
						<SummaryLine label="Advances Paid" value={fmtCurrency(s.advance_paid)} />
						<SummaryLine label="Bill Installments Paid" value={fmtCurrency(s.bill_installments_paid)} />
						<SummaryLine label="Total Paid" value={fmtCurrency(s.total_paid)} color="#059669" bold />
						<SummaryLine
							label="Balance Payable"
							value={fmtCurrency(s.balance_payable)}
							color={s.balance_payable > 0 ? '#D97706' : '#059669'}
							bold
						/>
					</div>
				</div>

				{/* Section 1: Planned Multi-Term Schedule */}
				{accounts.terms.length > 0 && (
					<div style={{ marginBottom: 18 }}>
						<div style={sectionTitle}>1. Planned Payment Terms ({accounts.terms.length})</div>
						<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
							<thead>
								<tr style={{ background: '#F8FAFC', borderBottom: '1px solid #CBD5E1' }}>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Term</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>Split %</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>Planned</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>Paid</th>
									<th style={{ textAlign: 'right', padding: '6px 8px' }}>Balance</th>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Due Date</th>
									<th style={{ textAlign: 'left', padding: '6px 8px' }}>Status</th>
								</tr>
							</thead>
							<tbody>
								{accounts.terms.map((t) => (
									<tr
										key={t.id}
										style={{ borderBottom: '1px solid #E5E7EB' }}
									>
										<td style={{ padding: '6px 8px', fontWeight: 700 }}>{t.term_label}</td>
										<td style={{ textAlign: 'right', padding: '6px 8px' }}>
											{Number(t.percentage || 0)}%
										</td>
										<td style={{ textAlign: 'right', padding: '6px 8px' }}>
											{fmtCurrency(t.planned_amount)}
										</td>
										<td style={{ textAlign: 'right', padding: '6px 8px', color: '#059669' }}>
											{fmtCurrency(t.paid_amount)}
										</td>
										<td style={{ textAlign: 'right', padding: '6px 8px', fontWeight: 700 }}>
											{fmtCurrency(t.balance_amount)}
										</td>
										<td style={{ padding: '6px 8px' }}>{fmtDate(t.due_date)}</td>
										<td style={{ padding: '6px 8px' }}>{t.status_display}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}

				{/* Section 2: Chronological Division (Bills + Multi-Term Payments) */}
				<div style={{ marginBottom: 18 }}>
					<div style={sectionTitle}>
						{accounts.terms.length > 0 ? '2.' : '1.'} Work Order Account Statement & Division (
						{chronological.length} entries)
					</div>
					<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
						<thead>
							<tr style={{ background: '#F8FAFC', borderBottom: '2px solid #CBD5E1' }}>
								<th style={{ textAlign: 'left', padding: '7px 8px' }}>Date</th>
								<th style={{ textAlign: 'left', padding: '7px 8px' }}>Ref #</th>
								<th style={{ textAlign: 'left', padding: '7px 8px' }}>Worker</th>
								<th style={{ textAlign: 'left', padding: '7px 8px' }}>Particulars / Term</th>
								<th style={{ textAlign: 'right', padding: '7px 8px' }}>Billed (Cr)</th>
								<th style={{ textAlign: 'right', padding: '7px 8px' }}>Paid (Dr)</th>
								<th style={{ textAlign: 'right', padding: '7px 8px' }}>Running Balance</th>
							</tr>
						</thead>
						<tbody>
							{chronological.map((r) => (
								<tr
									key={r.id}
									style={{ borderBottom: '1px solid #E5E7EB' }}
								>
									<td style={{ padding: '7px 8px', whiteSpace: 'nowrap' }}>{fmtDate(r.date)}</td>
									<td style={{ padding: '7px 8px', fontWeight: 700 }}>{r.ref}</td>
									<td style={{ padding: '7px 8px' }}>{r.worker}</td>
									<td style={{ padding: '7px 8px' }}>
										{r.particulars}
										{r.modeRef && (
											<div style={{ fontSize: 10.5, color: '#6B7280' }}>{r.modeRef}</div>
										)}
									</td>
									<td style={{ textAlign: 'right', padding: '7px 8px' }}>
										{r.credit > 0 ? fmtCurrency(r.credit) : '—'}
									</td>
									<td style={{ textAlign: 'right', padding: '7px 8px', color: '#059669', fontWeight: 700 }}>
										{r.debit > 0 ? fmtCurrency(r.debit) : '—'}
									</td>
									<td style={{ textAlign: 'right', padding: '7px 8px', fontWeight: 800 }}>
										{fmtCurrency(r.running)}
									</td>
								</tr>
							))}
							{chronological.length === 0 && (
								<tr>
									<td
										colSpan={7}
										style={{ textAlign: 'center', padding: 18, color: '#6B7280' }}
									>
										No approved bills or payments recorded on this work order yet.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>

				{/* Amount in Words */}
				<div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 12, fontSize: 11.5 }}>
					<b>Net Balance Payable in Words: </b>
					<span style={{ textTransform: 'capitalize' }}>
						{convertToRupeesWords(Math.abs(s.balance_payable))}
					</span>
				</div>

				{/* Signatures */}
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
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Prepared By (Accounts)</div>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>
						For DYNAMIC DOST (Authorized Signatory)
					</div>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Job Worker / Receiver</div>
				</div>
			</div>
		</Box>
	);
}

const sectionTitle: React.CSSProperties = {
	fontSize: 11.5,
	fontWeight: 700,
	textTransform: 'uppercase',
	color: '#374151',
	marginBottom: 6
};

const SummaryLine = ({
	label,
	value,
	color,
	bold
}: {
	label: string;
	value: string;
	color?: string;
	bold?: boolean;
}) => (
	<div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
		<span style={{ color: '#4B5563' }}>{label}</span>
		<span style={{ fontWeight: bold ? 800 : 600, color: color || '#111827' }}>{value}</span>
	</div>
);
