import { useMemo, useState, useEffect } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import {
	ListItemIcon,
	MenuItem,
	TextField,
	Autocomplete,
	Badge,
	Popover,
	Stack,
	Chip,
	Box,
	Button,
	Divider,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate, useSearchParams } from 'react-router';
import { usePurchaseOrders } from '../../api/hooks/usePurchaseOrders';
import { PurchaseOrder, PurchaseOrderFilters } from '../../api/types';
import { useApprovePurchaseOrder } from '../../api/hooks/useApprovePurchaseOrder';
import { useOrderPurchaseOrder } from '../../api/hooks/useOrderPurchaseOrder';
import { useReceivePurchaseOrder } from '../../api/hooks/useReceivePurchaseOrder';
import { format, formatDate } from 'date-fns';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { parseApiError } from '@/utils/drfErrors';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useAppPermission } from '@/contexts/PermissionProvider';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { useTableFilters } from 'src/hooks/useTableFilters';
import StatusChip from 'src/components/StatusChip';
import FilterPresets from 'src/components/FilterPresets';
import { useFilterPresets } from 'src/hooks/useFilterPresets';
import POPrintPreviewDialog from '../dialogs/POPrintPreviewDialog';
import {
	PurchasesShell,
	PurchasesDataTable,
	PurchasesActionButton,
	PurchasesSearchField,
	purchasesAccent
} from './PurchasesShell';

const PO_STATUS_OPTIONS = [
	{ value: '', label: 'All', icon: 'lucide:layout-grid' },
	{ value: 'draft', label: 'Draft', icon: 'lucide:file-pen' },
	{ value: 'approved', label: 'Approved', icon: 'lucide:circle-check' },
	{ value: 'ordered', label: 'Ordered', icon: 'lucide:shopping-cart' },
	{ value: 'received', label: 'Received', icon: 'lucide:package-check' },
	{ value: 'cancelled', label: 'Cancelled', icon: 'lucide:ban' }
];

