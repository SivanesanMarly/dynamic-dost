'use client';

import { useMemo, useState } from 'react';
import { type MRT_ColumnDef, type MRT_RowSelectionState } from 'material-react-table';
import {
	Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	Divider, ListItemIcon, MenuItem, Stack, TextField, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns/format';
import DataTable from 'src/components/data-table/DataTable';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { useTableFilters } from 'src/hooks/useTableFilters';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import {
	useProductionEntries, useDeleteProductionEntry,
	useDuplicateProductionEntry, useLinkSalesOrder
} from '../../api/hooks/useProduction';
import { ProductionEntry } from '../../api/types';
import { useSalesOrders } from '@/app/(control-panel)/sales-orders/api/hooks/useSalesOrders';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';

const accent = ADMIN_ACCENTS.production;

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

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
	draft: 'default', in_progress: 'warning', completed: 'success', cancelled: 'error'
};

const STATUS_OPTIONS = [
	{ value: 'draft', label: 'Draft' },
	{ value: 'in_progress', label: 'In Progress' },
	{ value: 'completed', label: 'Completed' },
	{ value: 'cancelled', label: 'Cancelled' }
];

const filterFieldSx = {
	'& .MuiOutlinedInput-root': {
		borderRadius: 2, bgcolor: 'background.paper',
		'& fieldset': { borderColor: 'divider' },
		'&:hover fieldset': { borderColor: 'text.disabled' },
		'&.Mui-focused fieldset': { borderColor: accent.solid, borderWidth: 1.5 }
	}
} as const;

