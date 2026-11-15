'use client';

import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import { Autocomplete, Badge, Button, Chip, Box, Collapse, TextField, Typography, Divider } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { PurchaseReturnReport } from '../../api/types';
import { usePurchaseReturnReport } from '../../api/hooks/usePurchaseReturnReport';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useCategories } from '@/app/(control-panel)/products/api/hooks/useCategories';
import { useProductTypes } from '@/app/(control-panel)/products/api/hooks/useProductTypes';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { format } from 'date-fns/format';
import { PurchasesShell, PurchasesDataTable, PurchasesSearchField, purchasesAccent } from './PurchasesShell';

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	draft: 'warning', confirmed: 'success', cancelled: 'error'
};
const STATUS_OPTIONS = [
	{ label: 'Draft', value: 'draft' },
	{ label: 'Confirmed', value: 'confirmed' },
	{ label: 'Cancelled', value: 'cancelled' }
];

function AmtCell({ value }: { value: string | number }) {
	return <Typography fontWeight={500}>₹{Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Typography>;
}
function AmtFooter({ rows, accessor }: { rows: any[]; accessor: string }) {
	const total = rows.reduce((s, r) => s + Number(r.original[accessor] ?? 0), 0);
	return <Typography fontWeight={600}>₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Typography>;
}
function QtyFooter({ rows, accessor }: { rows: any[]; accessor: string }) {
	const total = rows.reduce((s, r) => s + Number(r.original[accessor] ?? 0), 0);
	return <Typography fontWeight={600}>Total: {total.toLocaleString()}</Typography>;
}

function PurchaseReturnReportTable() {
	const [filtersOpen, setFiltersOpen] = useState(false);

	const { filters, debounced, setFilter, resetFilters, activeCount } = useTableFilters({
		fromDate: null as Date | null,
		toDate: null as Date | null,
		supplier: undefined as number | undefined,
		status: undefined as string | undefined,
		grn: '',
		item: undefined as number | undefined,
		search: ''
	});

	const apiFilters = {
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		supplier: debounced.supplier,
		status: debounced.status,
		grn: debounced.grn || undefined,
		item: debounced.item,
		search: debounced.search || undefined
	};

	const [itemType, setItemType] = useState('');
	const [itemCategory, setItemCategory] = useState('');

	const { data, isLoading } = usePurchaseReturnReport(apiFilters);
	const { data: suppliers } = useSuppliers();
	const { data: products } = useProducts();
	const { data: categories } = useCategories();
	const { data: productTypes } = useProductTypes();

	const filteredProducts = useMemo(() =>
		(products ?? []).filter(p => {
			if (itemType && p.product_type !== itemType) return false;
			if (itemCategory && String(p.category) !== itemCategory) return false;
			return true;
		}), [products, itemType, itemCategory]);

	const columns = useMemo<MRT_ColumnDef<PurchaseReturnReport>[]>(() => [
		{ accessorKey: 'return_number', header: 'Return No.', size: 140 },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 200 },
		{ accessorKey: 'grn_number', header: 'GRN No.', size: 130 },
		{ accessorKey: 'invoice_number', header: 'Invoice No.', size: 140 },
		{ accessorKey: 'return_date', header: 'Return Date', size: 120, Cell: ({ row }) => row.original.return_date ? format(new Date(row.original.return_date), 'dd-MMM-yyyy') : '-' },
		{ accessorKey: 'status', header: 'Status', size: 110, Cell: ({ row }) => <Chip label={row.original.status.charAt(0).toUpperCase() + row.original.status.slice(1)} color={STATUS_COLORS[row.original.status] ?? 'default'} size="small" /> },
		{ accessorKey: 'reason', header: 'Reason', size: 180 },
		{ accessorKey: 'total_items', header: 'Items', size: 90, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="total_items" /> },
		{ accessorKey: 'total_quantity', header: 'Total Qty', size: 120, Cell: ({ row }) => <Typography fontWeight={500}>{Number(row.original.total_quantity).toLocaleString()}</Typography>, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="total_quantity" /> },
		{ accessorKey: 'total_amount', header: 'Total Amount', size: 140, Cell: ({ row }) => <AmtCell value={row.original.total_amount} />, Footer: ({ table }) => <AmtFooter rows={table.getPrePaginationRowModel().rows} accessor="total_amount" /> },
		{ accessorKey: 'confirmed_by', header: 'Confirmed By', size: 140 },
		{ accessorKey: 'confirmed_at', header: 'Confirmed At', size: 120, Cell: ({ row }) => row.original.confirmed_at ? format(new Date(row.original.confirmed_at), 'dd-MMM-yyyy') : '-' }
	], []);

	return (
		<PurchasesShell
			icon="lucide:chart-no-axes-column"
			title="Purchase Return Report"
			subtitle="Returns summary by GRN, supplier and status"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Rows', value: data?.length ?? 0, icon: 'lucide:list' },
				{ label: 'Confirmed', value: data?.filter(r => r.status === 'confirmed').length ?? 0, icon: 'lucide:circle-check', color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)' }
			]}
			filters={
				<>
					<Box component="span" sx={{ px: 1.25, height: 28, display: 'inline-flex', alignItems: 'center', bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5, fontSize: 12, fontWeight: 600 }}>
						{(data?.length ?? 0).toLocaleString()} rows
					</Box>
					<PurchasesSearchField value={filters.search} onChange={(v) => setFilter('search', v)} placeholder="Search return no…" />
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
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(200px, 1fr))' } }}>
						<DateRangeFilter fromDate={filters.fromDate} toDate={filters.toDate} onFromChange={(d) => setFilter('fromDate', d)} onToChange={(d) => setFilter('toDate', d)} />
						<Autocomplete options={suppliers ?? []} getOptionLabel={(o) => o.name} value={suppliers?.find(s => s.id === filters.supplier) ?? null} onChange={(_, v) => setFilter('supplier', v?.id ?? undefined)} size="small"
							renderInput={(params) => <TextField {...params} label="Supplier" size="small" />} />
						<Autocomplete options={STATUS_OPTIONS} getOptionLabel={(o) => o.label} value={STATUS_OPTIONS.find(s => s.value === filters.status) ?? null} onChange={(_, v) => setFilter('status', v?.value ?? undefined)} size="small"
							renderInput={(params) => <TextField {...params} label="Status" size="small" />} />
						<Autocomplete options={productTypes ?? []} getOptionLabel={(o) => o.label} value={productTypes?.find(t => t.value === itemType) ?? null} onChange={(_, v) => { setItemType(v?.value ?? ''); setFilter('item', undefined); }} size="small"
							renderInput={(params) => <TextField {...params} label="Item Type" size="small" />} />
						<Autocomplete options={categories ?? []} getOptionLabel={(o) => o.name} value={categories?.find(c => String(c.id) === itemCategory) ?? null} onChange={(_, v) => { setItemCategory(v ? String(v.id) : ''); setFilter('item', undefined); }} size="small"
							renderInput={(params) => <TextField {...params} label="Category" size="small" />} />
						<Autocomplete options={filteredProducts} getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`} value={filteredProducts.find(p => p.id === filters.item) ?? (products?.find(p => p.id === filters.item) ?? null)} onChange={(_, v) => setFilter('item', v?.id ?? undefined)} size="small"
							renderInput={(params) => <TextField {...params} label="Product / Item" size="small" />} />
						<TextField label="GRN Number" size="small" value={filters.grn} onChange={(e) => setFilter('grn', e.target.value)} />
					</Box>
				</Box>
			</Collapse>
			<Divider />
			<PurchasesDataTable
				data={data ?? []}
				columns={columns}
				state={{ isLoading }}
				enableRowActions={false}
				enableColumnFilters
				enablePagination
				initialState={{ pagination: { pageSize: 15, pageIndex: 0 } }}
			/>
		</PurchasesShell>
	);
}

export default PurchaseReturnReportTable;