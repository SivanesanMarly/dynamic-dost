'use client';

import { useState, useMemo } from 'react';
import { type MRT_ColumnDef, type MRT_RowSelectionState } from 'material-react-table';
import {
	Alert, Autocomplete, Box, Button, Chip, Collapse, Dialog, DialogActions,
	DialogContent, DialogTitle, Divider, InputLabel, ListItemIcon, MenuItem,
	Select, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow,
	Tabs, TextField, FormControl, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/utils/api';
import { useNavigate, useSearchParams } from 'react-router';
import { useSnackbar } from 'notistack';
import { useTableFilters } from 'src/hooks/useTableFilters';
import DataTable from 'src/components/data-table/DataTable';
import DateRangeFilter from 'src/components/DateRangeFilter';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useBulkDispatchCDC } from '../../api/hooks/useDelivery';
import type { CustomerDeliveryChallan, PaginatedResponse } from '../../api/types';
import { useCategories } from 'src/app/(control-panel)/products/api/hooks/useCategories';
import { useProducts } from 'src/app/(control-panel)/products/api/hooks/useProducts';
import { useProductTypes } from 'src/app/(control-panel)/products/api/hooks/useProductTypes';
import type { Category } from 'src/app/(control-panel)/products/api/types';

const accent = ADMIN_ACCENTS.preDelivery;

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

const STATUS_COLOR_MAP: Record<string, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
	draft: 'warning', confirmed: 'info', dispatched: 'info', delivered: 'success', cancelled: 'error'
};
const INVOICE_STATUS_COLOR_MAP: Record<string, 'warning' | 'success' | 'default'> = {
	pending_invoice: 'warning', invoice_generated: 'success', not_applicable: 'default'
};
const INVOICE_STATUS_LABEL: Record<string, string> = {
	pending_invoice: 'Pending invoice', invoice_generated: 'Invoice generated', not_applicable: '—'
};

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return String(first[0]);
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

function QtyByUOM({ items }: { items: CustomerDeliveryChallan['items'] }) {
	const map = new Map<string, number>();
	for (const it of items) {
		const code = it.uom_code ?? String(it.uom);
		map.set(code, (map.get(code) ?? 0) + Number(it.dc_quantity));
	}
	return (
		<Stack direction="row" spacing={0.5} flexWrap="wrap">
			{Array.from(map.entries()).map(([code, qty]) => (
				<Chip key={code} label={`${qty.toFixed(2)} ${code}`} size="small" variant="outlined"
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
			))}
		</Stack>
	);
}

