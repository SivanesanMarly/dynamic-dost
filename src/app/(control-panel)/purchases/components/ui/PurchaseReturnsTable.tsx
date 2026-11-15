import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import { Badge, Button, Chip, Box, Collapse, Typography, Autocomplete, TextField, Divider } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate } from 'react-router';
import { usePurchaseReturns } from '../../api/hooks/usePurchaseReturns';
import { PurchaseReturn } from '../../api/types';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { format } from 'date-fns/format';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { PurchasesShell, PurchasesDataTable, PurchasesSearchField, PurchasesActionButton, purchasesAccent } from './PurchasesShell';

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	draft: 'default', confirmed: 'success', cancelled: 'error'
};

export default function PurchaseReturnsTable() {
	const navigate = useNavigate();
	const [filtersOpen, setFiltersOpen] = useState(false);

	const { filters: f, debounced, setFilter, resetFilters, pageIndex, pageSize, setPageIndex, setPageSize, activeCount } =
		useTableFilters({
			fromDate: null as Date | null,
			toDate: null as Date | null,
			status: '',
			supplier: null as number | null,
			search: ''
		});

	const { data, isLoading } = usePurchaseReturns({
		page: pageIndex,
		page_size: pageSize,
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		status: debounced.status || undefined,
		supplier: debounced.supplier || undefined,
		search: debounced.search || undefined
	});
	const { data: suppliers } = useSuppliers();

	const columns = useMemo<MRT_ColumnDef<PurchaseReturn>[]>(() => [
		{ accessorKey: 'return_number', header: 'Return No.', size: 140, Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography> },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 200 },
		{ accessorKey: 'grn_number', header: 'GRN', size: 130 },
		{ accessorKey: 'return_date', header: 'Date', size: 120, Cell: ({ row }) => row.original.return_date ? format(new Date(row.original.return_date), 'dd MMM yyyy') : '—' },
		{ accessorKey: 'status', header: 'Status', size: 120, Cell: ({ row }) => <Chip label={row.original.status} size="small" color={STATUS_COLORS[row.original.status ?? 'draft']} sx={{ textTransform: 'capitalize' }} /> },
		{ accessorKey: 'total_amount', header: 'Amount', size: 130, Cell: ({ row }) => row.original.total_amount != null ? `₹${Number(row.original.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—' },
		{ id: 'actions', header: 'Actions', size: 90, Cell: ({ row }) => <Button size="small" variant="outlined" onClick={() => navigate(`/apps/purchases/purchase-returns/${row.original.id}`)}>View</Button> }
	], [navigate]);

	return (
		<PurchasesShell
			icon="lucide:rotate-ccw"
			title="Purchase Returns"
			subtitle="Return goods to suppliers against GRNs"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Total Returns', value: data?.count ?? 0, icon: 'lucide:rotate-ccw' },
				{ label: 'Draft', value: data?.results?.filter(r => r.status === 'draft').length ?? 0, icon: 'lucide:file-pen', color: '#f59e0b', tint: 'rgba(245, 158, 11, 0.12)' },
				{ label: 'Confirmed', value: data?.results?.filter(r => r.status === 'confirmed').length ?? 0, icon: 'lucide:circle-check', color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)' }
			]}
			actions={
				<PurchasesActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={() => navigate('/apps/purchases/purchase-returns/new')}
				>
					New Return
				</PurchasesActionButton>
			}
			filters={
				<>
					{data && (
						<Box component="span" sx={{ px: 1.25, height: 28, display: 'inline-flex', alignItems: 'center', bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5, fontSize: 12, fontWeight: 600 }}>
							{data.count.toLocaleString()} total
						</Box>
					)}
					<PurchasesSearchField value={f.search} onChange={(v) => setFilter('search', v)} placeholder="Search return no…" />
					<Badge badgeContent={activeCount} color="primary" invisible={activeCount === 0 || filtersOpen}>
						<Button size="small" variant={filtersOpen ? 'contained' : 'outlined'} startIcon={<FuseSvgIcon size={16}>lucide:sliders-horizontal</FuseSvgIcon>} onClick={() => setFiltersOpen(v => !v)}>
							{filtersOpen ? 'Hide Filters' : `Filters${activeCount ? ` (${activeCount})` : ''}`}
						</Button>
					</Badge>
					{activeCount > 0 && <Button size="small" color="inherit" onClick={resetFilters}>Clear all</Button>}
				</>
			}
		>
			<Collapse in={filtersOpen}>
				<Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(220px, 1fr))' } }}>
						<DateRangeFilter fromDate={f.fromDate} toDate={f.toDate} onFromChange={(d) => setFilter('fromDate', d)} onToChange={(d) => setFilter('toDate', d)} />
						<Autocomplete
							size="small"
							options={['draft', 'confirmed', 'cancelled']}
							value={f.status || null}
							onChange={(_, v) => setFilter('status', v ?? '')}
							renderInput={(params) => <TextField {...params} label="Status" size="small" />}
						/>
						<Autocomplete
							size="small"
							options={suppliers ?? []}
							getOptionLabel={(o) => o.name}
							value={suppliers?.find(s => s.id === f.supplier) ?? null}
							onChange={(_, v) => setFilter('supplier', v?.id ?? null)}
							renderInput={(params) => <TextField {...params} label="Supplier" size="small" />}
						/>
					</Box>
				</Box>
			</Collapse>
			<Divider />
			<PurchasesDataTable
				columns={columns}
				data={data?.results ?? []}
				manualPagination
				rowCount={data?.count ?? 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
			/>
		</PurchasesShell>
	);
}