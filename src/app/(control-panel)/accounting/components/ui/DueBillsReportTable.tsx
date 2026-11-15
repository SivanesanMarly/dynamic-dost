'use client';

import { useMemo, useRef, useState } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import DataTable from 'src/components/data-table/DataTable';
import FuseLoading from '@fuse/core/FuseLoading';
import { Paper, Button, TextField, Autocomplete, MenuItem, Card, CardContent, Typography } from '@mui/material';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';
import { format } from 'date-fns';
import { useDueBillsReport } from '../../api/hooks/useDueBillsReport';
import { DueBill } from '../../api/types';
import { usePrintableTable } from '@/hooks/usePrintableTable';
import DateRangeFilter from 'src/components/DateRangeFilter';

function DueBillsReportTable() {
	const printRef = useRef<HTMLDivElement>(null);
	// const [showPrint, setShowPrint] = useState(false);
	// const [loadingPrint, setLoadingPrint] = useState(false);
	// Filters
	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);
	const [supplierFilter, setSupplierFilter] = useState<number | undefined>(undefined);
	const [poNumberFilter, setPoNumberFilter] = useState<string>('');
	const [periodFilter, setPeriodFilter] = useState<'weekly' | 'monthly' | ''>('');

	const debouncedFromDate = useDebounce(fromDate);
	const debouncedToDate = useDebounce(toDate);
	const debouncedSupplierFilter = useDebounce(supplierFilter);
	const debouncedPoNumberFilter = useDebounce(poNumberFilter);
	const debouncedPeriodFilter = useDebounce(periodFilter);

	const { data: suppliers } = useSuppliers();

	const filters = {
		from_date: debouncedFromDate ? format(debouncedFromDate, 'yyyy-MM-dd') : undefined,
		to_date: debouncedToDate ? format(debouncedToDate, 'yyyy-MM-dd') : undefined,
		supplier: debouncedSupplierFilter,
		po_number: debouncedPoNumberFilter || undefined,
		period: debouncedPeriodFilter || undefined
	};

	const { data: report, isLoading } = useDueBillsReport(filters);

	// React-to-print handler
	const { handlePrint, showPrint, loadingPrint } = usePrintableTable({
		ref: printRef,
		title: 'Due Bills Report',
		marginMM: 5,
		landscape: false
	});

	// Inside your component, after fetching report data
	const totals = useMemo(() => {
		const rows = report ?? [];
		return {
			total_amount: rows.reduce((sum, r) => sum + Number(r.amount || 0), 0),
			total_due: rows.reduce((sum, r) => sum + Number(r.due_amount || 0), 0), // can add paid_amount if available
			total_invoices: rows.length
		};
	}, [report]);

	const columns = useMemo<MRT_ColumnDef<DueBill>[]>(
		() => [
			{ accessorKey: 'supplier_name', header: 'Supplier Name' },
			{ accessorKey: 'supplier_invoice_number', header: 'Supplier Inv No' },
			{ accessorKey: 'supplier_invoice_date', header: 'Supp Inv Date' },
			{
				accessorKey: 'due_amount',
				header: 'Due Amount',
				Cell: ({ row }) => `₹ ${row.original.due_amount?.toLocaleString()}`
			},
			{
				accessorKey: 'amount',
				header: 'Amount',
				Cell: ({ row }) => `₹ ${row.original.amount?.toLocaleString()}`
			},
			{ accessorKey: 'due_date', header: 'Due Date' },
			{ accessorKey: 'company_po_number', header: 'Company PO No' }
		],
		[]
	);

	if (isLoading) return <FuseLoading />;

	return (
		<Paper className="flex h-full w-full flex-auto flex-col overflow-hidden p-4">
			<div className="flex justify-end gap-2 p-4">
				<Button
					variant="contained"
					color="primary"
					onClick={handlePrint}
					loading={loadingPrint}
					disabled={loadingPrint}
					// onClick={() => window.open(`/apps/accounting/due-bills-print`, '_blank')}
				>
					Print Report
				</Button>
			</div>

			{/* Filters */}
			<div
				className="grid gap-4 p-4"
				style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}
			>
				<DateRangeFilter
	fromDate={fromDate}
	toDate={toDate}
	onFromChange={setFromDate}
	onToChange={setToDate}