interface BulkPreviewDialogProps {
	open: boolean;
	challans: CustomerDeliveryChallan[];
	onClose: () => void;
	onConfirm: () => void;
	isLoading: boolean;
}
function BulkPreviewDialog({ open, challans, onClose, onConfirm, isLoading }: BulkPreviewDialogProps) {
	const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
	function toggleExpand(id: number) {
		setExpandedIds(prev => {
			const next = new Set(prev);
			next.has(id) ? next.delete(id) : next.add(id);
			return next;
		});
	}
	const totalItems = challans.reduce((s, c) => s + c.items.length, 0);
	const uomTotals = new Map<string, number>();
	for (const c of challans) {
		for (const it of c.items) {
			const code = it.uom_code ?? String(it.uom);
			uomTotals.set(code, (uomTotals.get(code) ?? 0) + Number(it.dc_quantity));
		}
	}
	return (
		<Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper" PaperProps={{ sx: { borderRadius: 3 } }}>
			<DialogTitle sx={{ fontWeight: 700 }}>
				<Stack direction="row" alignItems="center" justifyContent="space-between">
					<Stack direction="row" alignItems="center" spacing={1.5}>
						<FuseSvgIcon size={20}>lucide:truck</FuseSvgIcon>
						<Box>
							<Typography variant="h6" fontWeight={700} lineHeight={1.2}>
								Create delivery from {challans.length} pre-deliver{challans.length !== 1 ? 'ies' : 'y'}
							</Typography>
							<Typography variant="caption" color="text.secondary">
								Review items before dispatching. Stock will be deducted on confirm.
							</Typography>
						</Box>
					</Stack>
					<Button size="small" onClick={onClose} sx={{ minWidth: 32, p: 0.5 }}><FuseSvgIcon size={18}>lucide:x</FuseSvgIcon></Button>
				</Stack>
			</DialogTitle>
			<DialogContent dividers sx={{ p: 0 }}>
				<Box sx={{ px: 3, py: 1.5, bgcolor: 'action.hover', borderBottom: 1, borderColor: 'divider' }}>
					<Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap">
						<Stack direction="row" spacing={0.75} alignItems="center">
							<FuseSvgIcon size={16}>lucide:clipboard-list</FuseSvgIcon>
							<Typography variant="body2" fontWeight={600}>{challans.length} challans</Typography>
						</Stack>
						<Stack direction="row" spacing={0.75} alignItems="center">
							<FuseSvgIcon size={16}>lucide:layers</FuseSvgIcon>
							<Typography variant="body2" fontWeight={600}>{totalItems} items</Typography>
						</Stack>
						<Stack direction="row" spacing={0.5} flexWrap="wrap">
							{Array.from(uomTotals.entries()).map(([code, qty]) => (
								<Chip key={code} label={`${qty.toFixed(3)} ${code}`} size="small" color="primary" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
							))}
						</Stack>
					</Stack>
				</Box>
				<Stack divider={<Divider />}>
					{challans.map(c => {
						const expanded = expandedIds.has(c.id!);
						return (
							<Box key={c.id}>
								<Stack direction="row" alignItems="center" justifyContent="space-between"
									sx={{ px: 3, py: 1.5, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
									onClick={() => toggleExpand(c.id!)}>
									<Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap">
										<Typography variant="body2" fontWeight={700} fontFamily="monospace" color="primary.main">{c.dc_number}</Typography>
										<Typography variant="body2" fontWeight={600}>{c.customer_name}</Typography>
										<Typography variant="caption" color="text.secondary">{c.warehouse_name}</Typography>
										<Typography variant="caption" color="text.secondary">{c.dc_date}</Typography>
										<Chip label={`${c.items.length} item${c.items.length !== 1 ? 's' : ''}`} size="small" variant="outlined"
											sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
										<QtyByUOM items={c.items} />
									</Stack>
									<FuseSvgIcon size={16} style={{ flexShrink: 0 }}>
										{expanded ? 'lucide:chevron-up' : 'lucide:chevron-down'}
									</FuseSvgIcon>
								</Stack>
								<Collapse in={expanded}>
									<Box sx={{ px: 3, pb: 2 }}>
										<Table size="small">
											<TableHead>
												<TableRow>
													<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
													<TableCell sx={{ fontWeight: 700 }}>Box</TableCell>
													<TableCell sx={{ fontWeight: 700 }} align="right">Packed qty</TableCell>
													<TableCell sx={{ fontWeight: 700 }} align="right">DC qty</TableCell>
													<TableCell sx={{ fontWeight: 700, width: 70 }}>UOM</TableCell>
												</TableRow>
											</TableHead>
											<TableBody>
												{c.items.map((it, idx) => (
													<TableRow key={idx}>
														<TableCell>
															<Typography variant="caption" fontWeight={700} fontFamily="monospace">{it.product_code}</Typography>
															<Typography variant="caption" color="text.secondary" display="block">{it.product_name}</Typography>
														</TableCell>
														<TableCell>
															{it.box_number
																? <Chip label={it.box_number} size="small" variant="outlined"
																	sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
																: <Typography variant="caption" color="text.disabled">—</Typography>}
														</TableCell>
														<TableCell align="right"><Typography variant="caption" fontFamily="monospace">{Number(it.packed_quantity).toFixed(3)}</Typography></TableCell>
														<TableCell align="right"><Typography variant="caption" fontFamily="monospace" fontWeight={700}>{Number(it.dc_quantity).toFixed(3)}</Typography></TableCell>
														<TableCell><Typography variant="caption">{it.uom_code}</Typography></TableCell>
													</TableRow>
												))}
											</TableBody>
										</Table>
									</Box>
								</Collapse>
							</Box>
						);
					})}
				</Stack>
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
				<Button onClick={onClose} disabled={isLoading} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
				<GradientButton accent={accent} onClick={onConfirm} disabled={isLoading}
					startIcon={isLoading ? undefined : <FuseSvgIcon size={16}>lucide:truck</FuseSvgIcon>}>
					{isLoading ? 'Dispatching…' : `Confirm & save as delivery (${challans.length})`}
				</GradientButton>
			</DialogActions>
		</Dialog>
	);
}

export default function PreDeliveryListView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	const [actionError, setActionError] = useState('');
	const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
	const [previewOpen, setPreviewOpen] = useState(false);

	const bulkDispatch = useBulkDispatchCDC();

	const tab = (searchParams.get('tab') ?? 'pre-delivery') as 'pre-delivery' | 'delivery';
	const status = tab === 'delivery' ? 'dispatched' : 'draft';

	const {
		filters, debounced, setFilter, resetFilters, activeCount,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({
		customer_search: '', date_from: '', date_to: '', product_group: '', item_type: '', product: ''
	});

	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);
	const [selectedGroup, setSelectedGroup] = useState<Category | null>(null);

	const { data: allCategories = [] } = useCategories();
	const { data: allProducts = [] } = useProducts();
	const { data: productTypes = [] } = useProductTypes();

	const itemGroups = allCategories.filter(c => !c.parent);
	const productOptions = (() => {
		let list = allProducts;
		if (debounced.item_type) list = list.filter(p => p.product_type === debounced.item_type);
		if (selectedGroup) list = list.filter(p => {
			const cat = allCategories.find(c => c.id === p.category);
			return cat?.id === selectedGroup.id || cat?.parent === selectedGroup.id;
		});
		return list;
	})();

	function handleFromDateChange(date: Date | null) {
		setFromDate(date);
		setFilter('date_from', date ? date.toISOString().split('T')[0] : '');
	}
	function handleToDateChange(date: Date | null) {
		setToDate(date);
		setFilter('date_to', date ? date.toISOString().split('T')[0] : '');
	}

	const queryParams = new URLSearchParams({ status, page: String(pageIndex + 1), page_size: String(pageSize) });
	if (debounced.customer_search) queryParams.set('customer_search', debounced.customer_search);
	if (debounced.date_from) queryParams.set('date_from', debounced.date_from);
	if (debounced.date_to) queryParams.set('date_to', debounced.date_to);
	if (debounced.product_group) queryParams.set('product_group', debounced.product_group);
	if (debounced.item_type) queryParams.set('item_type', debounced.item_type);
	if (debounced.product) queryParams.set('product', debounced.product);

	const { data, isLoading, refetch, isFetching } = useQuery<PaginatedResponse<CustomerDeliveryChallan>>({
		queryKey: ['delivery', 'cdc', 'list', tab, pageIndex, pageSize, debounced],
		queryFn: () => api.get(`delivery/customer-dc/?${queryParams.toString()}`).json()
	});

	function handleTabChange(_: React.SyntheticEvent, value: string) {
		setSearchParams({ tab: value });
		setPageIndex(0);
		setRowSelection({});
	}

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;

	const selectedIds = Object.keys(rowSelection)
		.filter(k => rowSelection[k])
		.map(Number);
	const selectedChallans = rows.filter(c => selectedIds.includes(c.id!));

	async function handleAction(actionFn: () => Promise<unknown>, confirmMsg: string, successMsg: string) {
		if (!confirm(confirmMsg)) return;
		setActionError('');
		try {
			await actionFn();
			enqueueSnackbar(successMsg, { variant: 'success' });
			queryClient.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			queryClient.invalidateQueries({ queryKey: ['inventory', 'warehouse-stock'] });
			refetch();
		} catch (e) {
			const msg = await parseApiError(e);
			setActionError(msg);
			enqueueSnackbar(msg, { variant: 'error' });
		}
	}

	async function handleBulkDispatchConfirm() {
		try {
			await bulkDispatch.mutateAsync(selectedIds);
			enqueueSnackbar(`${selectedIds.length} pre-deliver${selectedIds.length !== 1 ? 'ies' : 'y'} dispatched as delivery.`, { variant: 'success' });
			setPreviewOpen(false);
			setRowSelection({});
			setSearchParams({ tab: 'delivery' });
		} catch (e) {
			const msg = await parseApiError(e);
			setActionError(msg);
			enqueueSnackbar(msg, { variant: 'error' });
		}
	}

	const columns = useMemo<MRT_ColumnDef<CustomerDeliveryChallan>[]>(() => [
		{ accessorKey: 'dc_number', header: 'DC number', size: 150,
			Cell: ({ cell }) => (
				<Typography variant="body2" fontWeight={700} fontFamily="monospace">
					{cell.getValue<string>() ?? '—'}
				</Typography>
			) },
		{ accessorKey: 'dc_date', header: 'Date', size: 110 },
		{ accessorKey: 'customer_name', header: 'Customer', size: 200,
			Cell: ({ row }) => (
				<Stack spacing={0}>
					<Typography variant="body2" fontWeight={600}>{row.original.customer_name}</Typography>
					{row.original.customer_code && <Typography variant="caption" color="text.secondary">{row.original.customer_code}</Typography>}
				</Stack>
			) },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 150 },
		{ id: 'item_count', header: 'Items', size: 70, enableSorting: false,
			Cell: ({ row }) => (
				<Chip label={row.original.items.length} size="small"
					color={row.original.items.length > 0 ? 'default' : 'error'}
					variant="outlined"
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
			) },
		{ id: 'qty_by_uom', header: 'Qty by UOM', size: 220, enableSorting: false,
			Cell: ({ row }) => <QtyByUOM items={row.original.items} /> },
		{ accessorKey: 'status', header: 'Status', size: 130,
			Cell: ({ cell }) => {
				const s = cell.getValue<string>() ?? 'draft';
				return (
					<Chip label={s.charAt(0).toUpperCase() + s.slice(1)} size="small"
						color={STATUS_COLOR_MAP[s] ?? 'default'}
						sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
				);
			} },
		{ id: 'invoice_status', header: 'Invoice status', size: 185, enableSorting: false,
			Cell: ({ row }) => {
				const { invoice_status, sales_invoice_number, sales_invoice_date } = row.original;
				if (!invoice_status || invoice_status === 'not_applicable') return <Typography variant="caption" color="text.disabled">—</Typography>;
				return (
					<Stack spacing={0.25}>
						<Chip label={INVOICE_STATUS_LABEL[invoice_status] ?? invoice_status} size="small"
							color={INVOICE_STATUS_COLOR_MAP[invoice_status] ?? 'default'}
							sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
						{invoice_status === 'invoice_generated' && sales_invoice_number && (
							<>
								<Typography variant="caption" fontWeight={700} fontFamily="monospace">{sales_invoice_number}</Typography>
								{sales_invoice_date && <Typography variant="caption" color="text.secondary">{new Date(sales_invoice_date).toLocaleDateString()}</Typography>}
							</>
						)}
					</Stack>
				);
			} }
	], [pageIndex, pageSize]);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 1.5 }}>
				<Tabs value={tab} onChange={handleTabChange}>
					<Tab value="pre-delivery" label="Pre-delivery (draft)" sx={{ textTransform: 'none', fontWeight: 600 }} />
					<Tab value="delivery" label="Delivery (dispatched)" sx={{ textTransform: 'none', fontWeight: 600 }} />
				</Tabs>
			</Box>
			<Divider />

			{actionError && <Alert severity="error" sx={{ mx: 2.5, mt: 2 }} onClose={() => setActionError('')}>{actionError}</Alert>}

			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 2 }}>
				<Stack spacing={1.5}>
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" flexWrap="wrap">
						<DateRangeFilter fromDate={fromDate} toDate={toDate}
							onFromChange={handleFromDateChange} onToChange={handleToDateChange} />
					</Stack>
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" flexWrap="wrap">
						<Autocomplete size="small" options={itemGroups} value={selectedGroup}
							onChange={(_, val) => {
								setSelectedGroup(val);
								setFilter('product_group', val ? String(val.id) : '');
								setFilter('item_type', '');
								setFilter('product', '');
								setPageIndex(0);
							}}
							getOptionLabel={o => o.name}
							isOptionEqualToValue={(o, v) => o.id === v.id}
							sx={{ minWidth: 200 }}
							renderInput={params => <TextField {...params} label="Item group" placeholder="All groups" InputLabelProps={{ shrink: true }} />}
						/>
						<TextField select size="small" label="Item type" value={filters.item_type}
							onChange={e => { setFilter('item_type', e.target.value); setFilter('product', ''); setPageIndex(0); }}
							sx={{ minWidth: 180 }} InputLabelProps={{ shrink: true }}>
							<MenuItem value="">All types</MenuItem>
							{productTypes.map(t => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
						</TextField>
						<Autocomplete size="small" options={productOptions}
							value={productOptions.find(p => String(p.id) === filters.product) ?? null}
							onChange={(_, val) => { setFilter('product', val ? String(val.id) : ''); setPageIndex(0); }}
							getOptionLabel={o => `${o.product_code} – ${o.name}`}
							isOptionEqualToValue={(o, v) => o.id === v.id}
							sx={{ minWidth: 240 }}
							renderInput={params => <TextField {...params} label="Item" placeholder="All items" InputLabelProps={{ shrink: true }} />}
						/>
					</Stack>
				</Stack>
				{activeCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { resetFilters(); setSelectedGroup(null); setFromDate(null); setToDate(null); setPageIndex(0); }}
							startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
							sx={{ ml: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}>
							Clear filters ({activeCount})
						</Button>
					</Stack>
				)}
			</Box>
			<Divider />

			<Collapse in={tab === 'pre-delivery' && selectedIds.length > 0}>
				<Box sx={{ px: 2.5, py: 1.25, bgcolor: accent.tint, borderBottom: 1, borderColor: 'divider' }}>
					<Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} flexWrap="wrap">
						<Stack direction="row" alignItems="center" spacing={1.5}>
							<Chip label={selectedIds.length} size="small"
								sx={{ fontWeight: 700, bgcolor: accent.solid, color: '#fff' }} />
							<Typography variant="body2" fontWeight={600}>
								Pre-deliver{selectedIds.length !== 1 ? 'ies' : 'y'} selected
							</Typography>
						</Stack>
						<Stack direction="row" spacing={1}>
							<Button size="small" variant="outlined" color="inherit" onClick={() => setRowSelection({})}
								sx={{ textTransform: 'none', fontWeight: 600 }}>Clear</Button>
							<Button size="small" variant="contained" color="primary"
								startIcon={<FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon>}
								onClick={() => setPreviewOpen(true)}
								sx={{ textTransform: 'none', fontWeight: 600 }}>
								Preview &amp; create delivery
							</Button>
						</Stack>
					</Stack>
				</Box>
			</Collapse>
		</>
	);

	const pageHeader = (
		<AdminPageHeader
			accent={accent}
			icon="lucide:package-open"
			title="Pre-Delivery & Delivery"
			subtitle="Prepare drafts, then dispatch them as deliveries"
			actions={
				<GradientButton accent={accent}
					component={NavLinkAdapter} to="/apps/delivery/pre-delivery/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New pre-delivery
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title={tab === 'pre-delivery' ? 'All pre-deliveries' : 'All deliveries'}
			totalCount={totalCount}
			searchValue={filters.customer_search}
			onSearchChange={(v) => { setFilter('customer_search', v); setPageIndex(0); }}
			searchPlaceholder="Search customer…"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon={tab === 'pre-delivery' ? 'lucide:package-open' : 'lucide:truck'}
			emptyTitle={activeCount > 0 ? 'No records match your filters' : (tab === 'pre-delivery' ? 'No pre-deliveries yet' : 'No deliveries yet')}
			emptyHint={activeCount > 0 ? 'Try a different filter.' : (tab === 'pre-delivery' ? 'Create your first pre-delivery to start the flow.' : 'Dispatch a pre-delivery to see it here.')}
			emptyAction={
				tab === 'pre-delivery' && (
					<GradientButton accent={accent}
						component={NavLinkAdapter} to="/apps/delivery/pre-delivery/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
						New pre-delivery
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile icon={tab === 'pre-delivery' ? 'lucide:package-open' : 'lucide:truck'}
						label={tab === 'pre-delivery' ? 'Pre-deliveries' : 'Deliveries'}
						value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:layers" label="Items on page" hint="Current page"
						value={rows.reduce((s, r) => s + r.items.length, 0).toLocaleString()}
						color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:file-text" label="Pending invoice" hint="On this page"
						value={rows.filter(r => r.invoice_status === 'pending_invoice').length.toLocaleString()}
						color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex, onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); } }}
			desktop={
				<DataTable<CustomerDeliveryChallan>
					data={rows}
					columns={columns}
					getRowId={row => String(row.id)}
					enableRowSelection={tab === 'pre-delivery'}
					onRowSelectionChange={setRowSelection}
					state={{ isLoading, rowSelection }}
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
					muiTableProps={{ sx: { minWidth: 1100 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => navigate(
							row.original.status === 'draft'
								? `/apps/delivery/pre-delivery/${row.original.id}/edit`
								: `/apps/delivery/customer-dc/${row.original.id}/edit`
						),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => {
						const c = row.original;
						const isDraft = c.status === 'draft';
						const isDispatched = c.status === 'dispatched';
						const items = [];
						if (isDraft) {
							items.push(
								<MenuItem key="edit" onClick={() => { navigate(`/apps/delivery/pre-delivery/${c.id}/edit`); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
									Edit
								</MenuItem>,
								<MenuItem key="promote" onClick={() => {
									handleAction(
										() => api.post(`delivery/customer-dc/${c.id}/dispatch/`).json(),
										'Promote this pre-delivery to delivery? This will deduct warehouse stock.',
										'Promoted to delivery.'
									);
									closeMenu();
								}}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:truck</FuseSvgIcon></ListItemIcon>
									Promote to delivery
								</MenuItem>,
								<MenuItem key="del" onClick={() => {
									handleAction(
										() => api.delete(`delivery/customer-dc/${c.id}/`).json(),
										'Delete this pre-delivery? This cannot be undone.',
										'Pre-delivery deleted.'
									);
									closeMenu();
								}}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
									Delete
								</MenuItem>
							);
						}
						if (isDispatched && !c.sales_invoice) {
							items.push(<MenuItem key="invoice" onClick={() => {
								handleAction(
									() => api.post(`delivery/customer-dc/${c.id}/convert-to-invoice/`).json(),
									'Convert this delivery to a sales invoice?',
									'Sales invoice created.'
								);
								closeMenu();
							}}>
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
							leading={<TileAvatar label={c.customer_name ?? 'P'} color={accent.solid} size={40} icon="lucide:truck" />}
							onClick={() => navigate(c.status === 'draft'
								? `/apps/delivery/pre-delivery/${c.id}/edit`
								: `/apps/delivery/customer-dc/${c.id}/edit`)}
							ariaLabel={`Open ${c.dc_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{c.customer_name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5, fontFamily: 'monospace' }}>
								{c.dc_number} · {c.dc_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={c.status} size="small" color={STATUS_COLOR_MAP[c.status ?? 'draft'] ?? 'default'}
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

			<BulkPreviewDialog
				open={previewOpen}
				challans={selectedChallans}
				onClose={() => setPreviewOpen(false)}
				onConfirm={handleBulkDispatchConfirm}
				isLoading={bulkDispatch.isPending}
			/>
		</>
	);
}