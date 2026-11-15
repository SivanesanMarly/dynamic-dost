'use client';

import { useEffect, useState } from 'react';
import { Paper, Typography } from '@mui/material';
import { format } from 'date-fns';
import FuseLoading from '@fuse/core/FuseLoading';
import DataTable from 'src/components/data-table/DataTable';
import { DueBill } from '../../api/types';
import { accountingApi } from '../../api/services/accountingApi';

/**
 * Print View for Due Bills Report
 * Renders the full report ready for printing
 */
function DueBillsPrintView({
	fromDate,
	toDate,
	supplierId,
	poNumber,
	period
}: {
	fromDate?: Date;
	toDate?: Date;
	supplierId?: string;
	poNumber?: string;
	period?: 'weekly' | 'monthly';
}) {
	const [data, setData] = useState<DueBill[]>([]);
	const [loading, setLoading] = useState(true);

	// Fetch full data for printing
	useEffect(() => {
		const fetchData = async () => {
			setLoading(true);
			const result = await accountingApi.getDueBillsList({
				from_date: fromDate ? format(fromDate, 'yyyy-MM-dd') : undefined,
				to_date: toDate ? format(toDate, 'yyyy-MM-dd') : undefined,
				supplier: Number(supplierId),
				po_number: poNumber,
				period: period
			});
			setData(result);
			setLoading(false);
		};
		fetchData();
	}, [fromDate, toDate, supplierId, poNumber, period]);

	if (loading) return <FuseLoading />;

	// Calculate summary
	const totalAmount = data.reduce((sum, r) => sum + Number(r.amount || 0), 0);
	const totalDue = data.reduce((sum, r) => sum + Number(r.amount || 0), 0); // adjust if needed

	return (
		<Paper className="flex w-full flex-col gap-4 p-4">
			{/* Report Title */}
			<Typography
				variant="h4"
				align="center"
				gutterBottom
			>
				Due Bills Report
			</Typography>

			{/* Summary Tiles */}
			<div className="mb-4 flex flex-wrap justify-center gap-4">
				<Paper className="flex-1 bg-blue-50 p-4 text-center">
					<Typography variant="h6">Total Amount</Typography>
					<Typography variant="h5">₹{totalAmount.toLocaleString()}</Typography>
				</Paper>
				<Paper className="flex-1 bg-red-50 p-4 text-center">
					<Typography variant="h6">Total Due</Typography>
					<Typography variant="h5">₹{totalDue.toLocaleString()}</Typography>
				</Paper>
			</div>

			{/* Full Table */}
			<DataTable
				data={data}
				columns={[
					{ header: 'S.No', Cell: ({ row }) => row.index + 1 },
					{ header: 'Supplier', accessorKey: 'supplier_name' },
					{ header: 'Supplier Inv No', accessorKey: 'supplier_invoice_number' },
					{ header: 'Supplier Inv Date', accessorKey: 'supplier_invoice_date' },
					{ header: 'Company PO No', accessorKey: 'company_po_number' },
					{ header: 'Due Date', accessorKey: 'due_date' },
					{
						header: 'Amount',
						accessorKey: 'amount',
						Cell: ({ row }) => `₹${row.original.amount?.toLocaleString()}`
					},
					{
						header: 'Due Amount',
						accessorKey: 'due_amount',
						Cell: ({ row }) => `₹${row.original.due_amount?.toLocaleString()}`
					}
				]}
				enablePagination={false} // full report, no pagination
				enableGlobalFilter={false} // no search
				enableSorting={false} // no sorting for print
			/>
		</Paper>
	);
}

export default DueBillsPrintView;
