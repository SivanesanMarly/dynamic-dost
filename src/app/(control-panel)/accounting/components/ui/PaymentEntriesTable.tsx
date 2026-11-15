'use client';

import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import DataTable from 'src/components/data-table/DataTable';
import {
	Autocomplete,
	Badge,
	Box,
	Button,
	Chip,
	CircularProgress,
	Collapse,
	Divider,
	ListItemIcon,
	MenuItem,
	Paper,
	TextField,
	Tooltip,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate } from 'react-router';
import Link from '@fuse/core/Link';
import { useSnackbar } from 'notistack';
import { useCreatePurchasePayment } from '@/app/(control-panel)/purchases/api/hooks/useCreatePurchasePayment';
import { PurchaseInvoice, PurchaseInvoiceFilters, PurchasePayment } from '@/app/(control-panel)/purchases/api/types';
import { purchasesApi } from '@/app/(control-panel)/purchases/api/services/purchasesApi';
import PurchasePaymentDialog from '@/app/(control-panel)/purchases/components/dialogs/PurchasePaymentDialog';
import PaymentDetailsPrintDialog from '@/app/(control-panel)/purchases/components/dialogs/PaymentDetailsPrintDialog';
import { useApprovedPurchaseInvoices } from '../../api/hooks/useApprovedPurchaseInvoices';
import { format } from 'date-fns/format';
import { HTTPError } from 'ky';
import { DRFError } from '@/utils/drfErrors';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useAppPermission } from '@/contexts/PermissionProvider';
import DateRangeFilter from 'src/components/DateRangeFilter';
import StatusChip from 'src/components/StatusChip';
import AmountDisplay from 'src/components/AmountDisplay';
import { useTableFilters } from 'src/hooks/useTableFilters';

