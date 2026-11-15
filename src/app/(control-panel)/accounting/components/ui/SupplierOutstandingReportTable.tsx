import { useMemo } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import DataTable from 'src/components/data-table/DataTable';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { ListItemIcon, MenuItem, Paper } from '@mui/material';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { SupplierOutstanding } from '../../api/types';
import { useSupplierOutstandingReport } from '../../api/hooks/useSupplierOutstandingReport';

function SupplierOutstandingReportTable() {
	const { data, isLoading } = useSupplierOutstandingReport();
	const navigate = useNavigate();

	const columns = useMemo<MRT_ColumnDef<SupplierOutstanding>[]>(
		() => [
			{
				accessorKey: 'supplier_name',
				header: 'Supplier'
			},
			{
				accessorKey: 'debit_total',
				header: 'Total Purchases',
				Cell: ({ row }) => (
					<Typography fontWeight={500}>₹ {Number(row.original.debit_total).toLocaleString()}</Typography>
				)
			},
			{
				accessorKey: 'credit_total',
				header: 'Total Payments',
				Cell: ({ row }) => (
					<Typography
						color="green"
						fontWeight={500}
					>
						₹ {Number(row.original.credit_total).toLocaleString()}
					</Typography>
				)
			},
			{
				accessorKey: 'debit_note_total',
				header: 'Debit Notes',
				Cell: ({ row }) => {
					const amount = Number(row.original.debit_note_total ?? 0);
					return (
						<Typography
							fontWeight={500}
							color={amount > 0 ? 'warning.dark' : 'text.secondary'}
							sx={{ cursor: amount > 0 ? 'pointer' : 'default' }}
							onClick={() =>
								amount > 0 &&
								navigate(
									`/apps/accounting/supplier-outstanding-report/${row.original.supplier_id}`
								)
							}
						>
							₹ {amount.toLocaleString()}
						</Typography>
					);
				}
			},
			{
				accessorKey: 'outstanding',
				header: 'Outstanding Amount',
				Cell: ({ row }) => {
					const amount = Number(row.original.outstanding);

					return (
						<Typography
							fontWeight={600}
							color={amount > 0 ? 'error.main' : 'success.main'}
						>
							₹ {amount.toLocaleString()}
						</Typography>
					);
				}
			}
		],
		[navigate]
	);

	if (isLoading) return <FuseLoading />;

	return (
		<Paper
			className="flex h-full w-full flex-auto flex-col overflow-hidden rounded-b-none"
			elevation={2}
		>
			<DataTable
				data={data || []}
				columns={columns}
				showRowNumbers
				renderRowActionMenuItems={({ closeMenu, row }) => [
					<MenuItem
						key="view-details"
						onClick={() => {
							navigate(
								`/apps/accounting/supplier-outstanding-report/${row.original.supplier_id}`
							);
							closeMenu();
						}}
					>
						<ListItemIcon>
							<FuseSvgIcon size={18}>lucide:chart-no-axes-column</FuseSvgIcon>
						</ListItemIcon>
						View Supplier Report
					</MenuItem>
				]}
			/>
		</Paper>
	);
}

export default SupplierOutstandingReportTable;
