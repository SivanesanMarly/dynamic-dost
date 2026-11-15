'use client';

import { useMemo, useRef, useState } from 'react';
import {
	Box, Button, Chip, Divider, Stack, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import DateRangeFilter from 'src/components/DateRangeFilter';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { usePrintableTable } from '@/hooks/usePrintableTable';
import { useAgingReport } from '../../api/hooks/useAgingReport';
import { Invoice, SupplierAging } from '../../api/types';

const accent = ADMIN_ACCENTS.accounts;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export default function AgingReportView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const printRef = useRef<HTMLDivElement>(null);
	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);

	const filters = {
		from_date: fromDate ? fromDate.toISOString().slice(0, 10) : undefined,
		to_date: toDate ? toDate.toISOString().slice(0, 10) : undefined
	};

	const { data: report = [], isLoading, refetch, isFetching } = useAgingReport(filters);

	const totals = useMemo(() => {
		return {
			suppliers: report.length,
			outstanding: report.reduce((s, r) => s + Number(r.total_outstanding || 0), 0),
			invoiceCount: report.reduce((s, r) => s + (r.invoices?.length || 0), 0)
		};
	}, [report]);

	const activeFilterCount = (fromDate ? 1 : 0) + (toDate ? 1 : 0);

	const { handlePrint, showPrint, loadingPrint } = usePrintableTable({
		ref: printRef,
		title: 'Supplier Aging Report',
		marginMM: 10,
		landscape: true
	});

	const columns = useMemo<MRT_ColumnDef<SupplierAging>[]>(() => [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 220,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.supplier_name} color={accent.solid} icon="lucide:building-2" />
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600 }}>{row.original.supplier_name}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
							{row.original.invoices?.length || 0} invoices
						</Typography>
					</Box>
				</Box>
			) },
		{ accessorKey: 'total_outstanding', header: 'Total outstanding', size: 160,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" fontWeight={700} color="error.main">
					{fmtINR(row.original.total_outstanding)}
				</Typography>
			) },
		{ header: '0–30 days', id: 'b0_30', size: 130,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" color="success.main">
					{fmtINR((row.original as any)['0-30 days'] ?? (row.original as any)._0_30_days)}
				</Typography>
			) },
		{ header: '31–60 days', id: 'b31_60', size: 130,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" color="info.main">
					{fmtINR((row.original as any)['31-60 days'] ?? (row.original as any)._31_60_days)}
				</Typography>
			) },
		{ header: '61–90 days', id: 'b61_90', size: 130,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" color="warning.main">
					{fmtINR((row.original as any)['61-90 days'] ?? (row.original as any)._61_90_days)}
				</Typography>
			) },
		{ header: '90+ days', id: 'b90_plus', size: 130,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" fontWeight={700} color="error.main">
					{fmtINR((row.original as any)['90+ days'] ?? (row.original as any)._90_plus_days)}
				</Typography>
			) },
	], []);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }
				}}>
					<DateRangeFilter fromDate={fromDate} toDate={toDate}
						onFromChange={setFromDate} onToChange={setToDate} />
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { setFromDate(null); setToDate(null); }}
							startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
							sx={{ ml: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}>
							Clear filters ({activeFilterCount})
						</Button>
					</Stack>
				)}
			</Box>
			<Divider />
		</>
	);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:hourglass"
			title="Supplier Aging Report"
			subtitle="Outstanding balance grouped by aging buckets"
			actions={
				<GradientButton accent={accent}
					onClick={() => handlePrint()}
					disabled={loadingPrint || report.length === 0}
					startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}>
					{loadingPrint ? 'Preparing…' : 'Print report'}
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			dense
			accent={accent}
			title="All suppliers"
			totalCount={totals.suppliers}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={report.length === 0}
			emptyIcon="lucide:hourglass"
			emptyTitle={activeFilterCount > 0 ? 'No aging data matches your filters' : 'No aging data available'}
			emptyHint={activeFilterCount > 0 ? 'Try a different date range.' : 'Supplier aging will appear here once invoices exist.'}
			kpis={
				<>
					<KpiTile icon="lucide:building-2" label="Suppliers" value={totals.suppliers.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-dollar-sign" label="Total outstanding"
						value={fmtINR(totals.outstanding)} color="#ef4444" tint="rgba(239,68,68,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:file-text" label="Invoices"
						value={totals.invoiceCount.toLocaleString()} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			desktop={
				<AdminDataTable<SupplierAging> minTableWidth={1000} enableColumnPinning
					data={report}
					columns={columns}
					muiTableBodyRowProps={{ sx: { '&:hover td': { bgcolor: 'action.hover' } } }}
				/>
			}
			mobile={
				<>
					{report.map((r, idx) => (
						<MobileListItem key={idx}
							leading={<TileAvatar label={r.supplier_name ?? 'S'} color={accent.solid} size={40} icon="lucide:building-2" />}
							ariaLabel={r.supplier_name}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{r.supplier_name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.invoices?.length || 0} invoices
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={`Outstanding ${fmtINR(r.total_outstanding)}`} size="small" color="error"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`0-30: ${fmtINR((r as any)['0-30 days'])}`} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`90+: ${fmtINR((r as any)['90+ days'])}`} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);

	return (
		<>
			<AdminPageCarded
				header={pageHeader}
				content={content}
				scroll={isMobile ? 'page' : 'content'}
			/>

			{showPrint && (
				<div ref={printRef}>
					<h2 style={{ textAlign: 'center' }}>Supplier Aging Report</h2>
					<table style={{ width: '100%', borderCollapse: 'collapse' }}>
						<thead>
							<tr>
								<th>S.No</th>
								<th>Supplier</th>
								<th>Total Outstanding</th>
								<th>0-30 days</th>
								<th>31-60 days</th>
								<th>61-90 days</th>
								<th>90+ days</th>
							</tr>
						</thead>
						<tbody>
							{report.map((r, i) => (
								<tr key={i}>
									<td>{i + 1}</td>
									<td>{r.supplier_name}</td>
									<td>₹ {Number(r.total_outstanding || 0).toLocaleString()}</td>
									<td>₹ {Number((r as any)['0-30 days'] || 0).toLocaleString()}</td>
									<td>₹ {Number((r as any)['31-60 days'] || 0).toLocaleString()}</td>
									<td>₹ {Number((r as any)['61-90 days'] || 0).toLocaleString()}</td>
									<td>₹ {Number((r as any)['90+ days'] || 0).toLocaleString()}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</>
	);
}