/>
				<Autocomplete
					options={suppliers ?? []}
					getOptionLabel={(option) => option.name}
					value={suppliers?.find((p) => p.id === supplierFilter) ?? null}
					onChange={(_, newValue) => setSupplierFilter(newValue?.id ?? undefined)}
					renderInput={(params) => (
						<TextField
							{...params}
							label="Filter by Supplier"
							size="small"
						/>
					)}
				/>
				<TextField
					label="Company PO Number"
					value={poNumberFilter}
					onChange={(e) => setPoNumberFilter(e.target.value)}
					size="small"
				/>
				<TextField
					select
					label="Period"
					value={periodFilter}
					onChange={(e) => setPeriodFilter(e.target.value as 'weekly' | 'monthly' | '')}
					size="small"
				>
					<MenuItem value="">All</MenuItem>
					<MenuItem value="weekly">Weekly</MenuItem>
					<MenuItem value="monthly">Monthly</MenuItem>
				</TextField>
			</div>
			{/* Dashboard Tiles (Flexbox version) */}
			<div className="mb-4 flex flex-wrap gap-4">
				<Card sx={{ flex: '1 1 200px', backgroundColor: '#e3f2fd' }}>
					<CardContent>
						<Typography variant="subtitle2">Total Invoices</Typography>
						<Typography
							variant="h5"
							fontWeight={700}
						>
							{totals.total_invoices}
						</Typography>
					</CardContent>
				</Card>
				<Card sx={{ flex: '1 1 200px', backgroundColor: '#fff3e0' }}>
					<CardContent>
						<Typography variant="subtitle2">Total Amount</Typography>
						<Typography
							variant="h5"
							fontWeight={700}
						>
							{totals.total_amount.toLocaleString(undefined, { style: 'currency', currency: 'INR' })}
						</Typography>
					</CardContent>
				</Card>
				<Card sx={{ flex: '1 1 200px', backgroundColor: '#ffebee' }}>
					<CardContent>
						<Typography variant="subtitle2">Total Due</Typography>
						<Typography
							variant="h5"
							fontWeight={700}
							color="error"
						>
							{totals.total_due.toLocaleString(undefined, { style: 'currency', currency: 'INR' })}
						</Typography>
					</CardContent>
				</Card>
			</div>
			<div>
				<DataTable
					data={report ?? []}
					columns={columns}
					enableStickyFooter
					enableBatchRowSelection={false}
					showRowNumbers
					enableRowActions={false}
				/>
			</div>
			{/* Print-only table (renders on-demand) */}
			{showPrint && (
				<div ref={printRef}>
					<table style={{ width: '100%', borderCollapse: 'collapse' }}>
						<thead>
							<tr>
								<th>S.No</th>
								<th>Supplier Name</th>
								<th>Supplier Inv No</th>
								<th>Supp Inv Date</th>
								<th>Company PO No</th>
								<th>Due Date</th>
								<th>Amount</th>
								<th>Due Amount</th>
							</tr>
						</thead>
						<tbody>
							{report?.map((row, index) => (
								<tr key={index}>
									<td>{index + 1}</td>
									<td>{row.supplier_name}</td>
									<td>{row.supplier_invoice_number}</td>
									<td>{row.supplier_invoice_date}</td>
									<td>{row.company_po_number}</td>
									<td>{row.due_date}</td>
									<td>₹ {row.amount?.toLocaleString()}</td>
									<td>₹ {row.due_amount?.toLocaleString()}</td>
								</tr>
							))}
						</tbody>
						<tfoot>
							<tr>
								<td
									colSpan={4}
									style={{ textAlign: 'right' }}
								>
									Totals:
								</td>
								<td colSpan={2}></td>
								<td>₹ {totals.total_amount.toLocaleString()}</td>
								<td>₹ {totals.total_due.toLocaleString()}</td>
							</tr>
						</tfoot>
					</table>
				</div>
			)}
		</Paper>
	);
}

export default DueBillsReportTable;
