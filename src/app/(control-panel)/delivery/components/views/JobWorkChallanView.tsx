import { useEffect, useState, useMemo } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent,
	DialogTitle, Divider, FormControl, IconButton, InputLabel, ListItemIcon, MenuItem,
	Paper, Select, Stack, TextField, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FusePageCarded from '@fuse/core/FusePageCarded';
import Link from '@fuse/core/Link';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useNavigate, useSearchParams } from 'react-router';
import DataTable from 'src/components/data-table/DataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useWarehousesMinimal, useDepartmentsMinimal } from 'src/app/(control-panel)/inventory/api/hooks/useInventory';
import { useSuppliers } from 'src/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useProducts } from 'src/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from 'src/app/(control-panel)/products/api/hooks/useUoms';
import { useJobWorkOrders } from 'src/app/(control-panel)/jobwork/api/hooks/useJobWorkOrders';
import type { Supplier } from 'src/app/(control-panel)/suppliers/api/types';
import type { Product, UnitOfMeasure } from '@/app/(control-panel)/products/api/types';
import {
	useJobWorkDCPage, useCreateJobWorkDC, useUpdateJobWorkDC,
	useDeleteJobWorkDC, useSendJWC, useCancelJWC,
	useJobWorkReceipts, useCreateJobWorkReceipt
} from '../../api/hooks/useDelivery';
import type { JobWorkChallan, JobWorkItem } from '../../api/types';

const accent = ADMIN_ACCENTS.jobWork;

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
	draft: 'default', sent: 'warning', partially_received: 'info', received: 'success', cancelled: 'error'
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

type ItemForm = JobWorkItem & { _key: number };
type FormState = {
	dc_date: string; warehouse: number | ''; department: number | '';
	supplier: number | ''; job_work_order: number | ''; transport_name: string; lr_number: string;
	driver_name: string; mbl_number: string; remarks: string; items: ItemForm[];
};
type ReceiptItemForm = {
	job_work_item: number; product_name?: string; product_code?: string; uom_code?: string;
	quantity_sent?: string; already_received?: string; pending?: string;
	quantity_received: string; remarks: string;
};

const today = new Date().toISOString().split('T')[0];
const EMPTY_FORM: FormState = {
	dc_date: today, warehouse: '', department: '', supplier: '', job_work_order: '',
	transport_name: '', lr_number: '', driver_name: '', mbl_number: '',
	remarks: '', items: []
};
let keyCounter = 0;

