'use client';

import { useMemo, useState } from 'react';
import { MRT_ColumnDef, MRT_RowSelectionState } from 'material-react-table';
import {
	Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	Divider, ListItemIcon, MenuItem, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate, useSearchParams } from 'react-router';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAppPermission } from '@/contexts/PermissionProvider';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { SalesOrder, SalesOrderPriority, SalesOrderStatus } from '../../api/types';
import {
	useSalesOrders, useDeleteSalesOrder, useSubmitForApproval, useApproveSalesOrder,
	useRejectSalesOrder, useMarkDispatched, useMarkCompleted, useCancelSalesOrder,
	useBulkCancelSalesOrders
} from '../../api/hooks/useSalesOrders';
import { useCustomersMinimal } from '@/app/(control-panel)/customers/api/hooks/useCustomers';

const accent = ADMIN_ACCENTS.salesOrders;

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'info' | 'primary' | 'error'> = {
	draft: 'default', pending_approval: 'warning', approved: 'success',
	processing: 'info', dispatched: 'primary', completed: 'success',
	cancelled: 'error', rejected: 'error'
};

const STATUS_OPTIONS: { label: string; value: SalesOrderStatus }[] = [
	{ label: 'Draft', value: 'draft' },
	{ label: 'Pending Approval', value: 'pending_approval' },
	{ label: 'Approved', value: 'approved' },
	{ label: 'Processing', value: 'processing' },
	{ label: 'Dispatched', value: 'dispatched' },
	{ label: 'Completed', value: 'completed' },
	{ label: 'Cancelled', value: 'cancelled' },
	{ label: 'Rejected', value: 'rejected' }
];

const PRIORITY_OPTIONS: { label: string; value: SalesOrderPriority }[] = [
	{ label: 'Low', value: 'low' },
	{ label: 'Normal', value: 'normal' },
	{ label: 'High', value: 'high' },
	{ label: 'Urgent', value: 'urgent' }
];

const filterFieldSx = {
	'& .MuiOutlinedInput-root': {
		borderRadius: 2, bgcolor: 'background.paper',
		'& fieldset': { borderColor: 'divider' },
		'&:hover fieldset': { borderColor: 'text.disabled' },
		'&.Mui-focused fieldset': { borderColor: accent.solid, borderWidth: 1.5 }
	}
} as const;

