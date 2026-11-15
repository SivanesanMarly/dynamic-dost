import { useMemo, useState, useEffect } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import { ListItemIcon, MenuItem, TextField, Autocomplete, Badge, Button, Box, Divider, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate, useSearchParams } from 'react-router';
import { useGRNs, useApproveGRN } from '../../api/hooks/useGRNs';
import { GRN } from '../../api/types';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { format } from 'date-fns/format';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useAppPermission } from '@/contexts/PermissionProvider';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { useSnackbar } from 'notistack';
import { PurchasesShell, PurchasesDataTable, PurchasesSearchField, purchasesAccent } from './PurchasesShell';

export default function GRNTable() {
	const { hasPermission } = useAppPermission();
	const canView = hasPermission(['perm:goods-receipts.view']);
	const canApprove = hasPermission(['perm:goods-receipts.approve']);
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();
	const { mutate: approveGRN, isPending: approving } = useApproveGRN();
	const [searchParams] = useSearchParams();
	const [filtersOpen, setFiltersOpen] = useState(false);

	const { filters: f, debounced, setFilter, resetFilters, pageIndex, pageSize, setPageIndex, setPageSize, activeCount } =
		useTableFilters({
			fromDate: null as Date | null,
			toDate: null as Date | null,
			status: searchParams.get('status') || '',
			supplier: null as number | null,
			poFilter: '',
			item: undefined as number | undefined
		});

	const statusFromUrl = searchParams.get('status') ?? '';
	useEffect(() => setFilter('status', statusFromUrl), [statusFromUrl]);

	const { data: grns, isLoading } = useGRNs({
		page: pageIndex,
		page_size: pageSize,
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		status: debounced.status || undefined,
		supplier: debounced.supplier || undefined,
		purchase_order: debounced.poFilter || undefined,
		item: debounced.item ?? undefined
	});

	const { data: products, isLoading: productsLoading } = useProducts();
	const { data: suppliers, isLoading: suppliersLoading } = useSuppliers();

	const columns = useMemo<MRT_ColumnDef<GRN>[]>(() => [
		{
			accessorKey: 'grn_number', header: 'GRN Number', size: 150,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'purchase_order_detail.order_number', header: 'PO Number', size: 140 },
		{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 180 },
		{ accessorKey: 'grn_date', header: 'GRN Date', size: 120 },
		{
			accessorKey: 'status', header: 'Status', size: 120,
			Cell: ({ row }) => {
				const color = row.original.status === 'approved' ? 'success' : row.original.status === 'draft' ? 'default' : row.original.status === 'received' ? 'info' : 'error';
				return <Typography component="span" fontWeight={600} sx={{ color: `${color}.main`, textTransform: 'capitalize' }}>{row.original.status}</Typography>;
			}
		},
		{ accessorKey: 'total_items', header: 'Total Items', size: 110 },
		{ accessorKey: 'received_items_count', header: 'Received Items', size: 130 }
	], []);

	return (
		<PurchasesShell
			icon="lucide:package"
			title="Goods Receipt Notes"
			subtitle="GRN entries received against purchase orders"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Total GRNs', value: grns?.count ?? 0, icon: 'lucide:file-text' },
				{ label: 'Draft', value: grns?.results?.filter(g => g.status === 'draft').length ?? 0, icon: 'lucide:file-pen', color: '#f59e0b', tint: 'rgba(245, 158, 11, 0.12)' },
				{ label: 'Received', value: grns?.results?.filter(g => g.status === 'received').length ?? 0, icon: 'lucide:package-check', color: '#0ea5e9', tint: 'rgba(14, 165, 233, 0.12)' },
				{ label: 'Approved', value: grns?.results?.filter(g => g.status === 'approved').length ?? 0, icon: 'lucide:circle-check', color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)' }
			]}
			filters={
				<>
					{grns && (
						<Box component="span" sx={{ px: 1.25, height: 28, display: 'inline-flex', alignItems: 'center', bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5, fontSize: 12, fontWeight: 600 }}>
							{grns.count.toLocaleString()} total
						</Box>
					)}
					<PurchasesSearchField value={f.poFilter} onChange={(v) => setFilter('poFilter', v)} placeholder="Search by PO number…" />
					<Badge badgeContent={activeCount} color="primary" invisible={activeCount === 0 || filtersOpen}>
						<Button
							size="small"
							variant={filtersOpen ? 'contained' : 'outlined'}
							startIcon={<FuseSvgIcon size={16}>lucide:sliders-horizontal</FuseSvgIcon>}
							onClick={() => setFiltersOpen(v => !v)}
						>
							{filtersOpen ? 'Hide Filters' : `Filters${activeCount ? ` (${activeCount})` : ''}`}
						</Button>
					</Badge>
					{activeCount > 0 && <Button size="small" color="inherit" onClick={resetFilters}>Clear all</Button>}
				</>
			}
		>
			{filtersOpen && (
				<Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(220px, 1fr))' } }}>
						<DateRangeFilter fromDate={f.fromDate} toDate={f.toDate} onFromChange={(d) => setFilter('fromDate', d)} onToChange={(d) => setFilter('toDate', d)} />
						<TextField
							select size="small" label="Status" value={f.status}
							onChange={(e) => setFilter('status', e.target.value)}
						>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="draft">Draft</MenuItem>
							<MenuItem value="received">Received</MenuItem>
							<MenuItem value="approved">Approved</MenuItem>
							<MenuItem value="cancelled">Cancelled</MenuItem>
							<MenuItem value="invoiced">Invoiced</MenuItem>
						</TextField>
						<Autocomplete
							options={suppliers ?? []}
							getOptionLabel={(o) => o.name}
							value={suppliers?.find(s => s.id === f.supplier) ?? null}
							onChange={(_, v) => setFilter('supplier', v?.id ?? null)}
							loading={suppliersLoading}
							size="small"
							renderInput={(params) => <TextField {...params} label="Supplier" size="small" />}
						/>
						<Autocomplete
							options={products ?? []}
							getOptionLabel={(o) => o.name}
							value={products?.find(p => p.id === f.item) ?? null}
							onChange={(_, v) => setFilter('item', v?.id ?? null)}
							loading={productsLoading}
							size="small"
							renderInput={(params) => <TextField {...params} label="Item" size="small" />}
						/>
					</Box>
				</Box>
			)}
			<Divider />
			<PurchasesDataTable
				data={grns?.results ?? []}
				rowCount={grns?.count ?? 0}
				columns={columns}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				renderRowActionMenuItems={({ closeMenu, row }) => {
					const grn = row.original;
					return [
						<MenuItem key="print" disabled={!canView} onClick={() => { navigate(`/apps/purchases/goods-receipt/${grn.id}/print`); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon>lucide:printer</FuseSvgIcon></ListItemIcon>Print
						</MenuItem>,
						grn.status === 'received' && (
							<MenuItem key="approve" disabled={!canApprove || approving} onClick={() => {
								approveGRN(grn.id, {
									onSuccess: () => enqueueSnackbar(`GRN ${grn.grn_number} approved`, { variant: 'success' }),
									onError: () => enqueueSnackbar('Failed to approve GRN', { variant: 'error' })
								});
								closeMenu();
							}}>
								<ListItemIcon><FuseSvgIcon>lucide:badge-check</FuseSvgIcon></ListItemIcon>Approve GRN
							</MenuItem>
						)
					].filter(Boolean);
				}}
			/>
		</PurchasesShell>
	);
}