export default function JobWorkChallanView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterStatus, setFilterStatus] = useState('');
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [filterDateFrom, setFilterDateFrom] = useState('');
	const [filterDateTo, setFilterDateTo] = useState('');

	const [dialogOpen, setDialogOpen] = useState(false);
	const [editChallan, setEditChallan] = useState<JobWorkChallan | null>(null);
	const [detailChallan, setDetailChallan] = useState<JobWorkChallan | null>(null);
	const [form, setForm] = useState<FormState>(EMPTY_FORM);
	const [error, setError] = useState('');
	const [actionError, setActionError] = useState('');

	const [receiptChallan, setReceiptChallan] = useState<JobWorkChallan | null>(null);
	const [receiptDate, setReceiptDate] = useState(today);
	const [receiptItems, setReceiptItems] = useState<ReceiptItemForm[]>([]);
	const [receiptRemarks, setReceiptRemarks] = useState('');
	const [receiptError, setReceiptError] = useState('');

	const filterParams: Record<string, string> = {};
	if (filterStatus) filterParams.status = filterStatus;
	if (filterWarehouse) filterParams.warehouse = filterWarehouse;
	if (filterDateFrom) filterParams.date_from = filterDateFrom;
	if (filterDateTo) filterParams.date_to = filterDateTo;

	const { data, isLoading, refetch, isFetching } = useJobWorkDCPage(filterParams);
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(form.warehouse ? Number(form.warehouse) : undefined);
	const { data: suppliers } = useSuppliers();
	const { data: products } = useProducts();
	const { data: uoms } = useUoms();
	const { data: jobWorkOrders = [] } = useJobWorkOrders();
	const { data: receiptsData } = useJobWorkReceipts(receiptChallan?.id ?? 0);

	// Auto-open New Challan pre-linked when navigated from Job Work Order Detail (?jobWorkOrder=<id>)
	useEffect(() => {
		const jwoParam = searchParams.get('jobWorkOrder');
		if (jwoParam) {
			const jwoId = Number(jwoParam);
			if (jwoId) {
				setEditChallan(null);
				setForm({ ...EMPTY_FORM, job_work_order: jwoId });
				setError('');
				setDialogOpen(true);
				setSearchParams({}, { replace: true });
			}
		}
	}, [searchParams, setSearchParams]);

	const createMutation = useCreateJobWorkDC();
	const updateMutation = useUpdateJobWorkDC();
	const deleteMutation = useDeleteJobWorkDC();
	const sendMutation = useSendJWC();
	const cancelMutation = useCancelJWC();
	const createReceiptMutation = useCreateJobWorkReceipt();

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const sent = rows.filter(r => r.status === 'sent').length;
	const partial = rows.filter(r => r.status === 'partially_received').length;
	const activeFilterCount =
		(filterStatus ? 1 : 0) +
		(filterWarehouse ? 1 : 0) +
		(filterDateFrom ? 1 : 0) +
		(filterDateTo ? 1 : 0);

	function addItem() {
		setForm(f => ({ ...f, items: [...f.items, { _key: keyCounter++, product: 0, uom: 0, quantity_sent: '', quantity_received: '0', remarks: '' }] }));
	}
	function removeItem(key: number) { setForm(f => ({ ...f, items: f.items.filter(it => it._key !== key) })); }
	function updateItem(key: number, field: keyof ItemForm, value: string | number) {
		setForm(f => ({ ...f, items: f.items.map(it => it._key === key ? { ...it, [field]: value } : it) }));
	}

	function openCreate() { setEditChallan(null); setForm(EMPTY_FORM); setError(''); setDialogOpen(true); }
	function openEdit(challan: JobWorkChallan) {
		setEditChallan(challan);
		setForm({
			dc_date: challan.dc_date,
			warehouse: challan.warehouse,
			department: challan.department ?? '',
			supplier: challan.supplier,
			job_work_order: challan.job_work_order ?? '',
			transport_name: challan.transport_name,
			lr_number: challan.lr_number,
			driver_name: challan.driver_name,
			mbl_number: challan.mbl_number,
			remarks: challan.remarks,
			items: challan.items.map(it => ({ ...it, _key: keyCounter++ }))
		});
		setError('');
		setDialogOpen(true);
	}

	function openReceipt(challan: JobWorkChallan) {
		setReceiptChallan(challan);
		setReceiptDate(today);
		setReceiptRemarks('');
		setReceiptError('');
		const items: ReceiptItemForm[] = challan.items.map(it => {
			const pending = (parseFloat(it.quantity_sent) - parseFloat(it.quantity_received ?? '0')).toFixed(4);
			return {
				job_work_item: it.id!,
				product_name: it.product_name,
				product_code: it.product_code,
				uom_code: it.uom_code,
				quantity_sent: it.quantity_sent,
				already_received: it.quantity_received ?? '0',
				pending,
				quantity_received: pending,
				remarks: ''
			};
		});
		setReceiptItems(items);
	}

	async function handleSave() {
		setError('');
		if (!form.warehouse) { setError('Warehouse is required.'); return; }
		if (!form.supplier) { setError('Supplier is required.'); return; }
		if (form.items.length === 0) { setError('Add at least one item.'); return; }
		for (const it of form.items) {
			if (!it.product) { setError('Select a product for each item.'); return; }
			if (!it.uom) { setError('Select a UOM for each item.'); return; }
			if (!it.quantity_sent || parseFloat(String(it.quantity_sent)) <= 0) { setError('Quantity must be greater than zero for all items.'); return; }
		}
		const payload = {
			dc_date: form.dc_date,
			warehouse: Number(form.warehouse),
			department: form.department ? Number(form.department) : null,
			supplier: Number(form.supplier),
			job_work_order: form.job_work_order ? Number(form.job_work_order) : null,
			transport_name: form.transport_name,
			lr_number: form.lr_number,
			driver_name: form.driver_name,
			mbl_number: form.mbl_number,
			remarks: form.remarks,
			items: form.items.map(it => ({
				product: it.product, uom: it.uom, quantity_sent: String(it.quantity_sent), remarks: it.remarks
			}))
		};
		try {
			if (editChallan?.id) await updateMutation.mutateAsync({ id: editChallan.id, data: payload });
			else await createMutation.mutateAsync(payload);
			setDialogOpen(false);
			setEditChallan(null);
			refetch();
		} catch (e) { setError(await parseApiError(e)); }
	}

	async function handleAction(fn: (id: number) => Promise<unknown>, id: number, msg: string) {
		if (!confirm(msg)) return;
		setActionError('');
		try { await fn(id); refetch(); } catch (e) { setActionError(await parseApiError(e)); }
	}

	async function handleSaveReceipt() {
		setReceiptError('');
		if (!receiptChallan?.id) return;
		for (const it of receiptItems) {
			const qty = parseFloat(it.quantity_received);
			const pending = parseFloat(it.pending ?? '0');
			if (isNaN(qty) || qty < 0) { setReceiptError('Received quantity cannot be negative.'); return; }
			if (qty > pending) { setReceiptError(`Received quantity exceeds pending for ${it.product_code}.`); return; }
		}
		try {
			await createReceiptMutation.mutateAsync({
				challan: receiptChallan.id,
				receipt_date: receiptDate,
				remarks: receiptRemarks,
				items: receiptItems.map(it => ({ job_work_item: it.job_work_item, quantity_received: it.quantity_received, remarks: it.remarks }))
			});
			setReceiptChallan(null);
			refetch();
		} catch (e) { setReceiptError(await parseApiError(e)); }
	}

	const columns = useMemo<MRT_ColumnDef<JobWorkChallan>[]>(() => [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{page * pageSize + row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'dc_number', header: 'JWC number', size: 185,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.dc_number ?? 'J'} color={accent.solid} icon="lucide:wrench" />
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>{row.original.dc_number}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.original.dc_date}</Typography>
						{row.original.job_work_order && row.original.job_work_order_number && (
							<Chip
								size="small"
								variant="outlined"
								color="info"
								label={row.original.job_work_order_number}
								component={Link}
								to={`/apps/jobwork/orders/${row.original.job_work_order}`}
								clickable
								sx={{ mt: 0.4, height: 20, fontSize: 11 }}
							/>
						)}
					</Box>
				</Box>
			) },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 200,
			Cell: ({ row }) => <Typography variant="body2" fontWeight={600}>{row.original.supplier_name}</Typography> },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 150,
			Cell: ({ row }) => (
				<Stack spacing={0}>
					<Typography variant="body2">{row.original.warehouse_name}</Typography>
					{row.original.department_name && <Typography variant="caption" color="text.secondary">{row.original.department_name}</Typography>}
				</Stack>
			) },
		{ id: 'items_summary', header: 'Items', size: 100, enableSorting: false,
			Cell: ({ row }) => {
				const items = row.original.items;
				const totalSent = items.reduce((s, it) => s + parseFloat(it.quantity_sent || '0'), 0);
				const totalReceived = items.reduce((s, it) => s + parseFloat(it.quantity_received || '0'), 0);
				return (
					<Stack spacing={0}>
						<Chip label={items.length} size="small" variant="outlined"
							sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
						{totalSent > 0 && (
							<Typography variant="caption" color="text.secondary" fontFamily="monospace">
								{totalReceived.toFixed(2)}/{totalSent.toFixed(2)}
							</Typography>
						)}
					</Stack>
				);
			} },
		{ id: 'transport', header: 'Transport / LR', size: 170, enableSorting: false,
			Cell: ({ row }) => {
				const { transport_name, lr_number, driver_name } = row.original;
				if (!transport_name && !lr_number) return <Typography variant="caption" color="text.disabled">—</Typography>;
				return (
					<Stack spacing={0}>
						{transport_name && <Typography variant="body2">{transport_name}</Typography>}
						{lr_number && <Typography variant="caption" color="text.secondary">LR: {lr_number}</Typography>}
						{driver_name && <Typography variant="caption" color="text.secondary">Driver: {driver_name}</Typography>}
					</Stack>
				);
			} },
		{ id: 'sent_at', header: 'Sent at', size: 130, enableSorting: false,
			Cell: ({ row }) => {
				const { sent_at, sent_by_name } = row.original;
				if (!sent_at) return <Typography variant="caption" color="text.disabled">—</Typography>;
				return (
					<Stack spacing={0}>
						<Typography variant="body2" color="info.main">{new Date(sent_at).toLocaleDateString()}</Typography>
						{sent_by_name && <Typography variant="caption" color="text.secondary">by {sent_by_name}</Typography>}
					</Stack>
				);
			} },
		{ accessorKey: 'status', header: 'Status', size: 160,
			Cell: ({ cell }) => (
				<Chip label={cell.getValue<string>()?.replace('_', ' ')} size="small"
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
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))' }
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
							{['draft', 'sent', 'partially_received', 'received', 'cancelled'].map(s =>
								<MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>{s.replace('_', ' ')}</MenuItem>)}
						</Select>
					</FormControl>
					<TextField
						size="small"
						type="date"
						label="DC Date From"
						value={filterDateFrom}
						onChange={e => { setFilterDateFrom(e.target.value); setPage(0); }}
						InputLabelProps={{ shrink: true }}
						fullWidth
					/>
					<TextField
						size="small"
						type="date"
						label="DC Date To"
						value={filterDateTo}
						onChange={e => { setFilterDateTo(e.target.value); setPage(0); }}
						InputLabelProps={{ shrink: true }}
						fullWidth
					/>
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => {
								setFilterStatus('');
								setFilterWarehouse('');
								setFilterDateFrom('');
								setFilterDateTo('');
								setPage(0);
							}}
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
			icon="lucide:wrench"
			title="Job Work Challans"
			subtitle="Send material to suppliers and record returns"
			actions={
				<GradientButton accent={accent}
					onClick={openCreate}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New JWC
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title="All job work challans"
			totalCount={totalCount}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:wrench"
			emptyTitle={activeFilterCount > 0 ? 'No challans match your filters' : 'No job work challans yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different status or warehouse.' : 'Create your first job work challan to send material to a supplier.'}
			emptyAction={
				<GradientButton accent={accent} onClick={openCreate}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New JWC
				</GradientButton>
			}
			kpis={
				<>
					<KpiTile icon="lucide:wrench" label="Total JWCs" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:send" label="Sent" hint="On this page"
						value={sent.toLocaleString()} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:package" label="Partially received" hint="On this page"
						value={partial.toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex: page, pageSize, totalRows: totalCount,
				onPageChange: setPage, onPageSizeChange: (s) => { setPageSize(s); setPage(0); } }}
			desktop={
				<DataTable<JobWorkChallan>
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
					muiTableProps={{ sx: { minWidth: 1200 } }}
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
							<MenuItem key="print" onClick={() => { navigate(`/apps/delivery/job-work/${c.id}/print`); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon></ListItemIcon>
								Print
							</MenuItem>
						];
						if (st === 'draft') {
							items.push(
								<MenuItem key="edit" onClick={() => { openEdit(c); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
									Edit
								</MenuItem>,
								<MenuItem key="send" onClick={() => { handleAction(sendMutation.mutateAsync, c.id!, 'Send for job work? This will deduct stock.'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:send</FuseSvgIcon></ListItemIcon>
									Send
								</MenuItem>,
								<MenuItem key="del" onClick={() => { handleAction(deleteMutation.mutateAsync as any, c.id!, 'Delete this challan?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
									Delete
								</MenuItem>,
								<MenuItem key="cancel" onClick={() => { handleAction(cancelMutation.mutateAsync, c.id!, 'Cancel this challan?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-x</FuseSvgIcon></ListItemIcon>
									Cancel
								</MenuItem>
							);
						}
						if (['sent', 'partially_received'].includes(st)) {
							items.push(
								<MenuItem key="receipt" onClick={() => { openReceipt(c); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:package-check</FuseSvgIcon></ListItemIcon>
									Record receipt
								</MenuItem>,
								<MenuItem key="cancel2" onClick={() => { handleAction(cancelMutation.mutateAsync, c.id!, 'Cancel this challan?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-x</FuseSvgIcon></ListItemIcon>
									Cancel
								</MenuItem>
							);
						}
						return items;
					}}
				/>
			}
			mobile={
				<>
					{rows.map((c) => (
						<MobileListItem key={c.id}
							leading={<TileAvatar label={c.supplier_name ?? 'J'} color={accent.solid} size={40} icon="lucide:wrench" />}
							onClick={() => setDetailChallan(c)}
							ariaLabel={`View ${c.dc_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{c.supplier_name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5, fontFamily: 'monospace' }}>
								{c.dc_number} · {c.dc_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={(c.status ?? 'draft').replace('_', ' ')} size="small"
									color={STATUS_COLOR[c.status ?? 'draft'] ?? 'default'}
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
								<Chip label={`${c.items.length} items`} size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }} />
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

			<Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
				<DialogTitle sx={{ fontWeight: 700 }}>
					{editChallan ? `Edit JWC – ${editChallan.dc_number}` : 'New job work challan'}
				</DialogTitle>
				<DialogContent dividers>
					{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
					<Stack spacing={2}>
						<Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
							<TextField label="DC date *" type="date" value={form.dc_date}
								onChange={e => setForm(f => ({ ...f, dc_date: e.target.value }))}
								InputLabelProps={{ shrink: true }} sx={{ minWidth: 160 }} />
							<Autocomplete
								sx={{ minWidth: 300, flex: 1 }}
								options={jobWorkOrders.filter(o => o.status !== 'cancelled')}
								getOptionLabel={o => `${o.order_number} · ${o.product_name} (${o.customer_name})`}
								isOptionEqualToValue={(a, b) => a.id === b.id}
								value={jobWorkOrders.find(o => o.id === Number(form.job_work_order)) ?? null}
								onChange={(_, v) => setForm(f => ({ ...f, job_work_order: v?.id ?? '' }))}
								renderInput={p => <TextField {...p} label="Linked Job Work Order (optional)" />}
							/>
						</Stack>
						<Typography variant="subtitle2" fontWeight={600} color="text.secondary">FROM</Typography>
						<Stack direction="row" spacing={2} flexWrap="wrap">
							<FormControl sx={{ minWidth: 200 }} required>
								<InputLabel>Warehouse *</InputLabel>
								<Select value={form.warehouse} label="Warehouse *"
									onChange={e => setForm(f => ({ ...f, warehouse: Number(e.target.value), department: '' }))}>
									{warehouses?.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
								</Select>
							</FormControl>
							<FormControl sx={{ minWidth: 200 }}>
								<InputLabel>Department (optional)</InputLabel>
								<Select value={form.department} label="Department (optional)"
									onChange={e => setForm(f => ({ ...f, department: Number(e.target.value) || '' }))}>
									<MenuItem value="">None</MenuItem>
									{departments?.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
								</Select>
							</FormControl>
						</Stack>
						<Typography variant="subtitle2" fontWeight={600} color="text.secondary">TO (SUPPLIER)</Typography>
						<FormControl sx={{ minWidth: 280 }} required>
							<InputLabel>Supplier *</InputLabel>
							<Select value={form.supplier} label="Supplier *"
								onChange={e => setForm(f => ({ ...f, supplier: Number(e.target.value) || '' }))}>
								{suppliers?.map((s: Supplier) => (
									<MenuItem key={s.id} value={s.id}>{s.supplier_code} – {s.name}</MenuItem>
								))}
							</Select>
						</FormControl>
						<Divider />
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<Typography variant="subtitle1" fontWeight={600}>Items</Typography>
							<Button variant="outlined" size="small"
								startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
								onClick={addItem}
								sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
								Add item
							</Button>
						</Stack>
						{form.items.length === 0 && (
							<Typography variant="body2" color="text.secondary">No items yet. Click "Add item" to add materials.</Typography>
						)}
						{form.items.map(item => (
							<Paper key={item._key} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
								<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
									<Autocomplete size="small" sx={{ minWidth: 280 }} options={products ?? []}
										getOptionLabel={(p: Product) => `[${p.id}] ${p.product_code} – ${p.name}`}
										isOptionEqualToValue={(a: Product, b: Product) => a.id === b.id}
										value={(products ?? []).find((p: Product) => p.id === item.product) ?? null}
										onChange={(_, p) => updateItem(item._key, 'product', (p as Product)?.id ?? 0)}
										renderInput={(params) => <TextField {...params} label="Product *" required />} />
									<FormControl size="small" sx={{ minWidth: 120 }} required>
										<InputLabel>UOM *</InputLabel>
										<Select value={item.uom || ''} label="UOM *"
											onChange={e => updateItem(item._key, 'uom', Number(e.target.value))}>
											{uoms?.map((u: UnitOfMeasure) => <MenuItem key={u.id} value={u.id}>{u.code}</MenuItem>)}
										</Select>
									</FormControl>
									<TextField label="Qty sent *" value={item.quantity_sent} size="small" sx={{ width: 120 }}
										onChange={e => updateItem(item._key, 'quantity_sent', e.target.value)}
										inputProps={{ type: 'number', min: 0, step: '0.0001' }} />
									<TextField label="Remarks" value={item.remarks} size="small" sx={{ flex: 1, minWidth: 120 }}
										onChange={e => updateItem(item._key, 'remarks', e.target.value)} />
									<IconButton size="small" color="error" onClick={() => removeItem(item._key)}>
										<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
									</IconButton>
								</Stack>
							</Paper>
						))}
						<Divider />
						<Typography variant="subtitle2" fontWeight={600} color="text.secondary">Transport details</Typography>
						<Stack direction="row" spacing={2}>
							<TextField label="Transport name" value={form.transport_name}
								onChange={e => setForm(f => ({ ...f, transport_name: e.target.value }))} sx={{ flex: 1 }} />
							<TextField label="Driver name" value={form.driver_name}
								onChange={e => setForm(f => ({ ...f, driver_name: e.target.value }))} sx={{ flex: 1 }} />
						</Stack>
						<Stack direction="row" spacing={2}>
							<TextField label="LR No." value={form.lr_number}
								onChange={e => setForm(f => ({ ...f, lr_number: e.target.value }))} sx={{ flex: 1 }} />
							<TextField label="MBL No." value={form.mbl_number}
								onChange={e => setForm(f => ({ ...f, mbl_number: e.target.value }))} sx={{ flex: 1 }} />
						</Stack>
						<TextField label="Remarks" value={form.remarks}
							onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} multiline rows={2} />
					</Stack>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={() => setDialogOpen(false)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
					<GradientButton accent={accent} onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
						{editChallan ? 'Update' : 'Create'}
					</GradientButton>
				</DialogActions>
			</Dialog>

			{detailChallan && (
				<Dialog open onClose={() => setDetailChallan(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
					<DialogTitle sx={{ fontWeight: 700 }}>
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<span>{detailChallan.dc_number}</span>
							<Chip label={detailChallan.status?.replace('_', ' ')} size="small"
								color={STATUS_COLOR[detailChallan.status ?? 'draft']}
								sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
						</Stack>
					</DialogTitle>
					<DialogContent dividers>
						<Stack spacing={2}>
							<Stack direction="row" spacing={4} flexWrap="wrap">
								<Box><Typography variant="caption" color="text.secondary">Date</Typography><Typography fontWeight={600}>{detailChallan.dc_date}</Typography></Box>
								<Box><Typography variant="caption" color="text.secondary">Supplier</Typography><Typography fontWeight={600}>{detailChallan.supplier_name}</Typography></Box>
								<Box><Typography variant="caption" color="text.secondary">Warehouse</Typography><Typography>{detailChallan.warehouse_name}</Typography></Box>
								{detailChallan.department_name && <Box><Typography variant="caption" color="text.secondary">Department</Typography><Typography>{detailChallan.department_name}</Typography></Box>}
							</Stack>
							{(detailChallan.transport_name || detailChallan.lr_number) && (
								<Typography variant="body2">
									Transport: {detailChallan.transport_name} | LR: {detailChallan.lr_number} | Driver: {detailChallan.driver_name} | MBL: {detailChallan.mbl_number}
								</Typography>
							)}
							<Divider />
							<Typography variant="subtitle2" fontWeight={600}>Items</Typography>
							{detailChallan.items.map((it, i) => {
								const pending = (parseFloat(it.quantity_sent) - parseFloat(it.quantity_received ?? '0')).toFixed(4);
								return (
									<Paper key={i} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
										<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
											<Typography fontWeight={600} sx={{ minWidth: 180 }}>{it.product_code} – {it.product_name}</Typography>
											<Stack direction="row" spacing={1}>
												<Chip label={`Sent: ${it.quantity_sent} ${it.uom_code}`} size="small"
													sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
												<Chip label={`Received: ${it.quantity_received ?? 0}`} size="small" color="success"
													sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
												<Chip label={`Pending: ${pending}`} size="small"
													color={parseFloat(pending) > 0 ? 'warning' : 'default'}
													sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
											</Stack>
										</Stack>
									</Paper>
								);
							})}
							{receiptsData && receiptsData.results.length > 0 && (
								<>
									<Divider />
									<Typography variant="subtitle2" fontWeight={600}>Receipts ({receiptsData.results.length})</Typography>
									{receiptsData.results.map((r, i) => (
										<Paper key={i} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
											<Typography variant="body2">{r.receipt_number} — {r.receipt_date}</Typography>
										</Paper>
									))}
								</>
							)}
						</Stack>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2.5 }}>
						<Button onClick={() => setDetailChallan(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Close</Button>
					</DialogActions>
				</Dialog>
			)}

			{receiptChallan && (
				<Dialog open onClose={() => setReceiptChallan(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
					<DialogTitle sx={{ fontWeight: 700 }}>Record receipt — {receiptChallan.dc_number}</DialogTitle>
					<DialogContent dividers>
						{receiptError && <Alert severity="error" sx={{ mb: 2 }}>{receiptError}</Alert>}
						<Stack spacing={2}>
							<Stack direction="row" spacing={2}>
								<TextField label="Receipt date *" type="date" value={receiptDate}
									onChange={e => setReceiptDate(e.target.value)}
									InputLabelProps={{ shrink: true }} sx={{ minWidth: 180 }} />
								<TextField label="Remarks" value={receiptRemarks}
									onChange={e => setReceiptRemarks(e.target.value)} sx={{ flex: 1 }} />
							</Stack>
							<Divider />
							<Typography variant="subtitle2" fontWeight={600}>Items</Typography>
							{receiptItems.map((it, idx) => (
								<Paper key={it.job_work_item} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
									<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
										<Typography fontWeight={600} sx={{ minWidth: 180 }}>{it.product_code} – {it.product_name}</Typography>
										<Stack direction="row" spacing={1}>
											<Chip label={`Sent: ${it.quantity_sent} ${it.uom_code}`} size="small"
												sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
											<Chip label={`Already received: ${it.already_received}`} size="small" color="success"
												sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
											<Chip label={`Pending: ${it.pending}`} size="small" color="warning"
												sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
										</Stack>
										<TextField label="Received now *" value={it.quantity_received} size="small" sx={{ width: 130 }}
											inputProps={{ type: 'number', min: 0, step: '0.0001', max: it.pending }}
											onChange={e => setReceiptItems(items => items.map((ri, i) => i === idx ? { ...ri, quantity_received: e.target.value } : ri))} />
										<TextField label="Remarks" value={it.remarks} size="small" sx={{ flex: 1, minWidth: 120 }}
											onChange={e => setReceiptItems(items => items.map((ri, i) => i === idx ? { ...ri, remarks: e.target.value } : ri))} />
									</Stack>
								</Paper>
							))}
						</Stack>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
						<Button onClick={() => setReceiptChallan(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
						<GradientButton accent={accent} onClick={handleSaveReceipt} disabled={createReceiptMutation.isPending}>
							Save receipt
						</GradientButton>
					</DialogActions>
				</Dialog>
			)}
		</>
	);
}