import { useMemo } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	Autocomplete, Box, Button, Chip, Divider, ListItemIcon, MenuItem,
	Stack, TextField, Tooltip, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useAppPermission } from '@/contexts/PermissionProvider';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useCustomers } from '@/app/(control-panel)/customers/api/hooks/useCustomers';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { CustomerRateMaster } from '../../api/types';
import { useCustomerRatesPage, useToggleCustomerRateActive } from '../../api/hooks/useCustomerRates';

const accent = ADMIN_ACCENTS.customerRates;

const STATUS_OPTIONS = [
	{ label: 'All statuses', value: '' },
	{ label: 'Active', value: 'true' },
	{ label: 'Inactive', value: 'false' }
] as const;

type FilterState = {
	search: string;
	customer: number | null;
	product: number | null;
	is_active: '' | 'true' | 'false';
	effective_from: string;
	effective_to: string;
};

const INITIAL_FILTERS: FilterState = {
	search: '', customer: null, product: null,
	is_active: '', effective_from: '', effective_to: ''
};

const filterFieldSx = {
	'& .MuiOutlinedInput-root': {
		borderRadius: 2, bgcolor: 'background.paper',
		'& fieldset': { borderColor: 'divider' },
		'&:hover fieldset': { borderColor: 'text.disabled' },
		'&.Mui-focused fieldset': { borderColor: accent.solid, borderWidth: 1.5 }
	}
} as const;