function PurchaseOrdersTable() {
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:purchases.edit']);
	const canView = hasPermission(['perm:purchases.view']);
	const canApprove = hasPermission(['perm:purchases.approve']);
	const canCreateGrn = hasPermission(['perm:goods-receipts.create']);
	const canCreate = hasPermission(['perm:purchases.create']);

	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [approveAnchor, setApproveAnchor] = useState<{ el: HTMLElement; po: PurchaseOrder } | null>(null);
	const [previewPoId, setPreviewPoId] = useState<number | null>(null);

	const {
		filters: f,
		debounced,
		setFilter,
		resetFilters,
		pageIndex,
		pageSize,
		setPageIndex,
		setPageSize,
		activeCount
	} = useTableFilters({
		status: searchParams.get('status') || '',
		searchQuery: '',
		fromDate: null as Date | null,
		toDate: null as Date | null,
		item: undefined as number | undefined,
		supplier: undefined as number | undefined,
		hasPendingQty: searchParams.get('has_pending_qty') === 'true'
	});

	const statusFromUrl = searchParams.get('status') ?? '';
	const hasPendingQtyFromUrl = searchParams.get('has_pending_qty') === 'true';
	useEffect(() => setFilter('status', statusFromUrl), [statusFromUrl]);
	useEffect(() => setFilter('hasPendingQty', hasPendingQtyFromUrl), [hasPendingQtyFromUrl]);

	const { presets, savePreset, deletePreset } = useFilterPresets<typeof f>('po-filter-presets');

	const apiFilters: PurchaseOrderFilters = {
		fromDate: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		toDate: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		status: debounced.status || undefined,
		poNumber: debounced.searchQuery || undefined,
		item: debounced.item,
		supplier: debounced.supplier,
		hasPendingQty: debounced.hasPendingQty || undefined
	};

	const { data: purchaseOrders, isLoading } = usePurchaseOrders(pageIndex, pageSize, apiFilters);
	const { data: products, isLoading: productsLoading } = useProducts();
	const { data: suppliers, isLoading: suppliersLoading } = useSuppliers();

	const { mutate: approve } = useApprovePurchaseOrder();
	const { mutate: order } = useOrderPurchaseOrder();
	const { mutate: receive } = useReceivePurchaseOrder();

	const columns = useMemo<MRT_ColumnDef<PurchaseOrder>[]>(() => [
		{
			accessorKey: 'order_number', header: 'PO Number', size: 160,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
					<Typography variant="caption" fontFamily="monospace" fontWeight={700}>{row.original.order_number}</Typography>
					{row.original.source === 'sales_order' && (
						<Chip label="From SO" size="small" color="info" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
					)}
				</Box>
			)
		},
		{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 180 },
		{ accessorKey: 'order_date', header: 'Order Date', size: 120, Cell: ({ row }) => formatDate(row.original.order_date, 'dd-MM-yyyy') },
		{
			id: 'items', header: 'Items', size: 200,
			Cell: ({ row }) => {
				const items = row.original.items;
				const first = items[0];
				if (!first) return <Typography variant="body2" color="text.secondary">—</Typography>;
				return (
					<div>
						<Typography variant="body2" noWrap>
							{first.product_detail?.name}
							{items.length > 1 && <Typography component="span" variant="caption" color="primary" sx={{ ml: 1 }}>+{items.length - 1} more</Typography>}
						</Typography>
						<Typography variant="caption" color="text.secondary">{first.quantity} {first.uom_detail?.name}</Typography>
					</div>
				);
			}
		},
		{
			header: 'Balance', id: 'balance_qty', size: 100,
			accessorFn: (row) => (row.total_ordered ?? 0) - (row.total_received ?? 0),
			Cell: ({ cell }) => cell.getValue<number>() ?? 0
		},
		{
			accessorKey: 'status', header: 'Status', size: 130,
			Cell: ({ row }) => canApprove && row.original.status === 'draft' ? (
				<StatusChip status={row.original.status} onClick={(e) => setApproveAnchor({ el: e.currentTarget, po: row.original })} clickable />
			) : <StatusChip status={row.original.status} />
		},
		{
			accessorKey: 'total_amount', header: 'Total Amount', size: 130,
			Cell: ({ row }) => row.original?.total_amount?.toLocaleString(undefined, { style: 'currency', currency: 'INR' }) || '₹0.00'
		},
		{
			accessorKey: 'remarks', header: 'Remarks', size: 200,
			Cell: ({ row }) => row.original.remarks ? (
				<Typography variant="body2" noWrap title={row.original.remarks} sx={{ maxWidth: 200 }}>{row.original.remarks}</Typography>
			) : <Typography variant="body2" color="text.disabled">—</Typography>
		}
	], [canApprove]);

	const activeFilterCount = [debounced.fromDate, debounced.toDate, debounced.item, debounced.supplier, debounced.searchQuery].filter(Boolean).length;

	return (
		<PurchasesShell
			icon="lucide:shopping-cart"
			title="Purchase Orders"
			subtitle="Track orders, approvals, GRN and supplier deliveries"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Total POs', value: purchaseOrders?.count ?? 0, icon: 'lucide:file-text' },
				{ label: 'Draft', value: purchaseOrders?.results?.filter(po => po.status === 'draft').length ?? 0, icon: 'lucide:file-pen', color: '#f59e0b', tint: 'rgba(245, 158, 11, 0.12)' },
				{ label: 'Ordered', value: purchaseOrders?.results?.filter(po => po.status === 'ordered').length ?? 0, icon: 'lucide:shopping-cart', color: '#0ea5e9', tint: 'rgba(14, 165, 233, 0.12)' },
				{ label: 'Received', value: purchaseOrders?.results?.filter(po => po.status === 'received').length ?? 0, icon: 'lucide:package-check', color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)' }
			]}
			actions={
				canCreate && (
					<PurchasesActionButton
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
						onClick={() => navigate('/apps/purchases/orders/new')}
					>
						Create New
					</PurchasesActionButton>
				)
			}
			filters={
				<>
					{purchaseOrders && (
						<Chip
							label={`${purchaseOrders.count.toLocaleString()} total`}
							size="small"
							sx={{ height: 28, fontWeight: 600, bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5 }}
						/>
					)}
					<PurchasesSearchField value={f.searchQuery} onChange={(v) => setFilter('searchQuery', v)} placeholder="Search PO number…" />
					<Badge badgeContent={activeFilterCount} color="primary" invisible={activeFilterCount === 0 || filtersOpen}>
						<Button
							size="small"
							variant={filtersOpen ? 'contained' : 'outlined'}
							startIcon={<FuseSvgIcon size={16}>lucide:sliders-horizontal</FuseSvgIcon>}
							onClick={() => setFiltersOpen(v => !v)}
						>
							{filtersOpen ? 'Hide Filters' : `Filters${activeFilterCount ? ` (${activeFilterCount})` : ''}`}
						</Button>
					</Badge>
					{activeCount > 0 && <Button size="small" color="inherit" onClick={resetFilters}>Clear all</Button>}
					<Box sx={{ ml: 'auto' }}>
						<FilterPresets
							presets={presets}
							onLoad={(saved) => Object.entries(saved).forEach(([k, v]) => setFilter(k as keyof typeof f, v as any))}
							onSave={(name) => savePreset(name, f)}
							onDelete={deletePreset}
						/>
					</Box>
				</>
			}
		>
			{filtersOpen && (
				<Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(220px, 1fr))' } }}>
						<DateRangeFilter fromDate={f.fromDate} toDate={f.toDate} onFromChange={(d) => setFilter('fromDate', d)} onToChange={(d) => setFilter('toDate', d)} />
						<Autocomplete
							options={products ?? []}
							getOptionLabel={(o) => o.name}
							value={products?.find(p => p.id === f.item) ?? null}
							onChange={(_, v) => setFilter('item', v?.id ?? null)}
							loading={productsLoading}
							size="small"
							renderInput={(params) => <TextField {...params} label="Item" size="small" />}
						/>
						<Autocomplete
							options={suppliers ?? []}
							getOptionLabel={(o) => o.name}
							value={suppliers?.find(s => s.id === f.supplier) ?? null}
							onChange={(_, v) => setFilter('supplier', v?.id ?? null)}
							loading={suppliersLoading}
							size="small"
							renderInput={(params) => <TextField {...params} label="Supplier" size="small" />}
						/>
						<TextField
							select size="small" label="Status" value={f.status}
							onChange={(e) => setFilter('status', e.target.value)}
						>
							{PO_STATUS_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
						</TextField>
					</Box>
				</Box>
			)}
			<Divider />
			<PurchasesDataTable
				data={purchaseOrders?.results ?? []}
				rowCount={purchaseOrders?.count ?? 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				muiPaginationProps={{ rowsPerPageOptions: [5, 10, 20, 50, 100, 200], showFirstButton: true, showLastButton: true }}
				columns={columns}
				renderRowActionMenuItems={({ closeMenu, row, table }) => [
					<MenuItem key="edit" onClick={() => { navigate(`/apps/purchases/orders/${row.original.id}`); closeMenu(); }} disabled={row.original.status !== 'draft' && !canEdit}>
						<ListItemIcon><FuseSvgIcon>lucide:pencil</FuseSvgIcon></ListItemIcon>Edit
					</MenuItem>,
					<MenuItem key="preview" disabled={!canView} onClick={() => { setPreviewPoId(row.original.id); closeMenu(); }}>
						<ListItemIcon><FuseSvgIcon>lucide:eye</FuseSvgIcon></ListItemIcon>Preview
					</MenuItem>,
					<MenuItem key="print" disabled={!canView} onClick={() => { navigate(`/apps/purchases/orders/${row.original.id}/print`); closeMenu(); }}>
						<ListItemIcon><FuseSvgIcon>lucide:printer</FuseSvgIcon></ListItemIcon>Full View / Print
					</MenuItem>,
					<MenuItem key="approve" disabled={row.original.status !== 'draft' || !canApprove} onClick={() => {
						approve({ purchaseOrderId: row.original.id }, {
							onSuccess: () => enqueueSnackbar('PO approved', { variant: 'success' }),
							onError: async (error: HTTPError) => {
								const { messages } = await parseApiError(error, 'Approval failed');
								messages.forEach(m => enqueueSnackbar(m, { variant: 'error' }));
							}
						});
						closeMenu();
					}}>
						<ListItemIcon><FuseSvgIcon>lucide:circle-check</FuseSvgIcon></ListItemIcon>Approve
					</MenuItem>,
					<MenuItem key="order" disabled={row.original.status !== 'approved' || !canEdit} onClick={() => {
						order(row.original.id, {
							onSuccess: () => enqueueSnackbar('PO marked as Ordered', { variant: 'success' }),
							onError: async (error: HTTPError) => {
								const { messages } = await parseApiError(error, 'Failed');
								messages.forEach(m => enqueueSnackbar(m, { variant: 'error' }));
							}
						});
						closeMenu();
					}}>
						<ListItemIcon><FuseSvgIcon>lucide:shopping-cart</FuseSvgIcon></ListItemIcon>Mark Ordered
					</MenuItem>,
					<MenuItem key="received" disabled={row.original.status !== 'ordered'} onClick={() => {
						receive(row.original.id, {
							onSuccess: () => enqueueSnackbar('PO received', { variant: 'success' }),
							onError: async (error: HTTPError) => {
								const { messages } = await parseApiError(error, 'Failed');
								messages.forEach(m => enqueueSnackbar(m, { variant: 'error' }));
							}
						});
						closeMenu();
					}}>
						<ListItemIcon><FuseSvgIcon>lucide:package-check</FuseSvgIcon></ListItemIcon>Mark Received
					</MenuItem>,
					<MenuItem key="grn" disabled={(row.original.status !== 'approved' && row.original.status !== 'ordered') || !canCreateGrn} onClick={() => {
						navigate(`/apps/purchases/goods-receipt/${row.original.id}/create`);
						closeMenu();
						table.resetRowSelection();
					}}>
						<ListItemIcon><FuseSvgIcon>lucide:package</FuseSvgIcon></ListItemIcon>Create GRN
					</MenuItem>
				]}
			/>

			<POPrintPreviewDialog poId={previewPoId} onClose={() => setPreviewPoId(null)} />

			<Popover
				open={Boolean(approveAnchor)}
				anchorEl={approveAnchor?.el}
				onClose={() => setApproveAnchor(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
				PaperProps={{ elevation: 4, sx: { borderRadius: 2 } }}
			>
				<Stack sx={{ p: 2, gap: 1.5, minWidth: 220 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
						<FuseSvgIcon size={16} color="primary">lucide:circle-check</FuseSvgIcon>
						<Typography variant="body2" fontWeight={600}>Approve PO <em>{approveAnchor?.po.order_number}</em>?</Typography>
					</Box>
					<Typography variant="caption" color="text.secondary">
						{approveAnchor?.po.supplier_detail?.name} — {approveAnchor?.po.total_amount?.toLocaleString(undefined, { style: 'currency', currency: 'INR' })}
					</Typography>
					<Stack direction="row" gap={1} justifyContent="flex-end">
						<Button size="small" color="inherit" onClick={() => setApproveAnchor(null)}>Cancel</Button>
						<Button size="small" variant="contained" color="success" onClick={() => {
							const po = approveAnchor!.po;
							setApproveAnchor(null);
							approve({ purchaseOrderId: po.id }, {
								onSuccess: () => enqueueSnackbar(`PO ${po.order_number} approved`, { variant: 'success' }),
								onError: async (error: HTTPError) => {
									const { messages } = await parseApiError(error, 'Approval failed');
									messages.forEach(m => enqueueSnackbar(m, { variant: 'error' }));
								}
							});
						}}>Approve</Button>
					</Stack>
				</Stack>
			</Popover>
		</PurchasesShell>
	);
}

export default PurchaseOrdersTable;