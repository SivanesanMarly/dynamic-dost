'use client';

import { useMemo, useRef, useState } from 'react';
import {
	Autocomplete, Box, Button, Chip, Divider, FormControl, InputLabel,
	MenuItem, Select, Stack, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { format } from 'date-fns';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import DateRangeFilter from 'src/components/DateRangeFilter';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';
import { useDueBillsReport } from '../../api/hooks/useDueBillsReport';
import { DueBill } from '../../api/types';
import { usePrintableTable } from '@/hooks/usePrintableTable';

const accent = ADMIN_ACCENTS.accounts;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export default function DueBillsReportView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const printRef = useRef<HTMLDivElement>(null);

	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);
	const [supplierFilter, setSupplierFilter] = useState<number | undefined>(undefined);
	const [poNumberFilter, setPoNumberFilter] = useState('');
	const [periodFilter, setPeriodFilter] = useState<'weekly' | 'monthly' | ''>('');

	const dFrom = useDebounce(fromDate);
	const dTo = useDebounce(toDate);
	const dSupplier = useDebounce(supplierFilter);
	const dPo = useDebounce(poNumberFilter);
	const dPeriod = useDebounce(periodFilter);

	const { data: suppliers = [] } = useSuppliers();

	const filters = {
		from_date: dFrom ? format(dFrom, 'yyyy-MM-dd') : undefined,
		to_date: dTo ? format(dTo, 'yyyy-MM-dd') : undefined,
		supplier: dSupplier,
		po_number: dPo || undefined,
		period: dPeriod || undefined
	};

	const { data: report, isLoading, refetch, isFetching } = useDueBillsReport(filters);
	const rows = report ?? [];

	const totals = useMemo(() => ({
		total_amount: rows.reduce((s, r) => s + Number(r.amount || 0), 0),
		total_due: rows.reduce((s, r) => s + Number(r.due_amount || 0), 0),
		total_invoices: rows.length
	}), [rows]);

	const { handlePrint, showPrint, loadingPrint } = usePrintableTable({
		ref: printRef,
		title: 'Due Bills Report',
		marginMM: 5,
		landscape: false
	});

	const activeFilterCount =
		(fromDate ? 1 : 0) + (toDate ? 1 : 0) + (supplierFilter ? 1 : 0) +
		(poNumberFilter ? 1 : 0) + (periodFilter ? 1 : 0);

	const columns = useMemo<MRT_ColumnDef<DueBill>[]>(() => [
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
						{row.original.supplier_invoice_number && (
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								Inv: {row.original.supplier_invoice_number}
							</Typography>
						)}
					</Box>
				</Box>
			) },
		{ accessorKey: 'supplier_invoice_date', header: 'Inv. date', size: 120,
			Cell: ({ cell }) => cell.getValue<string>() ?? '—' },
		{ accessorKey: 'due_date', header: 'Due date', size: 120 },
		{ accessorKey: 'company_po_number', header: 'PO No.', size: 140,
			Cell: ({ cell }) => cell.getValue<string>() ?? <Typography variant="caption" color="text.disabled">—</Typography> },
		{ accessorKey: 'amount', header: 'Amount', size: 140,
			Cell: ({ row }) => <Typography variant="body2" fontFamily="monospace" fontWeight={600}>{fmtINR(row.original.amount)}</Typography> },
		{ accessorKey: 'due_amount', header: 'Due amount', size: 140,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" fontWeight={700} color="error.main">
					{fmtINR(row.original.due_amount)}
				</Typography>
			) }
	], []);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))' }
				}}>
					<DateRangeFilter fromDate={fromDate} toDate={toDate}
						onFromChange={setFromDate} onToChange={setToDate} />
					<Autocomplete size="small" options={suppliers}
						getOptionLabel={(o) => o.name}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={suppliers.find(s => s.id === supplierFilter) ?? null}
						onChange={(_, v) => setSupplierFilter(v?.id)}
						renderInput={(p) => <TextField {...p} label="Supplier" />} />
					<TextField size="small" label="Company PO number"
						value={poNumberFilter}
						onChange={e => setPoNumberFilter(e.target.value)} />
					<FormControl size="small" fullWidth>
						<InputLabel>Period</InputLabel>
						<Select value={periodFilter} label="Period"
							onChange={e => setPeriodFilter(e.target.value as 'weekly' | 'monthly' | '')}>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="weekly">Weekly</MenuItem>
							<MenuItem value="monthly">Monthly</MenuItem>
						</Select>
					</FormControl>
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { setFromDate(null); setToDate(null); setSupplierFilter(undefined); setPoNumberFilter(''); setPeriodFilter(''); }}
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
			icon="lucide:calendar-clock"
			title="Due Bills Report"
			subtitle="Outstanding supplier invoices with due dates"
			actions={
				<GradientButton accent={accent}
					onClick={() => handlePrint()}
					disabled={loadingPrint || rows.length === 0}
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
			title="All due bills"
			totalCount={rows.length}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:calendar-clock"
			emptyTitle={activeFilterCount > 0 ? 'No due bills match your filters' : 'No due bills found'}
			emptyHint={activeFilterCount > 0 ? 'Try a different supplier, PO or date range.' : 'Invoices with a due date will appear here.'}
			kpis={
				<>
					<KpiTile icon="lucide:file-text" label="Total invoices" value={totals.total_invoices.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-dollar-sign" label="Total amount"
						value={fmtINR(totals.total_amount)} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:clock" label="Total due"
						value={fmtINR(totals.total_due)} color="#ef4444" tint="rgba(239,68,68,0.12)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			desktop={
				<AdminDataTable<DueBill> minTableWidth={1000} enableColumnPinning
					data={rows}
					columns={columns}
					muiTableBodyRowProps={{ sx: { '&:hover td': { bgcolor: 'action.hover' } } }}
				/>
			}
			mobile={
				<>
					{rows.map((r, idx) => (
						<MobileListItem key={idx}
							leading={<TileAvatar label={r.supplier_name ?? 'S'} color={accent.solid} size={40} icon="lucide:building-2" />}
							ariaLabel={`${r.supplier_name}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{r.supplier_name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.supplier_invoice_number ?? '—'} · Due {r.due_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={fmtINR(r.amount)} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`Due ${fmtINR(r.due_amount)}`} size="small" color="error"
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
					<table style={{ width: '100%', borderCollapse: 'collapse' }}>
						<thead>
							<tr>
								<th>S.No</th>
								<th>Supplier</th>
								<th>Supplier Inv No</th>
								<th>Supp Inv Date</th>
								<th>Company PO No</th>
								<th>Due Date</th>
								<th>Amount</th>
								<th>Due Amount</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((row, index) => (
								<tr key={index}>
									<td>{index + 1}</td>
									<td>{row.supplier_name}</td>
									<td>{row.supplier_invoice_number}</td>
									<td>{row.supplier_invoice_date}</td>
									<td>{row.company_po_number}</td>
									<td>{row.due_date}</td>
									<td>₹ {Number(row.amount || 0).toLocaleString()}</td>
									<td>₹ {Number(row.due_amount || 0).toLocaleString()}</td>
								</tr>
							))}
						</tbody>
						<tfoot>
							<tr>
								<td colSpan={4} style={{ textAlign: 'right' }}>Totals:</td>
								<td colSpan={2}></td>
								<td>₹ {totals.total_amount.toLocaleString()}</td>
								<td>₹ {totals.total_due.toLocaleString()}</td>
							</tr>
						</tfoot>
					</table>
				</div>
			)}
		</>
	);
}