import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent,
	DialogTitle, Divider, FormControl, ListItemIcon, InputLabel,
	MenuItem, Paper, Select, Stack, Tooltip, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useNavigate } from 'react-router';
import DataTable from 'src/components/data-table/DataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useWarehousesMinimal } from 'src/app/(control-panel)/inventory/api/hooks/useInventory';
import {
	useCustomerDCPage, useDeleteCustomerDC, useConfirmCDC, useDispatchCDC,
	useMarkDeliveredCDC, useCancelCDC, useConvertToInvoice
} from '../../api/hooks/useDelivery';
import type { CustomerDeliveryChallan } from '../../api/types';

const accent = ADMIN_ACCENTS.delivery;

const Root = styled(FusePageCarded)(({ theme }) => ({
	'& .container': { maxWidth: '100%!important' },
	/* smaller side padding for header + content */
	'& .FusePageCarded-header > div, & .FusePageCarded-content > div': {
		paddingLeft: theme.spacing(1),
		paddingRight: theme.spacing(1),
		[theme.breakpoints.up('sm')]: { paddingLeft: theme.spacing(1.5), paddingRight: theme.spacing(1.5) }
	},
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
	draft: 'default', confirmed: 'warning', dispatched: 'info', delivered: 'success', cancelled: 'error'
};

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return first[0] as string;
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

export default function CustomerDCView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterStatus, setFilterStatus] = useState('');
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [detailChallan, setDetailChallan] = useState<CustomerDeliveryChallan | null>(null);
	const [actionError, setActionError] = useState('');

	const filterParams: Record<string, string> = {};
	if (filterStatus) filterParams.status = filterStatus;
	if (filterWarehouse) filterParams.warehouse = filterWarehouse;

	const { data, isLoading, refetch, isFetching } = useCustomerDCPage(filterParams);
	const { data: warehouses } = useWarehousesMinimal();

	const deleteMutation = useDeleteCustomerDC();
	const confirmMutation = useConfirmCDC();
	const dispatchMutation = useDispatchCDC();
	const deliveredMutation = useMarkDeliveredCDC();
	const cancelMutation = useCancelCDC();
	const convertMutation = useConvertToInvoice();

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const dispatched = rows.filter(r => r.status === 'dispatched').length;
	const delivered = rows.filter(r => r.status === 'delivered').length;
	const activeFilterCount = (filterStatus ? 1 : 0) + (filterWarehouse ? 1 : 0);

	async function handleAction(fn: (id: number) => Promise<unknown>, id: number, msg: string) {
		if (!confirm(msg)) return;
		setActionError('');
		try { await fn(id); refetch(); }
		catch (e) { setActionError(await parseApiError(e)); }
	}

	const columns = useMemo<MRT_ColumnDef<CustomerDeliveryChallan>[]>(() => [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{page * pageSize + row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'dc_number', header: 'DC number', size: 170,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.dc_number ?? 'D'} color={accent.solid} icon="lucide:truck" />
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>{row.original.dc_number}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.original.dc_date}</Typography>
					</Box>
				</Box>
			) },
		{ accessorKey: 'customer_name', header: 'Customer', size: 200,
			Cell: ({ row }) => (
				<Stack spacing={0}>
					<Typography variant="body2" fontWeight={600}>{row.original.customer_name}</Typography>
					{row.original.customer_code && <Typography variant="caption" color="text.secondary">{row.original.customer_code}</Typography>}
				</Stack>
			) },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 150,
			Cell: ({ row }) => (
				<Stack spacing={0}>
					<Typography variant="body2">{row.original.warehouse_name}</Typography>
					{row.original.department_name && <Typography variant="caption" color="text.secondary">{row.original.department_name}</Typography>}
				</Stack>
			) },
		{ id: 'delivery_address', header: 'Delivery address', size: 200, enableSorting: false,
			Cell: ({ row }) => {
				const txt = row.original.delivery_address_text;
				const detail = row.original.delivery_address_detail;
				const city = detail?.city ?? (txt ? txt.split(',').at(-1)?.trim() : null);
				if (!city && !txt) return <Typography variant="caption" color="text.disabled">—</Typography>;
				return (
					<Tooltip title={txt ?? ''} placement="top">
						<Typography variant="body2" sx={{ cursor: 'default' }}>
							{detail ? `${detail.name}, ${detail.city}` : city}
						</Typography>
					</Tooltip>
				);
			} },
		{ id: 'items_summary', header: 'Items', size: 80, enableSorting: false,
			Cell: ({ row }) => (
				<Chip label={row.original.items.length} size="small"
					color={row.original.items.length > 0 ? 'default' : 'error'}
					variant="outlined"
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
			) },
		{ id: 'transport', header: 'Dispatch / Transport', size: 185, enableSorting: false,
			Cell: ({ row }) => {
				const { dispatch_type, transport_name, lr_number, driver_name } = row.original;
				return (
					<Stack spacing={0.25} alignItems="flex-start">
						<Chip
							size="small"
							label={dispatch_type === 'outside' ? 'Outside' : 'Own'}
							color={dispatch_type === 'outside' ? 'warning' : 'info'}
							variant="outlined"
							sx={{ height: 20, fontSize: 11, fontWeight: 700 }}
						/>
						{transport_name && <Typography variant="body2">{transport_name}</Typography>}
						{lr_number && <Typography variant="caption" color="text.secondary">LR: {lr_number}</Typography>}
						{driver_name && <Typography variant="caption" color="text.secondary">Driver: {driver_name}</Typography>}
					</Stack>
				);
			} },
		{ id: 'dispatched_at', header: 'Dispatched / delivered', size: 180, enableSorting: false,
			Cell: ({ row }) => {
				const { dispatched_at, delivered_at, dispatched_by_name } = row.original;
				if (!dispatched_at && !delivered_at) return <Typography variant="caption" color="text.disabled">—</Typography>;
				return (
					<Stack spacing={0}>
						{dispatched_at && <Typography variant="body2" color="info.main">{new Date(dispatched_at).toLocaleDateString()}</Typography>}
						{delivered_at && <Typography variant="body2" color="success.main">Delivered: {new Date(delivered_at).toLocaleDateString()}</Typography>}
						{dispatched_by_name && <Typography variant="caption" color="text.secondary">by {dispatched_by_name}</Typography>}
					</Stack>
				);
			} },
		{ id: 'invoice_status', header: 'Invoice status', size: 200, enableSorting: false,
			Cell: ({ row }) => {
				const { invoice_status, sales_invoice_number, sales_invoice_date } = row.original;
				if (invoice_status === 'invoice_generated') {
					return (
						<Stack spacing={0.25}>
							<Chip label="Invoice generated" size="small" color="success"
								sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
							<Typography variant="caption" fontWeight={700} fontFamily="monospace">{sales_invoice_number}</Typography>
							{sales_invoice_date && <Typography variant="caption" color="text.secondary">{new Date(sales_invoice_date).toLocaleDateString()}</Typography>}
						</Stack>
					);
				}
				if (invoice_status === 'pending_invoice') {
					return <Chip label="Pending invoice" size="small" color="warning"
						sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />;
				}
				return <Typography variant="caption" color="text.disabled">—</Typography>;
			} },
		{ accessorKey: 'status', header: 'Status', size: 130,
			Cell: ({ cell }) => (
				<Chip label={cell.getValue<string>()} size="small"
					color={STATUS_COLOR[cell.getValue<string>()] ?? 'default'}
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
			) }
	], [page, pageSize]);

	const headerExtra = (
		<>
			{actionError && <Alert severity="error" sx={{ mx: 2.5, mt: 2 }} onClose={() => setActionError('')}>{actionError}</Alert>}
			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 2 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }
				}}>
					<FormControl size="small" fullWidth>
						<InputLabel>Warehouse</InputLabel>
						<Select value={filterWarehouse} label="Warehouse"
							onChange={e => { setFilterWarehouse(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" fullWidth>
						<InputLabel>Status</InputLabel>
						<Select value={filterStatus} label="Status"
							onChange={e => { setFilterStatus(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							{['draft', 'confirmed', 'dispatched', 'delivered', 'cancelled'].map(s =>
								<MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>{s}</MenuItem>)}
						</Select>
					</FormControl>
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { setFilterStatus(''); setFilterWarehouse(''); setPage(0); }}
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
			accent={accent}
			icon="lucide:truck"
			title="Delivery Challans"
			subtitle="Draft, confirm, dispatch and invoice customer deliveries"
			actions={
				<GradientButton accent={accent}
					component={NavLinkAdapter} to="/apps/delivery/customer-dc/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New DC
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title="All delivery challans"
			totalCount={totalCount}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:truck"
			emptyTitle={activeFilterCount > 0 ? 'No DCs match your filters' : 'No delivery challans yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different status or warehouse.' : 'Create your first customer delivery challan.'}
			emptyAction={
				<GradientButton accent={accent}
					component={NavLinkAdapter} to="/apps/delivery/customer-dc/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New DC
				</GradientButton>
			}
			kpis={
				<>
					<KpiTile icon="lucide:truck" label="Total DCs" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:package" label="Dispatched" hint="On this page"
						value={dispatched.toLocaleString()} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Delivered" hint="On this page"
						value={delivered.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex: page, pageSize, totalRows: totalCount,
				onPageChange: setPage, onPageSizeChange: (s) => { setPageSize(s); setPage(0); } }}
			desktop={
				<DataTable<CustomerDeliveryChallan>
					data={rows}
					columns={columns}
					enableRowSelection={false}
					enableGlobalFilter={false}
					enableTopToolbar={false}
					enableBottomToolbar={false}
					enablePagination={false}
					enableColumnOrdering={false}
					enableGrouping={false}
					enableColumnActions={false}
					enableStickyHeader
					muiTableContainerProps={{ sx: { flex: '0 1 auto', minHeight: 0, overflow: 'auto' } }}
					muiTablePaperProps={{
						elevation: 0, square: true,
						sx: {
							boxShadow: 'none', bgcolor: 'transparent',
							display: 'flex', flexDirection: 'column',
							minWidth: 0, maxWidth: '100%', maxHeight: '100%'
						}
					}}
					muiTableProps={{ sx: { minWidth: 1400 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => setDetailChallan(row.original),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => {
						const c = row.original;
						const st = c.status ?? 'draft';
						const items = [
							<MenuItem key="view" onClick={() => { setDetailChallan(c); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon></ListItemIcon>
								View details
							</MenuItem>,
							<MenuItem key="print" onClick={() => { navigate(`/apps/delivery/customer-dc/${c.id}/print`); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon></ListItemIcon>
								Print
							</MenuItem>
						];
						if (['draft', 'confirmed'].includes(st)) {
							items.push(<MenuItem key="edit" onClick={() => { navigate(`/apps/delivery/customer-dc/${c.id}/edit`); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
								Edit
							</MenuItem>);
						}
						if (st === 'draft') {
							items.push(
								<MenuItem key="confirm" onClick={() => { handleAction(confirmMutation.mutateAsync, c.id!, 'Confirm this DC?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:check</FuseSvgIcon></ListItemIcon>
									Confirm
								</MenuItem>,
								<MenuItem key="del" onClick={() => { handleAction(deleteMutation.mutateAsync as any, c.id!, 'Delete this DC?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
									Delete
								</MenuItem>
							);
						}
						if (st === 'confirmed') {
							items.push(<MenuItem key="dispatch" onClick={() => { handleAction(dispatchMutation.mutateAsync, c.id!, 'Dispatch? This will deduct stock.'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:truck</FuseSvgIcon></ListItemIcon>
								Dispatch
							</MenuItem>);
						}
						if (st === 'dispatched') {
							items.push(<MenuItem key="delivered" onClick={() => { handleAction(deliveredMutation.mutateAsync, c.id!, 'Mark as delivered?'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:package-check</FuseSvgIcon></ListItemIcon>
								Mark delivered
							</MenuItem>);
						}
						if (['draft', 'confirmed'].includes(st)) {
							items.push(<MenuItem key="cancel" onClick={() => { handleAction(cancelMutation.mutateAsync, c.id!, 'Cancel this DC?'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-x</FuseSvgIcon></ListItemIcon>
								Cancel
							</MenuItem>);
						}
						if (['dispatched', 'delivered'].includes(st) && !c.sales_invoice) {
							items.push(<MenuItem key="invoice" onClick={() => { handleAction(convertMutation.mutateAsync, c.id!, 'Convert to sales invoice?'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:file-text</FuseSvgIcon></ListItemIcon>
								Convert to invoice
							</MenuItem>);
						}
						return items;
					}}
				/>
			}
			mobile={
				<>
					{rows.map((c) => (
						<MobileListItem key={c.id}
							leading={<TileAvatar label={c.customer_name ?? 'D'} color={accent.solid} size={40} icon="lucide:truck" />}
							onClick={() => setDetailChallan(c)}
							ariaLabel={`View ${c.dc_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{c.customer_name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5, fontFamily: 'monospace' }}>
								{c.dc_number} · {c.dc_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={c.status ?? 'draft'} size="small" color={STATUS_COLOR[c.status ?? 'draft'] ?? 'default'}
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
								<Chip label={`${c.items.length} items`} size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }} />
								{c.transport_name && (
									<Chip label={c.transport_name} size="small" variant="outlined"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								)}
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);

	return (
		<>
			<Root
				header={pageHeader}
				content={content}
				scroll={isMobile ? 'page' : 'content'}
			/>

			{detailChallan && (
				<Dialog open onClose={() => setDetailChallan(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
					<DialogTitle sx={{ fontWeight: 700 }}>
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<span>{detailChallan.dc_number}</span>
							<Chip label={detailChallan.status} size="small"
								color={STATUS_COLOR[detailChallan.status ?? 'draft']}
								sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
						</Stack>
					</DialogTitle>
					<DialogContent dividers>
						<Stack spacing={2}>
							<Stack direction="row" spacing={4} flexWrap="wrap">
								<Box><Typography variant="caption" color="text.secondary">Date</Typography><Typography fontWeight={600}>{detailChallan.dc_date}</Typography></Box>
								<Box><Typography variant="caption" color="text.secondary">Customer</Typography><Typography fontWeight={600}>{detailChallan.customer_name}</Typography></Box>
								<Box><Typography variant="caption" color="text.secondary">Warehouse</Typography><Typography>{detailChallan.warehouse_name}</Typography></Box>
								{detailChallan.department_name && <Box><Typography variant="caption" color="text.secondary">Department</Typography><Typography>{detailChallan.department_name}</Typography></Box>}
							</Stack>
							{detailChallan.delivery_address_text && <Typography variant="body2" color="text.secondary">{detailChallan.delivery_address_text}</Typography>}
							{(detailChallan.transport_name || detailChallan.lr_number) && (
								<Typography variant="body2">
									Transport: {detailChallan.transport_name} | LR: {detailChallan.lr_number} | Driver: {detailChallan.driver_name} | MBL: {detailChallan.mbl_number}
								</Typography>
							)}
							<Divider />
							<Typography variant="subtitle2" fontWeight={600}>Items</Typography>
							{detailChallan.items.map((it, i) => (
								<Paper key={i} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
									<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
										{it.box_number && <Chip label={`Box: ${it.box_number}`} size="small" variant="outlined"
											sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />}
										<Typography fontWeight={600}>{it.product_code} – {it.product_name}</Typography>
										<Typography color="text.secondary" variant="body2">DC: {it.dc_quantity} / Packed: {it.packed_quantity} {it.uom_code}</Typography>
									</Stack>
								</Paper>
							))}
							{detailChallan.sales_invoice_number && (
								<Alert severity="success">Converted to invoice: {detailChallan.sales_invoice_number}</Alert>
							)}
						</Stack>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2.5 }}>
						<Button onClick={() => setDetailChallan(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Close</Button>
					</DialogActions>
				</Dialog>
			)}
		</>
	);
}