export default function ProductionEntriesView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
	const [linkSODialog, setLinkSODialog] = useState(false);
	const [linkSOValue, setLinkSOValue] = useState<number | null>(null);

	const {
		filters: f, debounced, setFilter, resetFilters, activeCount,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({
		fromDate: null as Date | null,
		toDate: null as Date | null,
		status: '',
		product: null as number | null,
		salesOrder: null as number | null,
		search: ''
	});

	const { data, isLoading, refetch, isFetching } = useProductionEntries({
		page: pageIndex + 1,
		page_size: pageSize,
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		status: debounced.status || undefined,
		product: debounced.product ?? undefined,
		sales_order: debounced.salesOrder ?? undefined,
		search: debounced.search || undefined
	});

	const { data: soData } = useSalesOrders({ page: 1, page_size: 200 });
	const salesOrders = soData?.results ?? [];
	const { data: products = [] } = useProducts();

	const deleteEntry = useDeleteProductionEntry();
	const duplicateEntry = useDuplicateProductionEntry();
	const linkSO = useLinkSalesOrder();

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const inProgress = rows.filter(r => r.status === 'in_progress').length;
	const completed = rows.filter(r => r.status === 'completed').length;

	const selectedIds = Object.keys(rowSelection)
		.filter(k => rowSelection[k])
		.map(Number)
		.filter(Boolean);

	const onBulkLinkSO = async () => {
		try {
			const res = await linkSO.mutateAsync({ entry_ids: selectedIds, sales_order_id: linkSOValue });
			enqueueSnackbar(`Updated ${res.updated} entr${res.updated === 1 ? 'y' : 'ies'}`, { variant: 'success' });
			setLinkSODialog(false);
			setRowSelection({});
			refetch();
		} catch {
			enqueueSnackbar('Update failed', { variant: 'error' });
		}
	};

	const columns = useMemo<MRT_ColumnDef<ProductionEntry>[]>(
		() => [
			{
				header: '#', id: 'index', size: 56, enableSorting: false,
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
						{pageIndex * pageSize + row.index + 1}
					</Typography>
				),
				muiTableHeadCellProps: { align: 'center' },
				muiTableBodyCellProps: { align: 'center' }
			},
			{
				accessorKey: 'entry_number', header: 'Entry No.', size: 140,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.entry_number ?? 'E'} color={accent.solid} icon="lucide:factory" />
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>
							{row.original.entry_number ?? '—'}
						</Typography>
					</Box>
				)
			},
			{
				accessorKey: 'product_name', header: 'Product', size: 240,
				Cell: ({ row }) => (
					<Stack spacing={0} sx={{ minWidth: 0 }}>
						<Typography variant="body2" fontWeight={600} noWrap>{row.original.product_name}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap>{row.original.product_code}</Typography>
					</Stack>
				)
			},
			{
				accessorKey: 'quantity', header: 'Qty', size: 110,
				Cell: ({ row }) => (
					<Typography variant="body2" fontFamily="monospace" fontWeight={600}>
						{Number(row.original.quantity).toLocaleString()} {row.original.uom_name ?? ''}
					</Typography>
				)
			},
			{
				accessorKey: 'production_date', header: 'Date', size: 110,
				Cell: ({ row }) =>
					row.original.production_date
						? format(new Date(row.original.production_date), 'dd MMM yyyy')
						: '—'
			},
			{
				accessorKey: 'sales_order_number', header: 'Sales Order', size: 140,
				Cell: ({ row }) =>
					row.original.sales_order_number ? (
						<Chip label={row.original.sales_order_number} size="small" variant="outlined"
							sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
					) : (
						<Typography variant="caption" color="text.disabled">—</Typography>
					)
			},
			{
				accessorKey: 'status', header: 'Status', size: 130,
				Cell: ({ row }) => {
					const s = row.original.status ?? 'draft';
					return (
						<Chip label={s.replace('_', ' ')} size="small" color={STATUS_COLORS[s]}
							sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
					);
				}
			}
		],
		[pageIndex, pageSize]
	);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 2 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: {
						xs: '1fr', sm: 'repeat(2, minmax(0,1fr))',
						md: 'repeat(3, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))'
					}
				}}>
					<Autocomplete
						options={STATUS_OPTIONS}
						value={STATUS_OPTIONS.find(s => s.value === f.status) ?? null}
						onChange={(_, val) => { setFilter('status', val?.value ?? ''); setPageIndex(0); }}
						getOptionLabel={(o) => o.label}
						size="small"
						renderInput={(p) => <TextField {...p} label="Status" sx={filterFieldSx} />}
					/>
					<Autocomplete
						options={products}
						value={products.find(p => p.id === f.product) ?? null}
						onChange={(_, val) => { setFilter('product', val?.id ?? null); setPageIndex(0); }}
						getOptionLabel={(p) => `[${p.product_code}] ${p.name}`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						size="small"
						renderInput={(p) => <TextField {...p} label="Product" sx={filterFieldSx} />}
					/>
					<Autocomplete
						options={salesOrders}
						value={salesOrders.find(so => so.id === f.salesOrder) ?? null}
						onChange={(_, val) => { setFilter('salesOrder', val?.id ?? null); setPageIndex(0); }}
						getOptionLabel={(so) => `${so.order_number} — ${so.customer_name ?? ''}`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						size="small"
						renderInput={(p) => <TextField {...p} label="Sales Order" sx={filterFieldSx} />}
					/>
					<DateRangeFilter
						fromDate={f.fromDate}
						toDate={f.toDate}
						onFromChange={(d) => { setFilter('fromDate', d); setPageIndex(0); }}
						onToChange={(d) => { setFilter('toDate', d); setPageIndex(0); }}
					/>
				</Box>
				{activeCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { resetFilters(); setPageIndex(0); }}
							startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
							sx={{ ml: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}>
							Clear filters ({activeCount})
						</Button>
					</Stack>
				)}
			</Box>
			<Divider />
			{selectedIds.length > 0 && (
				<Box sx={{ px: 2.5, py: 1.25, bgcolor: accent.tint, borderBottom: 1, borderColor: 'divider' }}>
					<Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} flexWrap="wrap">
						<Stack direction="row" alignItems="center" spacing={1.5}>
							<Chip label={selectedIds.length} size="small"
								sx={{ fontWeight: 700, bgcolor: accent.solid, color: '#fff' }} />
							<Typography variant="body2" fontWeight={600}>entries selected</Typography>
						</Stack>
						<Stack direction="row" spacing={1}>
							<Button size="small" variant="outlined" color="inherit"
								onClick={() => setRowSelection({})}
								sx={{ textTransform: 'none', fontWeight: 600 }}>Clear</Button>
							<Button size="small" variant="contained" color="secondary"
								startIcon={<FuseSvgIcon size={16}>lucide:link</FuseSvgIcon>}
								onClick={() => setLinkSODialog(true)}
								sx={{ textTransform: 'none', fontWeight: 600 }}>
								Link Sales Order ({selectedIds.length})
							</Button>
						</Stack>
					</Stack>
				</Box>
			)}
		</>
	);

	const pageHeader = (
		<AdminPageHeader
			accent={accent}
			icon="lucide:factory"
			title="Production Entries"
			subtitle="Create, track and link production runs to sales orders"
			actions={
				<GradientButton
					accent={accent}
					component={NavLinkAdapter}
					to="/apps/production/entries/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
				>
					New entry
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title="All production entries"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search entry no. / product…"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:factory"
			emptyTitle={activeCount > 0 ? 'No entries match your filters' : 'No production entries yet'}
			emptyHint={activeCount > 0
				? 'Try a different status, product or date range.'
				: 'Create your first production entry to start tracking consumption.'}
			emptyAction={
				<GradientButton accent={accent}
					component={NavLinkAdapter} to="/apps/production/entries/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New entry
				</GradientButton>
			}
			kpis={
				<>
					<KpiTile icon="lucide:factory" label="Total entries" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:loader" label="In progress" hint="On this page"
						value={inProgress.toLocaleString()} color="#f59e0b"
						tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Completed" hint="On this page"
						value={completed.toLocaleString()} color="#10b981"
						tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{
				pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex,
				onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
			}}
			desktop={
				<DataTable<ProductionEntry>
					data={rows}
					columns={columns}
					enableRowSelection
					getRowId={(r) => String(r.id)}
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
					muiTableProps={{ sx: { minWidth: 1200 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => navigate(`/apps/production/entries/${row.original.id}`),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="edit" onClick={() => { navigate(`/apps/production/entries/${row.original.id}`); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
							Edit
						</MenuItem>,
						<MenuItem key="dup" onClick={async () => {
							try {
								const dup = await duplicateEntry.mutateAsync(row.original.id!);
								enqueueSnackbar('Duplicated', { variant: 'success' });
								navigate(`/apps/production/entries/${dup.id}`);
							} catch { enqueueSnackbar('Duplicate failed', { variant: 'error' }); }
							closeMenu();
						}}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:copy</FuseSvgIcon></ListItemIcon>
							Duplicate
						</MenuItem>,
						<MenuItem key="del" onClick={async () => {
							if (!confirm(`Delete ${row.original.entry_number}?`)) { closeMenu(); return; }
							try { await deleteEntry.mutateAsync(row.original.id!); enqueueSnackbar('Deleted', { variant: 'success' }); }
							catch { enqueueSnackbar('Delete failed', { variant: 'error' }); }
							closeMenu();
						}}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
							Delete
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{rows.map((r) => (
						<MobileListItem key={r.id}
							leading={<TileAvatar label={r.product_name ?? 'P'} color={accent.solid} size={40} icon="lucide:factory" />}
							onClick={() => navigate(`/apps/production/entries/${r.id}`)}
							ariaLabel={`Edit ${r.entry_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{r.product_name ?? '—'}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.entry_number} · {r.production_date ?? '—'}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={`${Number(r.quantity).toLocaleString()} ${r.uom_name ?? ''}`} size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }} />
								<Chip label={(r.status ?? 'draft').replace('_', ' ')} size="small" color={STATUS_COLORS[r.status ?? 'draft']}
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
								{r.sales_order_number && (
									<Chip label={r.sales_order_number} size="small" variant="outlined"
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

			<Dialog open={linkSODialog} onClose={() => setLinkSODialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
				<DialogTitle sx={{ fontWeight: 700 }}>
					Link sales order to {selectedIds.length} entr{selectedIds.length === 1 ? 'y' : 'ies'}
				</DialogTitle>
				<DialogContent sx={{ pt: 2, overflow: 'visible', minHeight: 220 }}>
					<Autocomplete
						disablePortal
						options={salesOrders}
						value={salesOrders.find(so => so.id === linkSOValue) ?? null}
						onChange={(_, val) => setLinkSOValue(val?.id ?? null)}
						getOptionLabel={(so) => `${so.order_number} — ${so.customer_name ?? ''}`}
						renderInput={(params) => <TextField {...params} label="Sales Order" fullWidth sx={filterFieldSx} />}
					/>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={() => setLinkSODialog(false)} color="inherit"
						sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
					<GradientButton accent={accent} onClick={onBulkLinkSO} disabled={linkSO.isPending}>Update</GradientButton>
				</DialogActions>
			</Dialog>
		</>
	);
}