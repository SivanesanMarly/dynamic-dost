import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import { Autocomplete, Badge, Button, Box, Collapse, TextField, Typography, Divider } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { StockReceivedInvoiced } from '../../api/types';
import { useStockReceivedInvoicedReport } from '../../api/hooks/useStockReceivedInvoicedReport';
import { format } from 'date-fns/format';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useCategories } from '@/app/(control-panel)/products/api/hooks/useCategories';
import { useProductTypes } from '@/app/(control-panel)/products/api/hooks/useProductTypes';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import DateRangeFilter from 'src/components/DateRangeFilter';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { PurchasesShell, PurchasesDataTable, PurchasesSearchField, purchasesAccent } from './PurchasesShell';

function QtyCell({ value, uom, invertColor = false }: { value: number; uom?: string; invertColor?: boolean }) {
	const isNeg = value < 0;
	const color = invertColor ? (value > 0 ? 'error.main' : 'success.main') : isNeg ? 'error.main' : 'text.primary';
	return <Typography fontWeight={500} color={color}>{value.toLocaleString()}{uom ? ` ${uom}` : ''}</Typography>;
}

function QtyFooter({ rows, accessor, invertColor = false }: { rows: any[]; accessor: string; invertColor?: boolean }) {
	const total = rows.reduce((s, r) => s + Number(r.original[accessor] ?? 0), 0);
	const color = invertColor ? (total > 0 ? 'error.main' : 'success.main') : total < 0 ? 'error.main' : 'text.primary';
	return <Typography fontWeight={600} color={color}>Total: {total.toLocaleString()}</Typography>;
}

function StockReceivedInvoicedReportTable() {
	const [filtersOpen, setFiltersOpen] = useState(false);

	const { filters, debounced, setFilter, resetFilters, activeCount } = useTableFilters({
		fromDate: null as Date | null,
		toDate: null as Date | null,
		poNumber: '',
		item: undefined as number | undefined,
		supplier: undefined as number | undefined
	});

	const apiFilters = {
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		purchase_order: debounced.poNumber || undefined,
		item: debounced.item || undefined,
		supplier: debounced.supplier || undefined
	};

	const [itemType, setItemType] = useState('');
	const [itemCategory, setItemCategory] = useState('');

	const { data, isLoading } = useStockReceivedInvoicedReport(apiFilters);
	const { data: products } = useProducts();
	const { data: categories } = useCategories();
	const { data: productTypes } = useProductTypes();
	const { data: suppliers } = useSuppliers();

	const filteredProducts = useMemo(() =>
		(products ?? []).filter(p => {
			if (itemType && p.product_type !== itemType) return false;
			if (itemCategory && String(p.category) !== itemCategory) return false;
			return true;
		}), [products, itemType, itemCategory]);

	const columns = useMemo<MRT_ColumnDef<StockReceivedInvoiced>[]>(() => [
		{ accessorKey: 'po_number', header: 'PO Number', size: 140 },
		{ accessorKey: 'product_name', header: 'Product', size: 220 },
		{ accessorKey: 'ordered_quantity', header: 'Ordered Qty', size: 130, Cell: ({ row }) => <QtyCell value={Number(row.original.ordered_quantity)} uom={row.original.uom} />, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="ordered_quantity" /> },
		{ accessorKey: 'received_quantity', header: 'Received Qty', size: 130, Cell: ({ row }) => <QtyCell value={Number(row.original.received_quantity)} uom={row.original.uom} />, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="received_quantity" /> },
		{ accessorKey: 'pending_grn', header: 'Pending GRN', size: 130, Cell: ({ row }) => <QtyCell value={Number(row.original.pending_grn)} uom={row.original.uom} />, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="pending_grn" /> },
		{ accessorKey: 'invoiced_quantity', header: 'Invoiced Qty', size: 130, Cell: ({ row }) => <Typography fontWeight={500} color={Number(row.original.invoiced_quantity) < 0 ? 'error.main' : 'success.main'}>{Number(row.original.invoiced_quantity).toLocaleString()} {row.original.uom}</Typography>, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="invoiced_quantity" /> },
		{ accessorKey: 'pending_invoice', header: 'Pending Inv Qty', size: 150, Cell: ({ row }) => <QtyCell value={Number(row.original.pending_invoice)} uom={row.original.uom} invertColor />, Footer: ({ table }) => <QtyFooter rows={table.getPrePaginationRowModel().rows} accessor="pending_invoice" invertColor /> }
	], []);

	const totalRows = data?.length ?? 0;

	return (
		<PurchasesShell
			icon="lucide:chart-column"
			title="Stock Received vs Invoiced"
			subtitle="Comparison of ordered, received and invoiced quantities"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Rows', value: totalRows, icon: 'lucide:list' },
				{ label: 'POs', value: new Set(data?.map(r => r.po_number)).size, icon: 'lucide:file-text' }
			]}
			filters={
				<>
					<Box component="span" sx={{ px: 1.25, height: 28, display: 'inline-flex', alignItems: 'center', bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5, fontSize: 12, fontWeight: 600 }}>
						{totalRows.toLocaleString()} rows
					</Box>
					<PurchasesSearchField value={filters.poNumber} onChange={(v) => setFilter('poNumber', v)} placeholder="Search PO number…" />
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
			<Collapse in={filtersOpen}>
				<Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(220px, 1fr))' } }}>
						<DateRangeFilter fromDate={filters.fromDate} toDate={filters.toDate} onFromChange={(d) => setFilter('fromDate', d)} onToChange={(d) => setFilter('toDate', d)} />
						<Autocomplete
							options={productTypes ?? []}
							getOptionLabel={(o) => o.label}
							value={productTypes?.find(t => t.value === itemType) ?? null}
							onChange={(_, v) => { setItemType(v?.value ?? ''); setFilter('item', undefined); }}
							size="small"
							renderInput={(params) => <TextField {...params} label="Item Type" size="small" />}
						/>
						<Autocomplete
							options={categories ?? []}
							getOptionLabel={(o) => o.name}
							value={categories?.find(c => String(c.id) === itemCategory) ?? null}
							onChange={(_, v) => { setItemCategory(v ? String(v.id) : ''); setFilter('item', undefined); }}
							size="small"
							renderInput={(params) => <TextField {...params} label="Category" size="small" />}
						/>
						<Autocomplete
							options={filteredProducts}
							getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
							value={filteredProducts.find(p => p.id === filters.item) ?? (products?.find(p => p.id === filters.item) ?? null)}
							onChange={(_, v) => setFilter('item', v?.id ?? undefined)}
							size="small"
							renderInput={(params) => <TextField {...params} label="Product" size="small" />}
						/>
						<Autocomplete
							options={suppliers ?? []}
							getOptionLabel={(o) => o.name}
							value={suppliers?.find(s => s.id === filters.supplier) ?? null}
							onChange={(_, v) => setFilter('supplier', v?.id ?? undefined)}
							size="small"
							renderInput={(params) => <TextField {...params} label="Supplier" size="small" />}
						/>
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
				initialState={{ pagination: { pageSize: 10, pageIndex: 0 } }}
			/>
		</PurchasesShell>
	);
}

export default StockReceivedInvoicedReportTable;