function CustomerRatesTable() {
	const navigate = useNavigate();
	const { mutate: toggleActive } = useToggleCustomerRateActive();
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:customers.edit']);

	const {
		filters: f, debounced, setFilter, resetFilters, activeCount,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters<FilterState>(INITIAL_FILTERS);

	const { data: customers = [] } = useCustomers();
	const { data: products = [] } = useProducts();

	const { data, isLoading, refetch, isFetching } = useCustomerRatesPage(
		pageIndex, pageSize,
		debounced.search || undefined,
		debounced.customer ?? undefined,
		debounced.product ?? undefined,
		debounced.is_active || undefined,
		debounced.effective_from || undefined,
		debounced.effective_to || undefined
	);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const activeRates = rows.filter((r) => r.is_currently_active).length;
	const openRate = (id: number) => navigate(`/apps/customer-rates/list/${id}`);

	const columns = useMemo<MRT_ColumnDef<CustomerRateMaster>[]>(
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
				accessorKey: 'customer_name',
				header: 'Customer',
				size: 240,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.customer_name || 'C'} color={accent.solid} icon="lucide:user-check" />
						<Box sx={{ minWidth: 0 }}>
							<Typography
								{...(canEdit ? { component: Link, to: `/apps/customer-rates/list/${row.original.id}` } : {})}
								noWrap
								sx={{
									fontSize: 13.5, fontWeight: 600, color: 'text.primary', textDecoration: 'none', display: 'block',
									...(canEdit && { '&:hover': { color: accent.solid, textDecoration: 'underline' } })
								}}
							>
								{row.original.customer_name}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{row.original.customer_code || '—'}
							</Typography>
						</Box>
					</Box>
				)
			},
			{
				accessorKey: 'product_name',
				header: 'Item',
				size: 220,
				Cell: ({ row }) => (
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600 }}>
							{row.original.product_name || '—'}
						</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
							{row.original.product_code || '—'}
						</Typography>
					</Box>
				)
			},
			{
				accessorKey: 'rate',
				header: 'Rate',
				size: 100,
				Cell: ({ row }) => (
					<Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
						{Number(row.original.rate).toFixed(2)}
					</Typography>
				)
			},
			{
				accessorKey: 'uom_symbol',
				header: 'UOM',
				size: 80,
				Cell: ({ row }) => (
					<Typography variant="body2" color="text.secondary">
						{row.original.uom_symbol || '—'}
					</Typography>
				)
			},
			{
				accessorKey: 'minimum_order_quantity',
				header: 'Min qty',
				size: 100,
				Cell: ({ row }) => (
					<Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
						{Number(row.original.minimum_order_quantity).toFixed(3)}
					</Typography>
				)
			},
			{
				accessorKey: 'effective_date',
				header: 'Effective',
				size: 120,
				Cell: ({ row }) => <Typography sx={{ fontSize: 13 }}>{row.original.effective_date || '—'}</Typography>
			},
			{
				accessorKey: 'expiry_date',
				header: 'Expires',
				size: 120,
				Cell: ({ row }) => (
					<Typography sx={{ fontSize: 13, color: row.original.expiry_date ? 'text.primary' : 'text.disabled' }}>
						{row.original.expiry_date || '—'}
					</Typography>
				)
			},
			{
				accessorKey: 'is_currently_active',
				header: 'Status',
				size: 130,
				Cell: ({ row }) => {
					if (!row.original.is_active) {
						return <Chip label="Disabled" color="warning" size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />;
					}
					return row.original.is_currently_active
						? <Chip label="Active" color="success" size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
						: <Chip label="Scheduled" size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary' }} />;
				}
			},
			{
				accessorKey: 'notes',
				header: 'Remarks',
				size: 200,
				Cell: ({ row }) => (
					<Typography variant="body2" sx={{ maxWidth: 200, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12.5 }}>
						{row.original.notes || '—'}
					</Typography>
				)
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	return (
		<AdminListLayout
			dense
			accent={accent}
			title="All rates"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search customer or item…"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:badge-indian-rupee"
			emptyTitle={activeCount > 0 ? 'No rates match your filters' : 'No customer rates yet'}
			emptyHint={
				activeCount > 0
					? 'Try a different customer, item or date range.'
					: 'Add your first rate to start customer-specific item pricing.'
			}
			emptyAction={
				activeCount === 0 && (
					<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/customer-rates/list/new">
						Create rate
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile icon="lucide:badge-indian-rupee" label="Total rates" value={totalCount.toLocaleString()} color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Active now" hint="On this page" value={activeRates.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:user-check" label="Customers covered" hint="On this page" value={new Set(rows.map((r) => r.customer)).size.toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			pagination={{
				pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex,
				onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
			}}
			desktop={
				<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
					{/* Filter bar */}
					<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5, flexShrink: 0 }}>
						<Box
							sx={{
								display: 'grid',
								gap: 1.5,
								gridTemplateColumns: {
									xs: '1fr',
									sm: 'repeat(2, minmax(0, 1fr))',
									md: 'repeat(3, minmax(0, 1fr))',
									lg: 'repeat(4, minmax(0, 1fr))'
								}
							}}
						>
							<Autocomplete
								options={customers}
								value={customers.find((c) => c.id === f.customer) ?? null}
								onChange={(_, val) => { setFilter('customer', val?.id ?? null); setPageIndex(0); }}
								getOptionLabel={(o) => `${o.customer_code} – ${o.name}`}
								isOptionEqualToValue={(o, v) => o.id === v.id}
								size="small" fullWidth
								renderInput={(params) => <TextField {...params} label="Customer" placeholder="All" sx={filterFieldSx} />}
							/>
							<Autocomplete
								options={products}
								value={products.find((p) => p.id === f.product) ?? null}
								onChange={(_, val) => { setFilter('product', val?.id ?? null); setPageIndex(0); }}
								getOptionLabel={(o) => `${o.product_code} – ${o.name}`}
								isOptionEqualToValue={(o, v) => o.id === v.id}
								size="small" fullWidth
								renderInput={(params) => <TextField {...params} label="Item" placeholder="All" sx={filterFieldSx} />}
							/>
							<TextField
								select size="small" label="Status"
								value={f.is_active}
								onChange={(e) => { setFilter('is_active', e.target.value as FilterState['is_active']); setPageIndex(0); }}
								fullWidth sx={filterFieldSx}
							>
								{STATUS_OPTIONS.map((opt) => (
									<MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
								))}
							</TextField>
						</Box>

						<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mt: 1.5 }}>
							<Stack direction="row" alignItems="center" spacing={1}>
								<FuseSvgIcon size={14} className="text-slate-400">lucide:calendar-range</FuseSvgIcon>
								<Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
									Effective
								</Typography>
							</Stack>
							<TextField
								size="small" type="date" label="From"
								value={f.effective_from}
								onChange={(e) => { setFilter('effective_from', e.target.value); setPageIndex(0); }}
								sx={{ ...filterFieldSx, width: 170 }}
								slotProps={{ inputLabel: { shrink: true } }}
							/>
							<Typography variant="body2" color="text.disabled">—</Typography>
							<TextField
								size="small" type="date" label="To"
								value={f.effective_to}
								onChange={(e) => { setFilter('effective_to', e.target.value); setPageIndex(0); }}
								sx={{ ...filterFieldSx, width: 170 }}
								slotProps={{ inputLabel: { shrink: true } }}
							/>
							{activeCount > 0 && (
								<Box sx={{ ml: 'auto' }}>
									<Tooltip title="Clear all filters">
										<Button
											size="small" variant="outlined" color="inherit"
											onClick={() => { resetFilters(); setPageIndex(0); }}
											startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
											sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}
										>
											Clear filters ({activeCount})
										</Button>
									</Tooltip>
								</Box>
							)}
						</Box>
					</Box>

					<Divider />

					<Box className="admin-table-wrap" sx={{ flex: '0 1 auto', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
						<AdminDataTable<CustomerRateMaster> minTableWidth={1100} enableColumnPinning
							data={rows}
							columns={columns}
							state={{ isLoading, columnPinning: { left: ['index'], right: ['mrt-row-actions'] } }}
							onRowClick={canEdit ? (r) => openRate(r.id!) : undefined}
							renderRowActionMenuItems={({ closeMenu, row }) => [
								<MenuItem
									key="edit"
									disabled={!canEdit}
									onClick={() => { openRate(row.original.id!); closeMenu(); }}
								>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
									Edit rate
								</MenuItem>,
								<MenuItem
									key="toggle"
									disabled={!canEdit}
									onClick={() => {
										toggleActive({ rateId: row.original.id!, is_active: !row.original.is_active });
										closeMenu();
									}}
								>
									<ListItemIcon>
										<FuseSvgIcon size={16}>{row.original.is_active ? 'lucide:toggle-left' : 'lucide:toggle-right'}</FuseSvgIcon>
									</ListItemIcon>
									{row.original.is_active ? 'Disable' : 'Enable'}
								</MenuItem>
							]}
						/>
					</Box>
				</Box>
			}
			mobile={
				<>
					{rows.map((r) => (
						<MobileListItem
							key={r.id}
							leading={<TileAvatar label={r.customer_name || 'C'} color={accent.solid} size={40} icon="lucide:badge-indian-rupee" />}
							onClick={canEdit ? () => openRate(r.id!) : undefined}
							ariaLabel={`Edit rate for ${r.customer_name}`}
						>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{r.customer_name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.product_name} · {r.product_code}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip
									label={r.is_currently_active ? 'Active' : r.is_active ? 'Scheduled' : 'Disabled'}
									size="small"
									sx={{
										height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
										bgcolor: r.is_currently_active ? 'rgba(16,185,129,0.12)' : 'action.hover',
										color: r.is_currently_active ? 'success.main' : 'text.secondary'
									}}
								/>
								<Chip
									label={`₹ ${Number(r.rate).toFixed(2)} / ${r.uom_symbol || ''}`}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }}
								/>
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);
}

export default CustomerRatesTable;