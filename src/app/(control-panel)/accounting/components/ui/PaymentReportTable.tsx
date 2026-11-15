import { useEffect, useMemo, useRef, useState } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import DataTable from 'src/components/data-table/DataTable';
import FuseLoading from '@fuse/core/FuseLoading';
import { Paper, Button, TextField, Autocomplete, MenuItem, Typography } from '@mui/material';
import { useNavigate } from 'react-router';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { format } from 'date-fns/format';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';
import { PurchaseInvoice, PurchaseInvoiceFilters } from '@/app/(control-panel)/purchases/api/types';
import { usePurchaseInvoices } from '@/app/(control-panel)/purchases/api/hooks/usePurchaseInvoices';
import { useAppPermission } from '@/contexts/PermissionProvider';
import DateRangeFilter from 'src/components/DateRangeFilter';

function PaymentReportTable() {
    const { hasPermission } = useAppPermission();
    const canRecordPayment = hasPermission(['perm:accounts.record-payment']);

	const navigate = useNavigate();
	const printRef = useRef<HTMLDivElement>(null);
	// Pagination
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(10);

	// Filters
	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);
	const [statusFilter, setStatusFilter] = useState<string>('');
	const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('unpaid');
	const [purchaseOrderFilter, setPurchaseOrderFilter] = useState<string | undefined>(undefined);
	const [grnFilter, setGrnFilter] = useState<string | undefined>(undefined);
	const [supplierFilter, setSupplierFilter] = useState<number | undefined>(undefined);
	const [itemFilter, setItemFilter] = useState<number | undefined>(undefined);

	const debouncedFromDate = useDebounce(fromDate);
	const debouncedToDate = useDebounce(toDate);
	const debouncedStatusFilter = useDebounce(statusFilter);
	const debouncedPaymentStatusFilter = useDebounce(paymentStatusFilter);
	const debouncedPurchaseOrderFilter = useDebounce(purchaseOrderFilter);
	const debouncedGrnFilter = useDebounce(grnFilter);
	const debouncedSupplierFilter = useDebounce(supplierFilter);
	const debouncedItemFilter = useDebounce(itemFilter);

	const handlePrint = () => {
		if (printRef.current) {
			const printContents = printRef.current.innerHTML;
			const originalContents = document.body.innerHTML;

			document.body.innerHTML = printContents;
			window.print();
			document.body.innerHTML = originalContents;
			window.location.reload(); // reload to restore event listeners
		}
	};

	// Reset page when filters change
	useEffect(() => {
		setPageIndex(0);
	}, [
		debouncedFromDate,
		debouncedToDate,
		debouncedStatusFilter,
		debouncedPaymentStatusFilter,
		debouncedPurchaseOrderFilter,
		debouncedGrnFilter,
		debouncedSupplierFilter,
		debouncedItemFilter
	]);

	const filters: PurchaseInvoiceFilters = {
		from_date: debouncedFromDate ? format(debouncedFromDate, 'yyyy-MM-dd') : undefined,
		to_date: debouncedToDate ? format(debouncedToDate, 'yyyy-MM-dd') : undefined,
		status: debouncedStatusFilter || undefined,
		payment_status: debouncedPaymentStatusFilter || undefined,
		purchase_order: debouncedPurchaseOrderFilter,
		grn: debouncedGrnFilter,
		supplier: debouncedSupplierFilter,
		item: debouncedItemFilter,
		page: pageIndex,
		page_size: pageSize
	};

	const { data: invoices, isLoading } = usePurchaseInvoices(filters);
	const { data: products } = useProducts();
	const { data: suppliers } = useSuppliers();

	const totals = useMemo(() => {
		const rows = invoices?.results ?? [];
		return {
			grand_total: rows.reduce((sum, r) => sum + Number(r.grand_total || 0), 0),
			paid_amount: rows.reduce((sum, r) => sum + Number(r.paid_amount || 0), 0),
			pending_amount: rows.reduce((sum, r) => sum + Number(r.pending_amount || 0), 0)
		};
	}, [invoices]);
	// Columns
	const columns = useMemo<MRT_ColumnDef<PurchaseInvoice>[]>(
		() => [
			{
				accessorKey: 'invoice_number',
				header: 'Invoice No',
				Cell: ({ row }) => (
					<Button
						onClick={() => navigate(`/apps/purchases/invoices/${row.original.id}/print`)}
						color="primary"
					>
						{row.original.invoice_number}
					</Button>
				)
			},
			{ accessorKey: 'invoice_date', header: 'Invoice Date' },
			{ accessorKey: 'supplier_detail.name', header: 'Supplier' },
			{ accessorKey: 'purchase_order_detail.order_number', header: 'PO No' },
			{
				accessorKey: 'items',
				header: 'Items',
				size: 140,
				Cell: ({ row }) => (
					<div className="flex flex-wrap gap-1">
						{row.original.items.map((item, index) => (
							<Typography
								key={index}
								variant="body2"
								className="rounded bg-gray-100 px-2 py-1"
							>
								{`${item.product_detail.name} (${item.quantity} ${item.uom_detail.name})`}
							</Typography>
						))}
					</div>
				)
			},
			{
				accessorKey: 'grand_total',
				header: 'Total Amount',
				Cell: ({ row }) =>
					row.original.grand_total?.toLocaleString(undefined, { style: 'currency', currency: 'INR' }) ||
					'Rs. 0.00',
				Footer: () => (
					<Typography fontWeight={700}>
						Total: {totals.grand_total.toLocaleString(undefined, { style: 'currency', currency: 'INR' })}
					</Typography>
				)
			},
			{
				accessorKey: 'paid_amount',
				header: 'Paid Amount',
				Cell: ({ row }) =>
					row.original.paid_amount?.toLocaleString(undefined, { style: 'currency', currency: 'INR' }) ||
					'Rs. 0.00',
				Footer: () => (
					<Typography
						fontWeight={700}
						color="success.main"
					>
						{totals.paid_amount.toLocaleString(undefined, { style: 'currency', currency: 'INR' })}
					</Typography>
				)
			},
			{
				accessorKey: 'pending_amount',
				header: 'Pending',
				Cell: ({ row }) =>
					row.original.pending_amount?.toLocaleString(undefined, { style: 'currency', currency: 'INR' }) ||
					'Rs. 0.00',
				Footer: () => (
					<Typography
						fontWeight={700}
						color="error.main"
					>
						{totals.pending_amount.toLocaleString(undefined, { style: 'currency', currency: 'INR' })}
					</Typography>
				)
			}
		],
		[totals, navigate]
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
				<TextField
					select
					label="Payment Status"
					size="small"
					value={paymentStatusFilter}
					onChange={(e) => setPaymentStatusFilter(e.target.value)}
				>
					<MenuItem value="">All</MenuItem>
					<MenuItem value="unpaid">Pending</MenuItem>
					<MenuItem value="partially_paid">Partial</MenuItem>
					<MenuItem value="paid">Paid</MenuItem>
				</TextField>
				<Autocomplete
					options={products ?? []}
					getOptionLabel={(option) => option.name}
					value={products?.find((p) => p.id === itemFilter) ?? null}
					onChange={(_, newValue) => setItemFilter(newValue?.id ?? undefined)}
					renderInput={(params) => (
						<TextField
							{...params}
							label="Filter by Item"
							size="small"
						/>
					)}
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
			</div>
			<div ref={printRef}>
				<DataTable
					data={invoices?.results ?? []}
					rowCount={invoices?.count ?? 0}
					state={{ isLoading, pagination: { pageIndex, pageSize } }}
					manualPagination
					onPaginationChange={(updater) => {
						const newPagination =
							typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
						setPageIndex(newPagination.pageIndex);
						setPageSize(newPagination.pageSize);
					}}
					muiPaginationProps={{
						rowsPerPageOptions: [5, 10, 20, 50, 100, 200],
						showFirstButton: true,
						showLastButton: true
					}}
					columns={columns}
					showRowNumbers
					enableRowActions={false}
					enableStickyFooter
				/>
			</div>
		</Paper>
	);
}

export default PaymentReportTable;
