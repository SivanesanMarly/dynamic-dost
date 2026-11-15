'use client';

import { useState, useMemo, useRef } from 'react';
import { Paper, Button, TextField, Typography } from '@mui/material';
import { format } from 'date-fns';
import FuseLoading from '@fuse/core/FuseLoading';
import DataTable from 'src/components/data-table/DataTable';
import { useAgingReport } from '../../api/hooks/useAgingReport';
import { Invoice } from '../../api/types';
import { MRT_ColumnDef } from 'material-react-table';
import DateRangeFilter from 'src/components/DateRangeFilter';

function AgingReportTable() {
	const printRef = useRef<HTMLDivElement>(null);

	// Filters
	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);

	const filters = {
		from_date: fromDate ? format(fromDate, 'yyyy-MM-dd') : undefined,
		to_date: toDate ? format(toDate, 'yyyy-MM-dd') : undefined
	};

	const { data: report, isLoading } = useAgingReport(filters);

	const handlePrint = () => {
		if (printRef.current) {
			const printContents = printRef.current.innerHTML;
			const originalContents = document.body.innerHTML;

			document.body.innerHTML = printContents;
			window.print();
			document.body.innerHTML = originalContents;
			window.location.reload();
		}
	};

	const columns = useMemo<MRT_ColumnDef<Invoice>[]>(
		() => [
			{ header: 'Invoice No', accessorKey: 'invoice_number' },
			{ header: 'Invoice Date', accessorKey: 'invoice_date' },
			{ header: 'Due Date', accessorKey: 'due_date' },
			{ header: 'Outstanding', accessorKey: 'outstanding_amount' },
			{ header: 'Aging Bucket', accessorKey: 'aging_bucket' }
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
			</div>

			<div
				ref={printRef}
				className="p-4"
			>
				{report?.map((supplier) => (
					<div
						key={supplier.supplier_name}
						className="mb-6"
					>
						<Typography
							variant="h6"
							className="mb-2 font-bold"
						>
							{supplier.supplier_name} - Outstanding: ₹{supplier.total_outstanding.toLocaleString()}
						</Typography>
						<div className="mb-2 grid grid-cols-4 gap-2">
							<Typography>0-30 days: ₹{supplier['_0_30_days']}</Typography>
							<Typography>31-60 days: ₹{supplier['_31_60_days']}</Typography>
							<Typography>61-90 days: ₹{supplier['_61_90_days']}</Typography>
							<Typography>90+ days: ₹{supplier['_90_plus_days days']}</Typography>
						</div>
						<DataTable
							data={supplier.invoices}
							columns={columns}
							enablePagination={false}
							showRowNumbers
							enableRowActions={false}
						/>
					</div>
				))}
			</div>
		</Paper>
	);
}

export default AgingReportTable;
