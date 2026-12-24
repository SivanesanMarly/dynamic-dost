import { useRef } from 'react';
import { useParams } from 'react-router';
import { useReactToPrint } from 'react-to-print';
import { Box, Button, Stack, Typography } from '@mui/material';
import Link from '@fuse/core/Link';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useCompany } from '@/app/(control-panel)/companies/api/hooks/useCompany';
import { useJobWorkSheetDetail } from '../../api/hooks/useJobWorkOperations';
import { fmtDateTime, fmtQty } from '../ui/format';

export default function JobWorkSheetPrintView() {
	const { stageId } = useParams();
	const id = Number(stageId);
	const { data: sheet, isLoading, isError } = useJobWorkSheetDetail(id);
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);
	const contentRef = useRef<HTMLDivElement>(null);

	const handlePrint = useReactToPrint({
		contentRef,
		documentTitle: sheet ? `Cutting-Job-Sheet-${sheet.order_number}` : 'Cutting-Job-Sheet'
	});

	if (isLoading) return <FuseLoading />;
	if (isError || !sheet) {
		return (
			<Box sx={{ p: 6, textAlign: 'center' }}>
				<Typography variant="h6">Cutting Job Sheet not found.</Typography>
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
						Cutting & Production Job Sheet
					</Typography>
					<Typography
						variant="h5"
						sx={{ fontWeight: 800 }}
					>
						{sheet.order_number} — {sheet.stage_name}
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
						to={`/apps/jobwork/orders/${sheet.order_id}`}
					>
						← Order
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
						<div style={{ fontSize: 19, fontWeight: 800 }}>{company?.name || 'Dynamic Dost'}</div>
						<div style={{ fontSize: 12, color: '#4B5563', marginTop: 2 }}>
							Production Floor — Cutting & Raw Material Sheet
						</div>
					</div>
					<div style={{ textAlign: 'right' }}>
						<div style={{ fontSize: 16, fontWeight: 800 }}>{sheet.order_number}</div>
						<div style={{ fontSize: 11, color: '#6B7280' }}>
							Generated: {fmtDateTime(sheet.generated_at)}
						</div>
					</div>
				</div>

				<div
					style={{
						display: 'grid',
						gridTemplateColumns: 'repeat(3, 1fr)',
						gap: 12,
						background: '#F8FAFC',
						border: '1px solid #E2E8F0',
						borderRadius: 8,
						padding: 14,
						marginBottom: 20,
						fontSize: 12
					}}
				>
					<div>
						<div style={{ fontSize: 10, color: '#64748B', fontWeight: 700 }}>FINISHED ITEM</div>
						<div style={{ fontWeight: 700, marginTop: 2 }}>{sheet.product_name}</div>
						<div style={{ fontSize: 11, color: '#64748B' }}>{sheet.product_code}</div>
					</div>
					<div>
						<div style={{ fontSize: 10, color: '#64748B', fontWeight: 700 }}>SALES ORDER & CUSTOMER</div>
						<div style={{ fontWeight: 700, marginTop: 2 }}>{sheet.sales_order_number}</div>
						<div style={{ fontSize: 11, color: '#64748B' }}>{sheet.customer_name}</div>
					</div>
					<div>
						<div style={{ fontSize: 10, color: '#64748B', fontWeight: 700 }}>STAGE & BOM</div>
						<div style={{ fontWeight: 700, marginTop: 2 }}>
							{sheet.stage_name} ({fmtQty(sheet.stage_planned_qty)} {sheet.stage_uom_code})
						</div>
						<div style={{ fontSize: 11, color: '#64748B' }}>BOM: {sheet.bom_code ?? '—'}</div>
					</div>
				</div>

				<div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>Roll Calculation Summary</div>
				<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 24 }}>
					<thead>
						<tr style={{ background: '#EFF6FF', borderBottom: '2px solid #93C5FD' }}>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>Zip Margin Type</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Cut Length</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>End Margin</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Total Inches</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Inches / Roll</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Net Rolls</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>
								Rolls (+{fmtQty(sheet.extra_percent)}%)
							</th>
						</tr>
					</thead>
					<tbody>
						<tr style={{ borderBottom: '1px solid #E5E7EB' }}>
							<td style={{ padding: '10px' }}>{sheet.zip_end_type_display}</td>
							<td style={{ textAlign: 'right', padding: '10px' }}>{fmtQty(sheet.cut_length_inches)}″</td>
							<td style={{ textAlign: 'right', padding: '10px' }}>{fmtQty(sheet.margin_inches)}″</td>
							<td style={{ textAlign: 'right', padding: '10px' }}>{fmtQty(sheet.total_inches)}″</td>
							<td style={{ textAlign: 'right', padding: '10px' }}>{fmtQty(sheet.inches_per_roll)}″</td>
							<td style={{ textAlign: 'right', padding: '10px' }}>{fmtQty(sheet.rolls_required, 3)}</td>
							<td style={{ textAlign: 'right', padding: '10px', fontWeight: 800, color: '#1D4ED8' }}>
								{fmtQty(sheet.rolls_with_extra, 3)}
							</td>
						</tr>
					</tbody>
				</table>

				<div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>BOM Raw Material Requirement</div>
				<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 32 }}>
					<thead>
						<tr style={{ background: '#F8FAFC', borderBottom: '2px solid #CBD5E1' }}>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>#</th>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>Raw Material</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Qty / Unit</th>
							<th style={{ textAlign: 'right', padding: '8px 10px' }}>Total Required</th>
							<th style={{ textAlign: 'left', padding: '8px 10px' }}>UOM</th>
						</tr>
					</thead>
					<tbody>
						{sheet.lines.map((l, idx) => (
							<tr
								key={l.id}
								style={{ borderBottom: '1px solid #E5E7EB' }}
							>
								<td style={{ padding: '8px 10px' }}>{idx + 1}</td>
								<td style={{ padding: '8px 10px' }}>
									<b>{l.product_name}</b>{' '}
									<span style={{ color: '#6B7280', fontSize: 11 }}>({l.product_code})</span>
								</td>
								<td style={{ textAlign: 'right', padding: '8px 10px' }}>{fmtQty(l.qty_per_unit, 4)}</td>
								<td style={{ textAlign: 'right', padding: '8px 10px', fontWeight: 700 }}>
									{fmtQty(l.required_qty, 3)}
								</td>
								<td style={{ padding: '8px 10px' }}>{l.uom}</td>
							</tr>
						))}
					</tbody>
				</table>

				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '1fr 1fr',
						gap: 32,
						marginTop: 40,
						fontSize: 11,
						color: '#4B5563',
						textAlign: 'center'
					}}
				>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>
						Generated By ({sheet.generated_by_name || 'Supervisor'})
					</div>
					<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Cutting / Production In-Charge</div>
				</div>
			</div>
		</Box>
	);
}