export default function PaymentEntriesTable() {
	const { hasPermission } = useAppPermission();
	const canRecordPayment = hasPermission(['perm:accounts.record-payment']);
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const [filtersOpen, setFiltersOpen] = useState(false);

	const { filters, debounced, setFilter, resetFilters, pageIndex, pageSize, setPageIndex, setPageSize, activeCount } =
		useTableFilters({
			fromDate: null as Date | null,
			toDate: null as Date | null,
			invoiceNumber: undefined as string | undefined,
			purchaseOrder: undefined as string | undefined,
			grn: undefined as string | undefined,
			supplier: undefined as number | undefined,
			item: undefined as number | undefined,
		});

	const apiFilters: PurchaseInvoiceFilters = {
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		payment_approval_status: 'approved',
		unpaid_or_partial: true,
		purchase_order: debounced.purchaseOrder,
		invoice_number: debounced.invoiceNumber,
		grn: debounced.grn,
		supplier: debounced.supplier,
		item: debounced.item,
		page: pageIndex,
		page_size: pageSize,
	};

	const { data: invoices, isLoading } = useApprovedPurchaseInvoices(apiFilters);
	const { data: products } = useProducts();
	const { data: suppliers } = useSuppliers();
	const createPaymentMutation = useCreatePurchasePayment();

	const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
	const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);
	const [printPayments, setPrintPayments] = useState<PurchasePayment[]>([]);
	const [printOpen, setPrintOpen] = useState(false);
	const [fetchingPrintId, setFetchingPrintId] = useState<number | null>(null);

	const handleOpenPaymentDialog = (invoice: PurchaseInvoice) => {
		setSelectedInvoice(invoice);
		setPaymentDialogOpen(true);
	};

	const handleSubmitPayment = (data) => {
		if (!selectedInvoice) return;
		createPaymentMutation.mutate(
			{ ...data, supplier: selectedInvoice.supplier, invoice: selectedInvoice.id },
			{
				onSuccess: (createdPayment) => {
					enqueueSnackbar('Payment recorded successfully', { variant: 'success' });
					setPaymentDialogOpen(false);
					setPrintPayments([createdPayment]);
					setPrintOpen(true);
				},
				onError: async (error: HTTPError) => {
					const d = (await error.response.json()) as DRFError;
					enqueueSnackbar(d[0], { variant: 'error' });
				},
			}
		);
	};

	const handlePrintDetails = async (invoiceId: number) => {
		setFetchingPrintId(invoiceId);
		try {
			const payments = await purchasesApi.getAllPaymentsForInvoice(invoiceId);
			if (payments.length > 0) {
				setPrintPayments(payments);
				setPrintOpen(true);
			} else {
				enqueueSnackbar('No payments found for this invoice', { variant: 'info' });
			}
		} catch {
			enqueueSnackbar('Failed to load payment details', { variant: 'error' });
		} finally {
			setFetchingPrintId(null);
		}
	};

	const columns = useMemo<MRT_ColumnDef<PurchaseInvoice>[]>(
		() => [
			{
				header: 'S.No',
				Cell: ({ row }) => pageIndex * pageSize + row.index + 1,
				enableSorting: false,
				size: 50,
			},
			{
				accessorKey: 'invoice_number',
				header: 'Invoice No',
				Cell: ({ row }) => (
					<Typography component={Link} to={`/apps/purchases/invoices/${row.original.id}/print`} color="primary">
						<u>{row.original.invoice_number}</u>
					</Typography>
				),
			},
			{ accessorKey: 'invoice_date', header: 'Invoice Date', size: 120 },
			{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 180 },
			{
				accessorKey: 'grand_total',
				header: 'Invoice Total',
				size: 130,
				Cell: ({ row }) => <AmountDisplay value={row.original.grand_total} />,
			},
			{
				id: 'paid_amount',
				header: 'Paid',
				size: 120,
				Cell: ({ row }) => <AmountDisplay value={Number(row.original.paid_amount || 0)} />,
			},
			{
				id: 'outstanding',
				header: 'Outstanding',
				size: 130,
				Cell: ({ row }) => {
					const outstanding = Number(row.original.grand_total) - Number(row.original.paid_amount || 0);
					return (
						<Typography
							variant="body2"
							fontWeight={700}
							color={outstanding > 0 ? 'error.main' : 'success.main'}
						>
							₹{outstanding.toFixed(2)}
						</Typography>
					);
				},
			},
			{
				id: 'payment_approval_remarks',
				header: 'Payment Approval Remarks',
				size: 200,
				Cell: ({ row }) =>
					row.original.payment_approval_remarks ? (
						<Tooltip
							title={row.original.payment_approval_remarks}
							placement="top"
						>
							<Typography
								variant="body2"
								sx={{
									maxWidth: 180,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
									cursor: 'default',
								}}
							>
								{row.original.payment_approval_remarks}
							</Typography>
						</Tooltip>
					) : (
						<Typography
							variant="body2"
							color="text.disabled"
						>
							—
						</Typography>
					),
			},
			{
				id: 'po_remarks',
				header: 'PO Remarks',
				size: 200,
				Cell: ({ row }) =>
					row.original.purchase_order_detail?.remarks ? (
						<Tooltip
							title={row.original.purchase_order_detail.remarks}
							placement="top"
						>
							<Typography
								variant="body2"
								sx={{
									maxWidth: 180,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
									cursor: 'default',
								}}
							>
								{row.original.purchase_order_detail.remarks}
							</Typography>
						</Tooltip>
					) : (
						<Typography
							variant="body2"
							color="text.disabled"
						>
							—
						</Typography>
					),
			},
			{
				id: 'payment_status',
				header: 'Status',
				size: 120,
				Cell: ({ row }) => {
					const paid = Number(row.original.paid_amount || 0);
					const total = Number(row.original.grand_total);
					if (paid <= 0) return <StatusChip status="pending" />;
					if (paid >= total) return <StatusChip status="paid" />;
					return <StatusChip status="partial" />;
				},
			},
		],
		[pageIndex, pageSize]
	);

	const advancedFilterCount = [
		debounced.fromDate,
		debounced.toDate,
		debounced.invoiceNumber,
		debounced.purchaseOrder,
		debounced.grn,
		debounced.supplier,
		debounced.item,
	].filter(Boolean).length;

	return (
		<Paper className="flex h-full w-full flex-auto flex-col overflow-hidden rounded-b-none" elevation={2}>
			{/* Summary banner */}
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 2,
					px: 3,
					py: 1.5,
					bgcolor: 'warning.50',
					borderBottom: '1px solid',
					borderColor: 'warning.200',
				}}
			>
				<FuseSvgIcon size={18} color="warning">lucide:clock</FuseSvgIcon>
				<Typography variant="body2" color="warning.dark" fontWeight={600}>
					Showing invoices approved for payment with outstanding balance
				</Typography>
				{invoices?.count != null && (
					<Chip
						label={`${invoices.count} invoices`}
						size="small"
						color="warning"
						sx={{ ml: 'auto' }}
					/>
				)}
			</Box>

			{/* Filter toggle bar */}
			<div className="flex items-center gap-2 px-4 pt-3 pb-2">
				<Badge
					badgeContent={advancedFilterCount}
					color="primary"
					invisible={advancedFilterCount === 0 || filtersOpen}
				>
					<Button
						size="small"
						variant={filtersOpen ? 'contained' : 'outlined'}
						startIcon={<FuseSvgIcon size={16}>lucide:sliders-horizontal</FuseSvgIcon>}
						onClick={() => setFiltersOpen((v) => !v)}
					>
						{filtersOpen ? 'Hide Filters' : `Filters${advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}`}
					</Button>
				</Badge>
				{activeCount > 0 && (
					<Button size="small" color="inherit" onClick={resetFilters}>
						Clear all
					</Button>
				)}
			</div>

			<Collapse in={filtersOpen}>
				<div
					className="grid gap-4 p-4"
					style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
				>
					<DateRangeFilter
						fromDate={filters.fromDate}
						toDate={filters.toDate}
						onFromChange={(d) => setFilter('fromDate', d)}
						onToChange={(d) => setFilter('toDate', d)}
					/>
					<TextField
						label="Invoice Number"
						size="small"
						value={filters.invoiceNumber ?? ''}
						onChange={(e) => setFilter('invoiceNumber', e.target.value || undefined)}
					/>
					<TextField
						label="PO Number"
						size="small"
						value={filters.purchaseOrder ?? ''}
						onChange={(e) => setFilter('purchaseOrder', e.target.value || undefined)}
					/>
					<TextField
						label="GRN Number"
						size="small"
						value={filters.grn ?? ''}
						onChange={(e) => setFilter('grn', e.target.value || undefined)}
					/>
					<Autocomplete
						options={suppliers ?? []}
						getOptionLabel={(option) => option.name}
						value={suppliers?.find((s) => s.id === filters.supplier) ?? null}
						onChange={(_, newValue) => setFilter('supplier', newValue?.id ?? undefined)}
						size="small"
						renderInput={(params) => <TextField {...params} label="Supplier" size="small" />}
					/>
					<Autocomplete
						options={products ?? []}
						getOptionLabel={(option) => option.name}
						value={products?.find((p) => p.id === filters.item) ?? null}
						onChange={(_, newValue) => setFilter('item', newValue?.id ?? undefined)}
						size="small"
						renderInput={(params) => <TextField {...params} label="Item" size="small" />}
					/>
				</div>
			</Collapse>

			<Divider />

			{selectedInvoice && (
				<PurchasePaymentDialog
					open={paymentDialogOpen}
					onClose={() => setPaymentDialogOpen(false)}
					onSubmit={handleSubmitPayment}
					supplierName={selectedInvoice.supplier_detail?.name ?? selectedInvoice.supplier_name ?? ''}
					supplierId={selectedInvoice.supplier}
					invoiceId={selectedInvoice.id}
					outstandingAmount={Number(selectedInvoice.grand_total) - Number(selectedInvoice.paid_amount || 0)}
				/>
			)}

			<PaymentDetailsPrintDialog
				payments={printPayments}
				open={printOpen}
				onClose={() => { setPrintOpen(false); setPrintPayments([]); }}
			/>

			<DataTable
				data={invoices?.results ?? []}
				rowCount={invoices?.count ?? 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const newPagination = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(newPagination.pageIndex);
					setPageSize(newPagination.pageSize);
				}}
				muiPaginationProps={{
					rowsPerPageOptions: [5, 10, 20, 50, 100, 200],
					showFirstButton: true,
					showLastButton: true,
				}}
				columns={columns}
				enableRowSelection={false}
				renderRowActionMenuItems={({ closeMenu, row }) => [
					<MenuItem
						key="make-payment"
						disabled={
							row.original.status !== 'verified' ||
							row.original.payment_approval_status !== 'approved' ||
							!canRecordPayment
						}
						onClick={() => {
							handleOpenPaymentDialog(row.original);
							closeMenu();
						}}
					>
						<ListItemIcon>
							<FuseSvgIcon>lucide:credit-card</FuseSvgIcon>
						</ListItemIcon>
						Make Payment
					</MenuItem>,
					<MenuItem
						key="print-details"
						disabled={!Number(row.original.paid_amount) || fetchingPrintId === row.original.id}
						onClick={async () => {
							closeMenu();
							await handlePrintDetails(row.original.id!);
						}}
					>
						<ListItemIcon>
							{fetchingPrintId === row.original.id
								? <CircularProgress size={18} />
								: <FuseSvgIcon>lucide:receipt</FuseSvgIcon>}
						</ListItemIcon>
						Print Payment Details
					</MenuItem>,
					<MenuItem
						key="print"
						onClick={() => {
							navigate(`/apps/purchases/invoices/${row.original.id}/print`);
							closeMenu();
						}}
					>
						<ListItemIcon>
							<FuseSvgIcon>lucide:printer</FuseSvgIcon>
						</ListItemIcon>
						Print Invoice
					</MenuItem>,
				]}
				muiTableBodyRowProps={({ row }) => {
					const outstanding = Number(row.original.grand_total) - Number(row.original.paid_amount || 0);
					const canPay =
						row.original.status === 'verified' &&
						row.original.payment_approval_status === 'approved' &&
						canRecordPayment &&
						outstanding > 0;
					return canPay
						? {
								sx: { cursor: 'pointer' },
								onClick: () => handleOpenPaymentDialog(row.original),
							}
						: {};
				}}
			/>
		</Paper>
	);
}
