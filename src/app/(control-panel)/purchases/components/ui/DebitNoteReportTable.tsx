'use client';

import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import { Autocomplete, Badge, Button, Chip, Box, Collapse, TextField, Typography, Divider } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { DebitNoteReport } from '../../api/types';
import { useDebitNoteReport } from '../../api/hooks/useDebitNoteReport';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useCategories } from '@/app/(control-panel)/products/api/hooks/useCategories';
import { useProductTypes } from '@/app/(control-panel)/products/api/hooks/useProductTypes';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { format } from 'date-fns/format';
import { PurchasesShell, PurchasesDataTable, PurchasesSearchField, purchasesAccent } from './PurchasesShell';

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	draft: 'warning', approved: 'success', cancelled: 'error'
};
const STATUS_OPTIONS = [
	{ label: 'Draft', value: 'draft' },
	{ label: 'Approved', value: 'approved' },
	{ label: 'Cancelled', value: 'cancelled' }
];

function AmtCell({ value }: { value: string | number }) {
	return <Typography fontWeight={500}>₹{Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Typography>;
}
function AmtFooter({ rows, accessor }: { rows: any[]; accessor: string }) {
	const total = rows.reduce((s, r) => s + Number(r.original[accessor] ?? 0), 0);
	return <Typography fontWeight={600}>₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Typography>;
}

function DebitNoteReportTable() {
	const [filtersOpen, setFiltersOpen] = useState(false);

	const { filters, debounced, setFilter, resetFilters, activeCount } = useTableFilters({
		fromDate: null as Date | null,
		toDate: null as Date | null,
		supplier: undefined as number | undefined,
		status: undefined as string | undefined,
		purchase_return: '',
		item: undefined as number | undefined,
		search: ''
	});

	const apiFilters = {
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		supplier: debounced.supplier,
		status: debounced.status,
		purchase_return: debounced.purchase_return || undefined,
		item: debounced.item,
		search: debounced.search || undefined
	};

	const [itemType, setItemType] = useState('');
	const [itemCategory, setItemCategory] = useState('');

	const { data, isLoading } = useDebitNoteReport(apiFilters);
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

	const columns = useMemo<MRT_ColumnDef<DebitNoteReport>[]>(() => [
		{ accessorKey: 'debit_note_number', header: 'Debit Note No.', size: 160 },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 200 },
		{ accessorKey: 'purchase_return_number', header: 'Return No.', size: 140 },
		{ accessorKey: 'invoice_number', header: 'Invoice No.', size: 140 },
		{ accessorKey: 'date', header: 'Date', size: 120, Cell: ({ row }) => row.original.date ? format(new Date(row.original.date), 'dd-MMM-yyyy') : '-' },
		{ accessorKey: 'status', header: 'Status', size: 110, Cell: ({ row }) => <Chip label={row.original.status.charAt(0).toUpperCase() + row.original.status.slice(1)} color={STATUS_COLORS[row.original.status] ?? 'default'} size="small" /> },
		{ accessorKey: 'reason', header: 'Reason', size: 180 },
		{ accessorKey: 'total_amount', header: 'Sub Total', size: 130, Cell: ({ row }) => <AmtCell value={row.original.total_amount} />, Footer: ({ table }) => <AmtFooter rows={table.getPrePaginationRowModel().rows} accessor="total_amount" /> },
		{ accessorKey: 'tax_amount', header: 'Tax', size: 120, Cell: ({ row }) => <AmtCell value={row.original.tax_amount} />, Footer: ({ table }) => <AmtFooter rows={table.getPrePaginationRowModel().rows} accessor="tax_amount" /> },
		{ accessorKey: 'grand_total', header: 'Grand Total', size: 140, Cell: ({ row }) => <AmtCell value={row.original.grand_total} />, Footer: ({ table }) => <AmtFooter rows={table.getPrePaginationRowModel().rows} accessor="grand_total" /> },
		{ accessorKey: 'approved_by', header: 'Approved By', size: 140 },
		{ accessorKey: 'approved_at', header: 'Approved At', size: 120, Cell: ({ row }) => row.original.approved_at ? format(new Date(row.original.approved_at), 'dd-MMM-yyyy') : '-' }
	], []);

	return (
		<PurchasesShell
			icon="lucide:chart-column"
			title="Debit Note Report"
			subtitle="Debit note summary by supplier, status and amounts"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Rows', value: data?.length ?? 0, icon: 'lucide:list' },
				{ label: 'Approved', value: data?.filter(r => r.status === 'approved').length ?? 0, icon: 'lucide:circle-check', color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)' }
			]}
			filters={
				<>
					<Box component="span" sx={{ px: 1.25, height: 28, display: 'inline-flex', alignItems: 'center', bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5, fontSize: 12, fontWeight: 600 }}>
						{(data?.length ?? 0).toLocaleString()} rows
					</Box>
					<PurchasesSearchField value={filters.search} onChange={(v) => setFilter('search', v)} placeholder="Search debit note no…" />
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
				<Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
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
						<TextField label="Purchase Return No." size="small" value={filters.purchase_return} onChange={(e) => setFilter('purchase_return', e.target.value)} />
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

export default DebitNoteReportTable;