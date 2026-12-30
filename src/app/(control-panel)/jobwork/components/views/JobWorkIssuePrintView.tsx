import { useRef } from 'react';
import { useParams } from 'react-router';
import { useReactToPrint } from 'react-to-print';
import { Box, Button, Stack, Typography } from '@mui/material';
import Link from '@fuse/core/Link';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useCompany } from '@/app/(control-panel)/companies/api/hooks/useCompany';
import { useJobWorkIssueDetail } from '../../api/hooks/useJobWorkOperations';
import { fmtCurrency, fmtDate, fmtQty } from '../ui/format';

export default function JobWorkIssuePrintView() {
	const { issueId } = useParams();
	const id = Number(issueId);
	const { data: issue, isLoading, isError } = useJobWorkIssueDetail(id);
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);
	const contentRef = useRef<HTMLDivElement>(null);

	const handlePrint = useReactToPrint({
		contentRef,
		documentTitle: issue ? `JobWork-Issue-DC-${issue.issue_number}` : 'JobWork-Issue-DC'
	});

	if (isLoading) return <FuseLoading />;
	if (isError || !issue) {
		return (
			<Box sx={{ p: 6, textAlign: 'center' }}>
				<Typography variant="h6">Outward Material Issue DC not found.</Typography>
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

	return (
		<Box sx={{ minHeight: '100vh', bgcolor: '#F1F5F9', p: { xs: 2, sm: 4 } }}>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				sx={{ maxWidth: 860, mx: 'auto', mb: 2.5 }}
				className="print:hidden"
			>
				<Box>
					<Typography
						variant="caption"
						color="text.secondary"
						sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}
					>
						Outward Job Work Material Issue Challan (GST Sec. 143)
					</Typography>
					<Typography
						variant="h5"
						sx={{ fontWeight: 800 }}
					>
						{issue.issue_number}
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
						to={`/apps/jobwork/orders/${issue.order_id}`}
					>
						← Order
					</Button>
					<Button
						variant="outlined"
						size="small"
						component={Link}
						to="/apps/jobwork/operations"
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
					maxWidth: 860,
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
						paddingBottom: 16,
						marginBottom: 20
					}}
				>
					<div>
						<div style={{ fontSize: 19, fontWeight: 800, color: '#0F172A', letterSpacing: '0.02em' }}>
							DYNAMIC DOST
						</div>
						{addr && (
							<div style={{ fontSize: 11, color: '#4B5563', marginTop: 4, maxWidth: 380 }}>
								{[addr.address_line1, addr.city, addr.state, addr.postal_code]
									.filter(Boolean)
									.join(', ')}
							</div>
						)}
						{company?.gst_no && (
							<div style={{ fontSize: 11, fontWeight: 600, marginTop: 4 }}>GSTIN: {company.gst_no}</div>
						)}
					</div>
					<div style={{ textAlign: 'right' }}>
						<div
							style={{
								fontSize: 11,
								fontWeight: 700,
								letterSpacing: '0.1em',
								textTransform: 'uppercase',
								color: '#0284C7'
							}}
						>
							Delivery Challan — Job Work Outward
						</div>
						<div style={{ fontSize: 10, color: '#6B7280' }}>(Not for Sale · Under Sec. 143 of CGST Act)</div>
						<div style={{ fontSize: 18, fontWeight: 800, marginTop: 6 }}>{issue.issue_number}</div>
						<div style={{ fontSize: 12, color: '#374151' }}>Date: {fmtDate(issue.issue_date)}</div>
					</div>
				</div>

				{/* Party & Dispatch Meta */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '1fr 1fr',
						gap: 20,
						marginBottom: 20,
						fontSize: 12
					}}
				>
					<div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
							Issued To (Job Worker)
						</div>
						<div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>
							{issue.worker_name} ({issue.worker_code})
						</div>
						<div style={{ color: '#4B5563', marginTop: 3 }}>
							{[issue.worker_address, issue.worker_city, issue.worker_state, issue.worker_pincode]
								.filter(Boolean)
								.join(', ') || '—'}
						</div>
						{issue.worker_phone && <div style={{ marginTop: 3 }}>Phone: {issue.worker_phone}</div>}
						{issue.worker_gst && <div style={{ fontWeight: 600 }}>GSTIN: {issue.worker_gst}</div>}
					</div>

					<div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: 12 }}>
						<div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
							Job Order & Dispatch Details
						</div>
						<div style={{ marginTop: 4 }}>
							Job Order: <b>{issue.order_number}</b> (SO: {issue.sales_order_number})
						</div>
						<div>
							Stage / Process: <b>{issue.stage_name}</b> — {issue.job_type_name}
						</div>
						<div>
							Source Warehouse: <b>{issue.warehouse_name}</b>
						</div>
						{issue.expected_return_date && (
							<div>Expected Return: {fmtDate(issue.expected_return_date)}</div>
						)}
						{(issue.transport_name || issue.lr_number || issue.vehicle_number) && (
							<div>
								Transport:{' '}
								{[issue.transport_name, issue.lr_number && `LR ${issue.lr_number}`, issue.vehicle_number]
									.filter(Boolean)
									.join(' · ')}
							</div>
						)}
						{issue.delivery_challan_number && (
							<div>Linked Delivery DC: <b>{issue.delivery_challan_number}</b></div>
						)}
					</div>
				</div>

				{/* Materials Table */}
				<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 20 }}>
					<thead>
						<tr style={{ background: '#F8FAFC', borderBottom: '2px solid #CBD5E1' }}>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>#</th>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>Material Description</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Qty Issued</th>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>UOM</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Rolls</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Pullers</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Shortage Rate</th>
						</tr>
					</thead>
					<tbody>
						{issue.lines.map((l, idx) => (
							<tr
								key={l.id}
								style={{ borderBottom: '1px solid #E5E7EB' }}
							>
								<td style={{ padding: '8px 10px' }}>{idx + 1}</td>
								<td style={{ padding: '8px 10px' }}>
									<b>{l.product_name}</b>{' '}
									<span style={{ color: '#6B7280', fontSize: 11 }}>({l.product_code})</span>
								</td>
								<td style={{ textAlign: 'right', padding: '8px 10px', fontWeight: 700 }}>
									{fmtQty(l.qty)}
								</td>
								<td style={{ padding: '8px 10px' }}>{l.uom_code}</td>
								<td style={{ textAlign: 'right', padding: '8px 10px' }}>{fmtQty(l.rolls_issued)}</td>
								<td style={{ textAlign: 'right', padding: '8px 10px' }}>{fmtQty(l.pullers_issued)}</td>
								<td style={{ textAlign: 'right', padding: '8px 10px' }}>
									{Number(l.deduction_rate) > 0 ? fmtCurrency(l.deduction_rate) : '—'}
								</td>
							</tr>
						))}
					</tbody>
				</table>

				{issue.remarks && (
					<div
						style={{
							background: '#F9FAFB',
							border: '1px solid #E5E7EB',
							borderRadius: 6,
							padding: 10,
							fontSize: 12,
							marginBottom: 24
						}}
					>
						<b>Remarks:</b> {issue.remarks}
					</div>
				)}

				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '1fr 1fr 1fr',
						gap: 24,
						marginTop: 48,
						paddingTop: 12,
						fontSize: 11,
						color: '#4B5563',
						textAlign: 'center'
					}}
				>
					<div>
						<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>
							Prepared By ({issue.posted_by_name || 'Stores'})
						</div>
					</div>
					<div>
						<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Receiver / Job Worker Sign</div>
					</div>
					<div>
						<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Authorized Signatory</div>
					</div>
				</div>
			</div>
		</Box>
	);
}