/* ─── Approve dialog ─── */
function ApproveDialog({ order, onClose }: { order: SalesOrder | null; onClose: () => void }) {
	const [remarks, setRemarks] = useState('');
	const { mutate: approve, isPending } = useApproveSalesOrder();

	const handleConfirm = () => {
		if (!order?.id) return;
		approve({ id: order.id, data: { approval_remarks: remarks } }, {
			onSuccess: () => { enqueueSnackbar('Order approved', { variant: 'success' }); onClose(); },
			onError: async (err) => {
				const d = await (err as HTTPError).response.json() as { detail?: string };
				enqueueSnackbar(d.detail || 'Approval failed', { variant: 'error' });
			}
		});
	};

	return (
		<Dialog open={!!order} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
			<DialogTitle sx={{ fontWeight: 700 }}>Approve sales order</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
				{order && (
					<TextField label="Order" value={`${order.order_number} — ${order.customer_name}`} slotProps={{ input: { readOnly: true } }} size="small" fullWidth />
				)}
				<TextField label="Approval remarks (optional)" value={remarks} onChange={(e) => setRemarks(e.target.value)} size="small" multiline rows={2} fullWidth />
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
				<Button onClick={onClose} disabled={isPending} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
				<Button
					variant="contained" color="success" disableElevation onClick={handleConfirm} disabled={isPending}
					startIcon={<FuseSvgIcon size={16}>lucide:check</FuseSvgIcon>}
					sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
				>
					{isPending ? 'Approving…' : 'Approve'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

/* ─── Reject dialog ─── */
function RejectDialog({ order, onClose }: { order: SalesOrder | null; onClose: () => void }) {
	const [reason, setReason] = useState('');
	const { mutate: reject, isPending } = useRejectSalesOrder();

	const handleConfirm = () => {
		if (!order?.id || !reason.trim()) return;
		reject({ id: order.id, data: { rejection_reason: reason } }, {
			onSuccess: () => { enqueueSnackbar('Order rejected', { variant: 'success' }); onClose(); },
			onError: async (err) => {
				const d = await (err as HTTPError).response.json() as { detail?: string };
				enqueueSnackbar(d.detail || 'Rejection failed', { variant: 'error' });
			}
		});
	};

	return (
		<Dialog open={!!order} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
			<DialogTitle sx={{ fontWeight: 700 }}>Reject sales order</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
				{order && (
					<TextField label="Order" value={`${order.order_number} — ${order.customer_name}`} slotProps={{ input: { readOnly: true } }} size="small" fullWidth />
				)}
				<TextField label="Rejection reason *" value={reason} onChange={(e) => setReason(e.target.value)} size="small" multiline rows={2} fullWidth required />
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
				<Button onClick={onClose} disabled={isPending} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
				<Button
					variant="contained" color="error" disableElevation onClick={handleConfirm}
					disabled={isPending || !reason.trim()}
					startIcon={<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>}
					sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
				>
					{isPending ? 'Rejecting…' : 'Reject'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

/* ─── Bulk cancel dialog ─── */
function BulkCancelDialog({ count, onConfirm, onClose, isPending }: {
	count: number; onConfirm: () => void; onClose: () => void; isPending: boolean;
}) {
	return (
		<Dialog open={count > 0} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
			<DialogTitle sx={{ fontWeight: 700 }}>Cancel {count} sales order{count !== 1 ? 's' : ''}?</DialogTitle>
			<DialogContent>
				<Typography variant="body2">
					This will cancel <strong>{count}</strong> selected order{count !== 1 ? 's' : ''} and release all associated stock reservations.
				</Typography>
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
				<Button onClick={onClose} disabled={isPending} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Back</Button>
				<Button variant="contained" color="error" disableElevation onClick={onConfirm} disabled={isPending}
					startIcon={<FuseSvgIcon size={16}>lucide:ban</FuseSvgIcon>}
					sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
				>
					{isPending ? 'Cancelling…' : 'Confirm cancel'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

/* ─── Main table ─── */
function SalesOrdersTable() {
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:customers.edit']);

	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(25);
	const [search, setSearch] = useState('');
	const [customerFilter, setCustomerFilter] = useState<number | undefined>(undefined);
	const [statusFilter, setStatusFilter] = useState<SalesOrderStatus | undefined>(
		(searchParams.get('status') as SalesOrderStatus) || undefined
	);
	const [priorityFilter, setPriorityFilter] = useState<SalesOrderPriority | undefined>(undefined);
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');

	const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
	const [approveOrder, setApproveOrder] = useState<SalesOrder | null>(null);
	const [rejectOrder, setRejectOrder] = useState<SalesOrder | null>(null);
	const [bulkCancelCount, setBulkCancelCount] = useState(0);

	const hasFilters = !!search || customerFilter !== undefined || statusFilter !== undefined ||
		priorityFilter !== undefined || !!dateFrom || !!dateTo;

	const { data: ordersData, isLoading, refetch, isFetching } = useSalesOrders({
		page: pageIndex + 1, page_size: pageSize,
		search: search || undefined,
		customer: customerFilter, status: statusFilter, priority: priorityFilter,
		date_from: dateFrom || undefined, date_to: dateTo || undefined
	});

	const { data: customers = [] } = useCustomersMinimal();
	const { mutate: deleteOrder } = useDeleteSalesOrder();
	const { mutate: submitForApproval } = useSubmitForApproval();
	const { mutate: markDispatched } = useMarkDispatched();
	const { mutate: markCompleted } = useMarkCompleted();
	const { mutate: cancelOrder } = useCancelSalesOrder();
	const { mutate: bulkCancel, isPending: bulkCancelling } = useBulkCancelSalesOrders();

	const rows = ordersData?.results ?? [];
	const totalCount = ordersData?.count ?? 0;
	const openOrders = rows.filter((r) => ['approved', 'processing', 'dispatched'].includes(r.status || '')).length;
	const pendingOrders = rows.filter((r) => r.status === 'pending_approval').length;

	const selectedIds = Object.keys(rowSelection)
		.filter((k) => rowSelection[k])
		.map((k) => rows[parseInt(k)]?.id)
		.filter((id): id is number => id !== undefined);

	const openOrder = (id: number) => navigate(`/apps/sales-orders/${id}/view`);

	const columns = useMemo<MRT_ColumnDef<SalesOrder>[]>(
		() => [
			{
				header: '#', id: 'index',
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
						{pageIndex * pageSize + row.index + 1}
					</Typography>
				),
				enableSorting: false, size: 56,
				muiTableHeadCellProps: { align: 'center' },
				muiTableBodyCellProps: { align: 'center' }
			},
			{
				accessorKey: 'order_number',
				header: 'Order',
				size: 220,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.customer_name || 'C'} color={accent.solid} icon="lucide:shopping-bag" />
						<Box sx={{ minWidth: 0 }}>
							<Typography
								noWrap
								sx={{ fontSize: 13.5, fontWeight: 600, cursor: canEdit ? 'pointer' : 'default',
									...(canEdit && { '&:hover': { color: accent.solid } }) }}
								onClick={canEdit ? () => openOrder(row.original.id!) : undefined}
							>
								{row.original.order_number}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{row.original.customer_name}
							</Typography>
						</Box>
					</Box>
				)
			},
			{
				accessorKey: 'customer_po_ref',
				header: 'Customer PO',
				size: 140,
				Cell: ({ row }) => (
					<Typography sx={{ fontSize: 13, color: row.original.customer_po_ref ? 'text.primary' : 'text.disabled' }}>
						{row.original.customer_po_ref || '—'}
					</Typography>
				)
			},
			{
				accessorKey: 'items',
				header: 'Items',
				enableSorting: false,
				size: 260,
				Cell: ({ row }) => {
					const items = row.original.items ?? [];
					if (!items.length) return <Typography color="text.disabled">—</Typography>;
					const preview = items.slice(0, 2);
					const rest = items.length - 2;
					return (
						<Tooltip
							arrow placement="left"
							title={
								<Box sx={{ whiteSpace: 'pre-line', fontSize: '0.78rem' }}>
									{items.map((it) => `${it.item_name}${it.item_variant_name ? ` (${it.item_variant_name})` : ''} — ${Number(it.quantity).toLocaleString()} ${it.uom_code ?? ''}`).join('\n')}
								</Box>
							}
						>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
								{preview.map((it, idx) => (
									<Typography key={idx} variant="caption" noWrap sx={{ maxWidth: 240 }}>
										<strong>{Number(it.quantity).toLocaleString()}</strong>
										{it.uom_code ? ` ${it.uom_code}` : ''} — {it.item_name}
										{it.item_variant_name ? <span style={{ color: '#888' }}> ({it.item_variant_name})</span> : null}
									</Typography>
								))}
								{rest > 0 && (
									<Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
										+{rest} more
									</Typography>
								)}
							</Box>
						</Tooltip>
					);
				}
			},
			{
				accessorKey: 'order_date',
				header: 'Order date',
				size: 120,
				Cell: ({ row }) => <Typography sx={{ fontSize: 13 }}>{row.original.order_date || '—'}</Typography>
			},
			{
				accessorKey: 'priority',
				header: 'Priority',
				size: 110,
				Cell: ({ row }) => {
					const colorMap: Record<string, any> = { low: 'default', normal: 'info', high: 'warning', urgent: 'error' };
					return <Chip label={row.original.priority_display || row.original.priority} color={colorMap[row.original.priority || 'normal']} size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />;
				}
			},
			{
				accessorKey: 'total_amount',
				header: 'Total',
				size: 130,
				Cell: ({ row }) => (
					<Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
						₹ {Number(row.original.total_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
					</Typography>
				)
			},
			{
				accessorKey: 'status',
				header: 'Status',
				size: 140,
				Cell: ({ row }) => (
					<Chip
						label={row.original.status_display || row.original.status}
						color={STATUS_COLORS[row.original.status || 'draft']}
						size="small"
						sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
					/>
				)
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	return (
		<>
			<AdminListLayout
				dense
				accent={accent}
				title="All sales orders"
				totalCount={totalCount}
				searchValue={search}
				onSearchChange={(v) => { setSearch(v); setPageIndex(0); }}
				searchPlaceholder="Search order #, customer, PO ref…"
				isLoading={isLoading}
				isFetching={isFetching}
				onRefresh={() => refetch()}
				isEmpty={rows.length === 0}
				emptyIcon="lucide:shopping-bag"
				emptyTitle={hasFilters ? 'No orders match your filters' : 'No sales orders yet'}
				emptyHint={
					hasFilters
						? 'Try a different search, status or date range.'
						: 'Create the first sales order from a customer PO.'
				}
				emptyAction={
					!hasFilters && (
						<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/sales-orders/new">
							New sales order
						</GradientButton>
					)
				}
				kpis={
					<>
						<KpiTile icon="lucide:shopping-bag" label="Total orders" value={totalCount.toLocaleString()} color={accent.solid} tint={accent.tint} isLoading={isLoading} />
						<KpiTile icon="lucide:clock" label="Pending approval" hint="On this page" value={pendingOrders.toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
						<KpiTile icon="lucide:circle-check" label="In progress" hint="Approved + processing + dispatched" value={openOrders.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					</>
				}
				pagination={{
					pageIndex, pageSize, totalRows: totalCount,
					onPageChange: setPageIndex,
					onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
				}}
				desktop={
					<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
						{/* Filters */}
						<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5, flexShrink: 0 }}>
							<Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
								<Autocomplete
									options={customers}
									getOptionLabel={(o) => `${o.customer_code} – ${o.name}`}
									isOptionEqualToValue={(o, v) => o.id === v.id}
									value={customers.find((c) => c.id === customerFilter) ?? null}
									onChange={(_, v) => { setCustomerFilter(v?.id); setPageIndex(0); }}
									size="small" fullWidth
									renderInput={(params) => <TextField {...params} label="Customer" placeholder="All" sx={filterFieldSx} />}
								/>
								<Autocomplete
									options={STATUS_OPTIONS}
									getOptionLabel={(o) => o.label}
									isOptionEqualToValue={(o, v) => o.value === v.value}
									value={STATUS_OPTIONS.find((o) => o.value === statusFilter) ?? null}
									onChange={(_, v) => { setStatusFilter(v?.value); setSearchParams({}, { replace: true }); setPageIndex(0); }}
									size="small" fullWidth
									renderInput={(params) => <TextField {...params} label="Status" placeholder="All" sx={filterFieldSx} />}
								/>
								<Autocomplete
									options={PRIORITY_OPTIONS}
									getOptionLabel={(o) => o.label}
									isOptionEqualToValue={(o, v) => o.value === v.value}
									value={PRIORITY_OPTIONS.find((o) => o.value === priorityFilter) ?? null}
									onChange={(_, v) => { setPriorityFilter(v?.value); setPageIndex(0); }}
									size="small" fullWidth
									renderInput={(params) => <TextField {...params} label="Priority" placeholder="All" sx={filterFieldSx} />}
								/>
								<Box sx={{ display: 'flex', gap: 1.5 }}>
									<TextField
										size="small" type="date" label="From"
										value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPageIndex(0); }}
										fullWidth sx={filterFieldSx}
										slotProps={{ inputLabel: { shrink: true } }}
									/>
									<TextField
										size="small" type="date" label="To"
										value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPageIndex(0); }}
										fullWidth sx={filterFieldSx}
										slotProps={{ inputLabel: { shrink: true } }}
									/>
								</Box>
							</Box>

							{/* Bulk selection + clear */}
							{selectedIds.length > 0 && (
								<Stack direction="row" gap={1.5} alignItems="center" sx={{ mt: 1.5, p: 1, bgcolor: accent.tint, borderRadius: 2 }}>
									<Typography variant="body2" fontWeight={700} sx={{ flex: 1, color: accent.solid }}>
										{selectedIds.length} order{selectedIds.length !== 1 ? 's' : ''} selected
									</Typography>
									<Button
										size="small" color="error" variant="contained" disableElevation
										startIcon={<FuseSvgIcon size={14}>lucide:ban</FuseSvgIcon>}
										onClick={() => setBulkCancelCount(selectedIds.length)}
										sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
									>
										Cancel selected
									</Button>
								</Stack>
							)}

							{hasFilters && (
								<Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'flex-end' }}>
									<Button
										size="small" variant="outlined" color="inherit"
										onClick={() => {
											setSearch(''); setCustomerFilter(undefined); setStatusFilter(undefined);
											setPriorityFilter(undefined); setDateFrom(''); setDateTo('');
											setSearchParams({}, { replace: true }); setPageIndex(0);
										}}
										startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
										sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}
									>
										Clear filters
									</Button>
								</Box>
							)}
						</Box>

						<Divider />

						<Box className="admin-table-wrap" sx={{ flex: '0 1 auto', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
							<AdminDataTable<SalesOrder> minTableWidth={1200} enableColumnPinning enableRowSelection
								data={rows}
								columns={columns}
								state={{
									isLoading,
									columnPinning: { left: ['index'], right: ['mrt-row-actions'] },
									rowSelection
								}}
								onRowSelectionChange={setRowSelection}
								onRowClick={canEdit ? (o) => openOrder(o.id!) : undefined}
								renderRowActionMenuItems={({ row, closeMenu }) => {
									const order = row.original;
									const status = order.status || 'draft';
									const items: React.ReactElement[] = [];

									items.push(
										<MenuItem key="view" onClick={() => { openOrder(order.id!); closeMenu(); }}>
											<ListItemIcon><FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon></ListItemIcon>
											View
										</MenuItem>,
										<MenuItem key="print" onClick={() => { navigate(`/apps/sales-orders/${order.id}/print`); closeMenu(); }}>
											<ListItemIcon><FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon></ListItemIcon>
											Print
										</MenuItem>,
										<MenuItem key="edit" disabled={status !== 'draft'} onClick={() => { navigate(`/apps/sales-orders/${order.id}`); closeMenu(); }}>
											<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
											Edit
										</MenuItem>
									);

									if (status === 'draft') {
										items.push(
											<MenuItem key="submit" onClick={() => {
												submitForApproval(order.id!, {
													onSuccess: () => enqueueSnackbar('Submitted for approval', { variant: 'success' }),
													onError: async (err) => {
														const d = await (err as HTTPError).response.json() as { detail?: string };
														enqueueSnackbar(d.detail || 'Submit failed', { variant: 'error' });
													}
												});
												closeMenu();
											}}>
												<ListItemIcon><FuseSvgIcon size={16}>lucide:send</FuseSvgIcon></ListItemIcon>
												Submit for approval
											</MenuItem>
										);
									}

									if (status === 'pending_approval') {
										items.push(
											<MenuItem key="approve" onClick={() => { setApproveOrder(order); closeMenu(); }} sx={{ color: 'success.main' }}>
												<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:check</FuseSvgIcon></ListItemIcon>
												Approve
											</MenuItem>,
											<MenuItem key="reject" onClick={() => { setRejectOrder(order); closeMenu(); }} sx={{ color: 'error.main' }}>
												<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:x</FuseSvgIcon></ListItemIcon>
												Reject
											</MenuItem>
										);
									}

									if (status === 'approved') {
										items.push(
											<MenuItem key="create-po" onClick={() => { navigate(`/apps/sales-orders/${order.id}/create-po`); closeMenu(); }}>
												<ListItemIcon><FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon></ListItemIcon>
												Create PO
											</MenuItem>
										);
									}

									if (status === 'processing') {
										items.push(
											<MenuItem key="dispatched" onClick={() => {
												markDispatched(order.id!, {
													onSuccess: () => enqueueSnackbar('Marked as dispatched', { variant: 'success' }),
													onError: async (err) => {
														const d = await (err as HTTPError).response.json() as { detail?: string };
														enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
													}
												});
												closeMenu();
											}}>
												<ListItemIcon><FuseSvgIcon size={16}>lucide:truck</FuseSvgIcon></ListItemIcon>
												Mark dispatched
											</MenuItem>
										);
									}

									if (status === 'dispatched') {
										items.push(
											<MenuItem key="completed" onClick={() => {
												markCompleted(order.id!, {
													onSuccess: () => enqueueSnackbar('Order completed', { variant: 'success' }),
													onError: async (err) => {
														const d = await (err as HTTPError).response.json() as { detail?: string };
														enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
													}
												});
												closeMenu();
											}}>
												<ListItemIcon><FuseSvgIcon size={16}>lucide:check-check</FuseSvgIcon></ListItemIcon>
												Mark completed
											</MenuItem>
										);
									}

									if (!['completed', 'cancelled', 'rejected'].includes(status)) {
										items.push(
											<MenuItem key="cancel" onClick={() => {
												cancelOrder(order.id!, {
													onSuccess: () => enqueueSnackbar('Order cancelled', { variant: 'success' }),
													onError: async (err) => {
														const d = await (err as HTTPError).response.json() as { detail?: string };
														enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
													}
												});
												closeMenu();
											}} sx={{ color: 'warning.main' }}>
												<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:ban</FuseSvgIcon></ListItemIcon>
												Cancel
											</MenuItem>
										);
									}

									if (status === 'draft') {
										items.push(
											<MenuItem key="delete" onClick={() => {
												deleteOrder(order.id!, {
													onSuccess: () => enqueueSnackbar('Order deleted', { variant: 'success' }),
													onError: () => enqueueSnackbar('Failed to delete', { variant: 'error' })
												});
												closeMenu();
											}} sx={{ color: 'error.main' }}>
												<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
												Delete
											</MenuItem>
										);
									}

									return items;
								}}
							/>
						</Box>
					</Box>
				}
				mobile={
					<>
						{rows.map((o) => (
							<MobileListItem
								key={o.id}
								leading={<TileAvatar label={o.customer_name || 'C'} color={accent.solid} size={40} icon="lucide:shopping-bag" />}
								onClick={canEdit ? () => openOrder(o.id!) : undefined}
								ariaLabel={`Open order ${o.order_number}`}
							>
								<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{o.order_number}</Typography>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
									{o.customer_name} · {o.order_date}
								</Typography>
								<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
									<Chip
										label={o.status_display || o.status}
										size="small"
										sx={{
											height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
											bgcolor: accent.tint, color: accent.solid
										}}
									/>
									<Chip
										label={`₹ ${Number(o.total_amount || 0).toLocaleString()}`}
										size="small"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary' }}
									/>
								</Stack>
							</MobileListItem>
						))}
					</>
				}
			/>

			<ApproveDialog order={approveOrder} onClose={() => setApproveOrder(null)} />
			<RejectDialog order={rejectOrder} onClose={() => setRejectOrder(null)} />
			<BulkCancelDialog
				count={bulkCancelCount}
				isPending={bulkCancelling}
				onClose={() => setBulkCancelCount(0)}
				onConfirm={() => {
					bulkCancel(selectedIds, {
						onSuccess: ({ cancelled, skipped }) => {
							enqueueSnackbar(
								`${cancelled} order${cancelled !== 1 ? 's' : ''} cancelled${skipped > 0 ? `, ${skipped} skipped` : ''}`,
								{ variant: 'success' }
							);
							setRowSelection({});
							setBulkCancelCount(0);
						},
						onError: () => enqueueSnackbar('Bulk cancel failed', { variant: 'error' })
					});
				}}
			/>
		</>
	);
}

export default SalesOrdersTable;