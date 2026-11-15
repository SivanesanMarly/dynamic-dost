import { useMemo, useState } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import DataTable from 'src/components/data-table/DataTable';
import {
	Box,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Paper,
	TextField,
	Tooltip,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate } from 'react-router';
import { usePurchaseInvoices } from '../../api/hooks/usePurchaseInvoices';
import { useReapprovePurchaseInvoicePayment } from '../../api/hooks/useReapprovePurchaseInvoicePayment';
import { PurchaseInvoice } from '../../api/types';
import { useSnackbar } from 'notistack';
import AmountDisplay from 'src/components/AmountDisplay';
import { useTableFilters } from 'src/hooks/useTableFilters';

function RejectedPaymentsTable() {
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const { pageIndex, pageSize, setPageIndex, setPageSize } = useTableFilters({});

	const { data: invoices, isLoading } = usePurchaseInvoices({
		payment_approval_status: 'rejected',
		page: pageIndex,
		page_size: pageSize,
	});

	const reapproveMutation = useReapprovePurchaseInvoicePayment();

	const [dialogOpen, setDialogOpen] = useState(false);
	const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);
	const [reapproveRemarks, setReapproveRemarks] = useState('');

	const openReapproveDialog = (invoice: PurchaseInvoice) => {
		setSelectedInvoice(invoice);
		setReapproveRemarks('');
		setDialogOpen(true);
	};

	const handleReapprove = () => {
		if (!selectedInvoice) return;
		reapproveMutation.mutate(
			{ invoiceId: selectedInvoice.id, remarks: reapproveRemarks },
			{
				onSuccess: () => {
					enqueueSnackbar(`Payment for ${selectedInvoice.invoice_number} re-approved`, { variant: 'success' });
					setDialogOpen(false);
				},
				onError: () => enqueueSnackbar('Failed to re-approve payment', { variant: 'error' }),
			}
		);
	};

	const columns = useMemo<MRT_ColumnDef<PurchaseInvoice>[]>(
		() => [
			{
				accessorKey: 'invoice_number',
				header: 'Invoice No',
				Cell: ({ row }) => (
					<Button
						size="small"
						onClick={() => navigate(`/apps/purchases/invoices/${row.original.id}/print`)}
					>
						{row.original.invoice_number}
					</Button>
				),
			},
			{ accessorKey: 'invoice_date', header: 'Invoice Date', size: 120 },
			{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 160 },
			{ accessorKey: 'purchase_order_detail.order_number', header: 'PO No', size: 120 },
			{
				accessorKey: 'grand_total',
				header: 'Total Amount',
				size: 130,
				Cell: ({ row }) => <AmountDisplay value={row.original.grand_total} />,
			},
			{
				accessorKey: 'payment_approval_remarks',
				header: 'Rejection Remarks',
				size: 200,
				Cell: ({ row }) => (
					<Tooltip title={row.original.payment_approval_remarks ?? ''}>
						<Typography variant="body2" color="error" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
							{row.original.payment_approval_remarks || '—'}
						</Typography>
					</Tooltip>
				),
			},
			{
				id: 'reapprove',
				header: 'Action',
				size: 130,
				Cell: ({ row }) => (
					<Button
						size="small"
						variant="contained"
						color="success"
						startIcon={<FuseSvgIcon size={14}>lucide:refresh-cw</FuseSvgIcon>}
						onClick={() => openReapproveDialog(row.original)}
					>
						Re-Approve
					</Button>
				),
			},
		],
		[pageIndex, pageSize]
	);

	return (
		<Paper className="flex h-full w-full flex-auto flex-col overflow-hidden rounded-b-none">
			<Box sx={{ px: 3, pt: 2, pb: 1 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Chip label="Rejected Payments" color="error" size="small" />
					<Typography variant="body2" color="text.secondary">
						Invoices whose payment was rejected — re-approve to send back for payment.
					</Typography>
				</Box>
			</Box>

			<DataTable
				data={invoices?.results ?? []}
				rowCount={invoices?.count ?? 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				muiPaginationProps={{
					rowsPerPageOptions: [10, 20, 50],
					showFirstButton: true,
					showLastButton: true,
				}}
				columns={columns}
				showRowNumbers
			/>

			{/* Re-Approve Dialog */}
			<Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Re-Approve Payment</DialogTitle>
				<DialogContent>
					<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
						Invoice: <strong>{selectedInvoice?.invoice_number}</strong>
						{selectedInvoice?.payment_approval_remarks && (
							<>
								<br />
								Rejected with: <em>{selectedInvoice.payment_approval_remarks}</em>
							</>
						)}
					</Typography>
					<TextField
						label="Re-Approval Remarks"
						value={reapproveRemarks}
						onChange={(e) => setReapproveRemarks(e.target.value)}
						multiline
						rows={3}
						fullWidth
						size="small"
						autoFocus
					/>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDialogOpen(false)}>Cancel</Button>
					<Button
						variant="contained"
						color="success"
						onClick={handleReapprove}
						disabled={reapproveMutation.isPending}
					>
						Re-Approve
					</Button>
				</DialogActions>
			</Dialog>
		</Paper>
	);
}

export default RejectedPaymentsTable;
