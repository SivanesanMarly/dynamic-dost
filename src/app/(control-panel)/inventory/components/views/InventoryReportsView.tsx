// inventory/components/views/InventoryReportsView.tsx
import { useMemo, useState } from 'react';
import {
	Accordion, AccordionDetails, AccordionSummary,
	Autocomplete,
	Box, Card, CardContent, Chip, Divider, FormControl,
	InputAdornment, InputLabel, MenuItem, Paper, Select, Stack,
	Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField,
	Typography, LinearProgress
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import DataTable from 'src/components/data-table/DataTable';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import {
	useAgingReport, useDepartmentStockReport, useWarehouseStockReport,
	useGRNRegister, useStockLedgerReport,
	useDeadStock, usePackingStockReport,
	useWarehousesMinimal, useDepartmentsMinimal,
} from '../../api/hooks/useInventory';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useCategories } from '@/app/(control-panel)/products/api/hooks/useCategories';
import { useProductTypes } from '@/app/(control-panel)/products/api/hooks/useProductTypes';
import type { PackingBox } from 'src/app/(control-panel)/delivery/api/types';
import type { GRNEntry } from '../../api/types';

const AGING_COLORS: Record<string, string> = {
	'0_30': '#4caf50', '31_60': '#ff9800', '61_90': '#f44336', '90_plus': '#9c27b0',
};
const AGING_LABELS: Record<string, string> = {
	'0_30': '0–30 days', '31_60': '31–60 days', '61_90': '61–90 days', '90_plus': '90+ days',
};

// ── UOM Totals helpers ──────────────────────────────────────────
function groupByUom(
	rows: unknown[],
	qtyKey: string,
	uomKey: string,
): { uom: string; total: number }[] {
	const map: Record<string, number> = {};
	for (const r of rows as Record<string, unknown>[]) {
		const uom = String(r[uomKey] ?? '');
		if (!uom) continue;
		map[uom] = (map[uom] || 0) + (Number(r[qtyKey]) || 0);
	}
	return Object.entries(map)
		.map(([uom, total]) => ({ uom, total }))
		.sort((a, b) => a.uom.localeCompare(b.uom));
}

function UomTotalsSummary({ totals }: { totals: { uom: string; total: number }[] }) {
	if (!totals.length) return null;
	return (
		<Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, bgcolor: 'grey.50' }}>
			<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
				UOM Wise Total
			</Typography>
			<Stack direction="row" spacing={3} flexWrap="wrap">
				{totals.map(({ uom, total }) => (
					<Box key={uom} sx={{ textAlign: 'center', minWidth: 64 }}>
						<Typography variant="body2" fontWeight={700}>
							{total.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
						</Typography>
						<Typography variant="caption" color="primary.main" fontWeight={600}>{uom}</Typography>
					</Box>
				))}
			</Stack>
		</Paper>
	);
}

function LedgerUomTotals({ rows }: { rows: unknown[] }) {
	const entries = useMemo(() => {
		const map: Record<string, { in: number; out: number }> = {};
		for (const r of rows as Record<string, unknown>[]) {
			const uom = String(r['uom'] ?? '');
			if (!uom) continue;
			if (!map[uom]) map[uom] = { in: 0, out: 0 };
			map[uom].in += Number(r['quantity_in']) || 0;
			map[uom].out += Number(r['quantity_out']) || 0;
		}
		return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
	}, [rows]);

	if (!entries.length) return null;
	const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

	return (
		<Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, bgcolor: 'grey.50' }}>
			<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
				UOM Wise Total
			</Typography>
			<Stack direction="row" spacing={3} flexWrap="wrap">
				{entries.map(([uom, { in: qi, out: qo }]) => (
					<Box key={uom} sx={{ minWidth: 100 }}>
						<Typography variant="caption" color="primary.main" fontWeight={600} display="block">{uom}</Typography>
						<Stack direction="row" spacing={1.5}>
							<Box>
								<Typography variant="caption" color="success.main">IN</Typography>
								<Typography variant="body2" fontWeight={700}>{fmt(qi)}</Typography>
							</Box>
							<Box>
								<Typography variant="caption" color="error.main">OUT</Typography>
								<Typography variant="body2" fontWeight={700}>{fmt(qo)}</Typography>
							</Box>
						</Stack>
					</Box>
				))}
			</Stack>
		</Paper>
	);
}

// ── Shared item filter ──────────────────────────────────────────
function ItemFilter({
	value,
	onChange,
	onTypeChange,
	onCategoryChange,
}: {
	value: string;
	onChange: (v: string) => void;
	onTypeChange?: (v: string) => void;
	onCategoryChange?: (v: string) => void;
}) {
	const { data: products } = useProducts();
	const { data: categories } = useCategories();
	const { data: productTypes } = useProductTypes();
	const [itemType, setItemType] = useState('');
	const [itemCategory, setItemCategory] = useState('');

	const filteredProducts = useMemo(() =>
		(products ?? []).filter(p => {
			if (itemType && p.product_type !== itemType) return false;
			if (itemCategory && String(p.category) !== itemCategory) return false;
			return true;
		}), [products, itemType, itemCategory]);

	const selected = filteredProducts.find((p) => String(p.id) === value)
		?? (products?.find((p) => String(p.id) === value) ?? null);

	return (
		<Stack direction="row" spacing={1} flexWrap="wrap">
			<Autocomplete
				size="small"
				sx={{ minWidth: 160 }}
				options={productTypes ?? []}
				getOptionLabel={(t) => t.label}
				value={productTypes?.find(t => t.value === itemType) ?? null}
				onChange={(_, t) => {
					const v = t?.value ?? '';
					setItemType(v);
					onChange('');
					onTypeChange?.(v);
				}}
				renderInput={(params) => <TextField {...params} label="Item Type" />}
			/>
			<Autocomplete
				size="small"
				sx={{ minWidth: 180 }}
				options={categories ?? []}
				getOptionLabel={(c) => c.name}
				value={categories?.find(c => String(c.id) === itemCategory) ?? null}
				onChange={(_, c) => {
					const v = c ? String(c.id) : '';
					setItemCategory(v);
					onChange('');
					onCategoryChange?.(v);
				}}
				renderInput={(params) => <TextField {...params} label="Category" />}
			/>
			<Autocomplete
				size="small"
				sx={{ minWidth: 280 }}
				options={filteredProducts}
				getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
				value={selected}
				onChange={(_, p) => onChange(p ? String(p.id) : '')}
				renderInput={(params) => <TextField {...params} label="Item" />}
			/>
		</Stack>
	);
}

const fmtCurrency = (v: string | null | undefined) =>
	v ? `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';

// ── Aging Report ───────────────────────────────────────────────
function AgingTab() {
	const [warehouse, setWarehouse] = useState('');
	const [department, setDepartment] = useState('');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(warehouse ? Number(warehouse) : undefined);

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (warehouse) params.warehouse = warehouse;
	if (department) params.department = department;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	if (dateFrom) params.date_from = dateFrom;
	if (dateTo) params.date_to = dateTo;
	const { data, isLoading } = useAgingReport(params);

	const summary = data?.summary;
	const uomTotals = useMemo(() => groupByUom(data?.results ?? [], 'qty', 'uom_code'), [data?.results]);

	const columns: MRT_ColumnDef<GRNEntry>[] = [
		{ accessorKey: 'grn_number',    header: 'GRN',      size: 130 },
		{ accessorKey: 'entry_date',    header: 'Date',      size: 110 },
		{ accessorKey: 'age_days',      header: 'Age (days)', size: 100 },
		{
			accessorKey: 'bucket',
			header: 'Bucket',
			size: 110,
			Cell: ({ cell }) => (
				<Chip
					label={AGING_LABELS[cell.getValue<string>()] ?? cell.getValue<string>()}
					size="small"
					sx={{ backgroundColor: AGING_COLORS[cell.getValue<string>()], color: '#fff' }}
				/>
			),
		},
		{ accessorKey: 'warehouse_name',  header: 'Warehouse',   size: 140 },
		{ accessorKey: 'department_name', header: 'Department',  size: 140 },
		{ accessorKey: 'product_name',    header: 'Product',     size: 200 },
		{
			accessorKey: 'qty',
			header: 'Qty',
			size: 130,
			Cell: ({ row }) => `${(row.original as GRNEntry).qty} ${(row.original as GRNEntry).uom_code}`,
		},
		{
			accessorKey: 'grn_price',
			header: 'Price',
			size: 110,
			Cell: ({ cell }) => fmtCurrency(cell.getValue<string | null>()),
		},
		{
			accessorKey: 'total_value',
			header: 'Value',
			size: 120,
			Cell: ({ cell }) => fmtCurrency(cell.getValue<string | null>()),
		},
	];

	const resetPage = () => setPage(0);

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
				<TextField label="Date From" type="date" size="small" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); resetPage(); }} InputLabelProps={{ shrink: true }} />
				<TextField label="Date To" type="date" size="small" value={dateTo} onChange={(e) => { setDateTo(e.target.value); resetPage(); }} InputLabelProps={{ shrink: true }} />
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => { setWarehouse(e.target.value); setDepartment(''); resetPage(); }}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Department</InputLabel>
					<Select label="Department" value={department} onChange={(e) => { setDepartment(e.target.value); resetPage(); }}>
						<MenuItem value="">All</MenuItem>
						{departments?.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
					</Select>
				</FormControl>
				<ItemFilter
					value={product}
					onChange={(v) => { setProduct(v); resetPage(); }}
					onTypeChange={(v) => { setProductType(v); resetPage(); }}
					onCategoryChange={(v) => { setProductCategory(v); resetPage(); }}
				/>
			</Stack>

			{/* Summary Cards */}
			{summary && (
				<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
					{Object.entries(AGING_LABELS).map(([key, label]) => (
						<Card key={key} sx={{ minWidth: 140, borderLeft: `4px solid ${AGING_COLORS[key]}` }}>
							<CardContent sx={{ py: 1, px: 2, '&:last-child': { pb: 1 } }}>
								<Typography variant="caption" color="text.secondary">{label}</Typography>
								<Typography variant="h5" fontWeight={700} sx={{ color: AGING_COLORS[key] }}>
									{summary[key as keyof typeof summary]}
								</Typography>
								<Typography variant="caption">entries</Typography>
							</CardContent>
						</Card>
					))}
				</Stack>
			)}

			{isLoading && <LinearProgress />}
			<DataTable
				data={(data?.results ?? []) as object[]}
				rowCount={data?.count ?? 0}
				columns={columns as MRT_ColumnDef<object>[]}
				state={{ isLoading, pagination: { pageIndex: page, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex: page, pageSize }) : updater;
					setPage(next.pageIndex);
					setPageSize(next.pageSize);
				}}
			/>
			<UomTotalsSummary totals={uomTotals} />
		</Box>
	);
}

// ── Department Stock ────────────────────────────────────────────
function DeptStockTab() {
	const [warehouse, setWarehouse] = useState('');
	const [department, setDepartment] = useState('');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(warehouse ? Number(warehouse) : undefined);

	const params: Record<string, string> = {};
	if (warehouse) params.warehouse = warehouse;
	if (department) params.department = department;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	const { data, isLoading } = useDepartmentStockReport(params);

	const uomTotals = useMemo(() => groupByUom((data as unknown[]) ?? [], 'total_qty', 'uom__code'), [data]);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'warehouse__name',     header: 'Warehouse',    size: 150 },
		{ accessorKey: 'department__name',    header: 'Department',   size: 150 },
		{ accessorKey: 'department__code',    header: 'Dept Code',    size: 100 },
		{ accessorKey: 'product__name',       header: 'Product',      size: 200 },
		{ accessorKey: 'product__product_code', header: 'Code',       size: 110 },
		{
			accessorKey: 'total_qty',
			header: 'Stock Qty',
			size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['total_qty']} ${r['uom__code']}`;
			},
		},
		{
			accessorKey: 'packing_qty',
			header: 'Packed Qty',
			size: 135,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['packing_qty']} ${r['uom__code']}`;
			},
		},
		{
			accessorKey: 'reserved_qty',
			header: 'Reserved',
			size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="body2"
						color={Number(cell.getValue<string>()) > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			},
		},
		{
			accessorKey: 'unpacked_qty',
			header: 'Available Qty',
			size: 140,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['unpacked_qty']} ${r['uom__code']}`;
			},
		},
	];

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => { setWarehouse(e.target.value); setDepartment(''); }}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Department</InputLabel>
					<Select label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
						<MenuItem value="">All</MenuItem>
						{departments?.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
					</Select>
				</FormControl>
				<ItemFilter
					value={product}
					onChange={setProduct}
					onTypeChange={setProductType}
					onCategoryChange={setProductCategory}
				/>
			</Stack>
			{isLoading && <LinearProgress />}
			<DataTable showRowNumbers data={(data as object[]) ?? []} rowCount={(data as unknown[])?.length ?? 0} columns={columns} />
			<UomTotalsSummary totals={uomTotals} />
		</Box>
	);
}

// ── Warehouse Stock ─────────────────────────────────────────────
function WhStockTab() {
	const [warehouse, setWarehouse] = useState('');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const { data: warehouses } = useWarehousesMinimal();

	const params: Record<string, string> = {};
	if (warehouse) params.warehouse = warehouse;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	const { data, isLoading } = useWarehouseStockReport(params);

	const uomTotals = useMemo(() => groupByUom((data as unknown[]) ?? [], 'total_qty', 'uom__code'), [data]);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'warehouse__name', header: 'Warehouse',    size: 160 },
		{ accessorKey: 'warehouse__code', header: 'WH Code',      size: 100 },
		{ accessorKey: 'product__name',   header: 'Product',      size: 200 },
		{ accessorKey: 'product__product_code', header: 'Code',   size: 110 },
		{
			accessorKey: 'total_qty',
			header: 'Stock Qty',
			size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['total_qty']} ${r['uom__code']}`;
			},
		},
		{
			accessorKey: 'packing_qty',
			header: 'Packed Qty',
			size: 135,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['packing_qty']} ${r['uom__code']}`;
			},
		},
		{
			accessorKey: 'cdc_reserved_qty',
			header: 'CDC Reserved',
			size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2"
						color={val > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={val > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			},
		},
		{
			accessorKey: 'so_reserved_qty',
			header: 'SO Reserved',
			size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2"
						color={val > 0 ? 'warning.main' : 'text.disabled'}
						fontWeight={val > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			},
		},
		{
			accessorKey: 'reserved_qty',
			header: 'Total Reserved',
			size: 140,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2"
						color={val > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={val > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			},
		},
		{
			accessorKey: 'available_qty',
			header: 'Available Qty',
			size: 140,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2" fontWeight={700}
						color={val > 0 ? 'success.main' : 'error.main'}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			},
		},
		{
			accessorKey: 'unpacked_qty',
			header: 'Unpacked Qty',
			size: 140,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['unpacked_qty']} ${r['uom__code']}`;
			},
		},
	];

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<ItemFilter
					value={product}
					onChange={setProduct}
					onTypeChange={setProductType}
					onCategoryChange={setProductCategory}
				/>
			</Stack>
			{isLoading && <LinearProgress />}
			<DataTable key="wh-stock-v2" data={(data as object[]) ?? []} rowCount={(data as unknown[])?.length ?? 0} columns={columns} />
			<UomTotalsSummary totals={uomTotals} />
		</Box>
	);
}

// ── GRN Register ───────────────────────────────────────────────
function GRNRegisterTab() {
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');
	const [warehouse, setWarehouse] = useState('');
	const [department, setDepartment] = useState('');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(warehouse ? Number(warehouse) : undefined);

	function resetPage() { setPage(0); }

	const params: Record<string, string> = {
		page: String(page + 1),
		page_size: String(pageSize),
	};
	if (dateFrom) params.date_from = dateFrom;
	if (dateTo) params.date_to = dateTo;
	if (warehouse) params.warehouse = warehouse;
	if (department) params.department = department;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;

	const { data, isLoading } = useGRNRegister(params);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'grn_number',      header: 'GRN No',     size: 130 },
		{ accessorKey: 'entry_date',      header: 'Date',       size: 110 },
		{ accessorKey: 'supplier_name',   header: 'Supplier',   size: 180 },
		{ accessorKey: 'warehouse_name',  header: 'Warehouse',  size: 140 },
		{ accessorKey: 'department_name', header: 'Department', size: 140 },
		{ accessorKey: 'product_name',    header: 'Product',    size: 200 },
		{
			accessorKey: 'qty',
			header: 'Qty',
			size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['qty']} ${r['uom_code']}`;
			},
		},
		{ accessorKey: 'net_weight',      header: 'Net Wt',     size: 100 },
		{ accessorKey: 'grn_price',       header: 'Price',      size: 100 },
		{ accessorKey: 'total_value',     header: 'Value',      size: 110 },
	];

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
				<TextField label="Date From" type="date" size="small" value={dateFrom}
					onChange={(e) => { setDateFrom(e.target.value); resetPage(); }}
					InputLabelProps={{ shrink: true }} />
				<TextField label="Date To" type="date" size="small" value={dateTo}
					onChange={(e) => { setDateTo(e.target.value); resetPage(); }}
					InputLabelProps={{ shrink: true }} />
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => { setWarehouse(e.target.value); setDepartment(''); resetPage(); }}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Department</InputLabel>
					<Select label="Department" value={department} onChange={(e) => { setDepartment(e.target.value); resetPage(); }}>
						<MenuItem value="">All</MenuItem>
						{departments?.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
					</Select>
				</FormControl>
				<ItemFilter
					value={product}
					onChange={(v) => { setProduct(v); resetPage(); }}
					onTypeChange={(v) => { setProductType(v); resetPage(); }}
					onCategoryChange={(v) => { setProductCategory(v); resetPage(); }}
				/>
			</Stack>
			{isLoading && <LinearProgress />}
			<DataTable
				data={(data?.results ?? []) as object[]}
				rowCount={data?.count ?? 0}
				columns={columns}
				state={{ isLoading, pagination: { pageIndex: page, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex: page, pageSize }) : updater;
					setPage(next.pageIndex);
					setPageSize(next.pageSize);
				}}
			/>
		</Box>
	);
}

// ── Stock Ledger ───────────────────────────────────────────────
function StockLedgerTab() {
	const [warehouse, setWarehouse] = useState('');
	const [department, setDepartment] = useState('');
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(warehouse ? Number(warehouse) : undefined);

	const params: Record<string, string> = {};
	if (warehouse) params.warehouse = warehouse;
	if (department) params.department = department;
	if (dateFrom) params.date_from = dateFrom;
	if (dateTo) params.date_to = dateTo;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	const { data, isLoading } = useStockLedgerReport(params);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'transaction_date', header: 'Date',        size: 110 },
		{ accessorKey: 'transaction_type', header: 'Type',        size: 120 },
		{ accessorKey: 'reference',        header: 'Reference',   size: 160 },
		{ accessorKey: 'warehouse',        header: 'Warehouse',   size: 140 },
		{ accessorKey: 'department',       header: 'Department',  size: 140 },
		{
			accessorKey: 'quantity_in',
			header: 'IN',
			size: 110,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['quantity_in']} ${r['uom_code'] ?? r['uom']}`;
			},
		},
		{
			accessorKey: 'quantity_out',
			header: 'OUT',
			size: 110,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['quantity_out']} ${r['uom_code'] ?? r['uom']}`;
			},
		},
		{
			accessorKey: 'balance',
			header: 'Balance',
			size: 120,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['balance']} ${r['uom_code'] ?? r['uom']}`;
			},
		},
	];

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => { setWarehouse(e.target.value); setDepartment(''); }}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Department</InputLabel>
					<Select label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
						<MenuItem value="">All</MenuItem>
						{departments?.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
					</Select>
				</FormControl>
				<TextField label="Date From" type="date" size="small" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
				<TextField label="Date To" type="date" size="small" value={dateTo} onChange={(e) => setDateTo(e.target.value)} InputLabelProps={{ shrink: true }} />
				<ItemFilter
					value={product}
					onChange={setProduct}
					onTypeChange={setProductType}
					onCategoryChange={setProductCategory}
				/>
			</Stack>
			{data && (
				<Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
					<Typography variant="body2">
						<strong>Closing Balance:</strong> {data.closing_balance}
					</Typography>
				</Paper>
			)}
			{isLoading && <LinearProgress />}
			<DataTable data={(data?.rows as object[]) ?? []} rowCount={data?.rows?.length ?? 0} columns={columns} />
			<LedgerUomTotals rows={(data?.rows as unknown[]) ?? []} />
		</Box>
	);
}

// ── Dead Stock ─────────────────────────────────────────────────
function DeadStockTab() {
	const [warehouse, setWarehouse] = useState('');
	const [days, setDays] = useState('90');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const { data: warehouses } = useWarehousesMinimal();

	const params: Record<string, string> = { days };
	if (warehouse) params.warehouse = warehouse;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	const { data, isLoading } = useDeadStock(params);

	const uomTotals = useMemo(() => groupByUom((data?.rows as unknown[]) ?? [], 'quantity', 'uom'), [data?.rows]);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'product_code',  header: 'Code',         size: 110 },
		{ accessorKey: 'product_name',  header: 'Product',      size: 200 },
		{ accessorKey: 'warehouse',     header: 'Warehouse',    size: 150 },
		{
			accessorKey: 'quantity',
			header: 'Stock Qty',
			size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['quantity']} ${r['uom']}`;
			},
		},
		{
			accessorKey: 'packing_qty',
			header: 'Packed Qty',
			size: 135,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['packing_qty']} ${r['uom']}`;
			},
		},
		{
			accessorKey: 'reserved_qty',
			header: 'Reserved',
			size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="body2"
						color={Number(cell.getValue<string>()) > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom']}
					</Typography>
				);
			},
		},
		{
			accessorKey: 'unpacked_qty',
			header: 'Available Qty',
			size: 140,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['unpacked_qty']} ${r['uom']}`;
			},
		},
	];

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap">
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<TextField
					label="No Movement (days)"
					size="small"
					type="number"
					value={days}
					onChange={(e) => setDays(e.target.value)}
					sx={{ width: 180 }}
				/>
				<ItemFilter
					value={product}
					onChange={setProduct}
					onTypeChange={setProductType}
					onCategoryChange={setProductCategory}
				/>
			</Stack>
			{isLoading && <LinearProgress />}
			{data && <Typography variant="body2" mb={1} color="text.secondary">
				Items with no stock movement in the last {data.dead_stock_threshold_days} days
			</Typography>}
			<DataTable data={(data?.rows as object[]) ?? []} rowCount={(data?.rows as unknown[])?.length ?? 0} columns={columns} />
			<UomTotalsSummary totals={uomTotals} />
		</Box>
	);
}

// ── Packing Stock Tab ─────────────────────────────────────────
type OverallRow  = { product_id: number; product_code: string; product_name: string; warehouse_name: string; uom_code: string; quantity: string; packing_qty: string; reserved_qty: string; unpacked_qty: string };
type PackingRow  = { product_id: number; product_code: string; product_name: string; warehouse_name: string; uom_code: string; quantity: string };

const fmtQty = (v: string | number) =>
	Number(v).toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

function PackingStockTab() {
	const [warehouse, setWarehouse] = useState('');
	const [activeSection, setActiveSection] = useState<'overall' | 'packing' | 'unpacked'>('overall');
	const { data: warehouses } = useWarehousesMinimal();
	const params: Record<string, string> = {};
	if (warehouse) params.warehouse = warehouse;
	const { data, isLoading } = usePackingStockReport(params);

	const overallRows: OverallRow[] = (data?.overall as OverallRow[]) ?? [];
	const packingRows: PackingRow[] = (data?.packing as PackingRow[]) ?? [];
	const unpackedRows: PackingRow[] = (data?.unpacked as PackingRow[]) ?? [];

	const overallColumns: MRT_ColumnDef<OverallRow>[] = [
		{ accessorKey: 'product_code',  header: 'Code',          size: 120 },
		{ accessorKey: 'product_name',  header: 'Product',        size: 220 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse',     size: 160 },
		{
			accessorKey: 'quantity',
			header: 'Stock Qty',
			size: 130,
			Cell: ({ cell, row }) => `${fmtQty(cell.getValue<string>())} ${row.original.uom_code}`,
		},
		{
			accessorKey: 'packing_qty',
			header: 'Packed Qty',
			size: 135,
			Cell: ({ cell, row }) => (
				<Typography variant="body2" color={Number(cell.getValue<string>()) > 0 ? 'warning.main' : 'text.primary'} fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
					{fmtQty(cell.getValue<string>())} {row.original.uom_code}
				</Typography>
			),
		},
		{
			accessorKey: 'reserved_qty',
			header: 'Reserved',
			size: 130,
			Cell: ({ cell, row }) => (
				<Typography variant="body2"
					color={Number(cell.getValue<string>()) > 0 ? 'error.main' : 'text.disabled'}
					fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
					{fmtQty(cell.getValue<string>())} {row.original.uom_code}
				</Typography>
			),
		},
		{
			accessorKey: 'unpacked_qty',
			header: 'Available Qty',
			size: 140,
			Cell: ({ cell, row }) => (
				<Typography variant="body2" color="success.main" fontWeight={700}>
					{fmtQty(cell.getValue<string>())} {row.original.uom_code}
				</Typography>
			),
		},
	];

	const packingColumns: MRT_ColumnDef<PackingRow>[] = [
		{ accessorKey: 'product_code',   header: 'Code',      size: 120 },
		{ accessorKey: 'product_name',   header: 'Product',    size: 220 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse',  size: 160 },
		{
			accessorKey: 'quantity',
			header: 'Qty in Boxes',
			size: 150,
			Cell: ({ cell, row }) => `${fmtQty(cell.getValue<string>())} ${row.original.uom_code}`,
		},
	];

	const unpackedColumns: MRT_ColumnDef<PackingRow>[] = [
		{ accessorKey: 'product_code',   header: 'Code',          size: 120 },
		{ accessorKey: 'product_name',   header: 'Product',        size: 220 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse',      size: 160 },
		{
			accessorKey: 'quantity',
			header: 'Available Qty',
			size: 150,
			Cell: ({ cell, row }) => `${fmtQty(cell.getValue<string>())} ${row.original.uom_code}`,
		},
	];

	const uomTotals = useMemo(() => {
		const rows = activeSection === 'overall' ? overallRows : activeSection === 'packing' ? packingRows : unpackedRows;
		const map: Record<string, number> = {};
		for (const r of rows) {
			const qty = activeSection === 'overall' ? Number((r as OverallRow).quantity) : Number(r.quantity);
			map[r.uom_code] = (map[r.uom_code] || 0) + qty;
		}
		return Object.entries(map);
	}, [activeSection, overallRows, packingRows, unpackedRows]);

	return (
		<Box>
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap" alignItems="center">
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
						<MenuItem value="">All Warehouses</MenuItem>
						{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<Tabs value={activeSection} onChange={(_, v) => setActiveSection(v)} sx={{ ml: 2 }}>
					<Tab value="overall"  label={`Overall (${overallRows.length})`} />
					<Tab value="packing"  label={`In Boxes (${packingRows.length})`} />
					<Tab value="unpacked" label={`Available (${unpackedRows.length})`} />
				</Tabs>
			</Stack>
			{isLoading && <LinearProgress sx={{ mb: 1 }} />}
			{uomTotals.length > 0 && (
				<Paper variant="outlined" sx={{ p: 1.5, mb: 1.5, bgcolor: 'grey.50' }}>
					<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
						UOM Wise Total
					</Typography>
					<Stack direction="row" spacing={3} flexWrap="wrap">
						{uomTotals.map(([uom, total]) => (
							<Box key={uom} sx={{ textAlign: 'center', minWidth: 64 }}>
								<Typography variant="body2" fontWeight={700}>{total.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</Typography>
								<Typography variant="caption" color="primary.main" fontWeight={600}>{uom}</Typography>
							</Box>
						))}
					</Stack>
				</Paper>
			)}
			{activeSection === 'overall'  && <DataTable data={overallRows}  rowCount={overallRows.length}  columns={overallColumns  as MRT_ColumnDef<object>[]} />}
			{activeSection === 'packing'  && <DataTable data={packingRows}  rowCount={packingRows.length}  columns={packingColumns  as MRT_ColumnDef<object>[]} />}
			{activeSection === 'unpacked' && <DataTable data={unpackedRows} rowCount={unpackedRows.length} columns={unpackedColumns as MRT_ColumnDef<object>[]} />}
		</Box>
	);
}

// ── Box Wise Report ────────────────────────────────────────────
type ChipColor = 'default' | 'warning' | 'success' | 'info' | 'error';
const BOX_DELIVERY_STATUS: Record<string, { label: string; color: ChipColor }> = {
	open:             { label: 'Open',             color: 'warning' },
	packed:           { label: 'Packed',           color: 'info'    },
	pending_dc:       { label: 'Pending DC',       color: 'info'    },
	part_delivered:   { label: 'Part Delivered',   color: 'warning' },
	partial_dispatch: { label: 'Partial Dispatch', color: 'warning' },
	dispatched:       { label: 'Dispatched',       color: 'info'    },
	fully_dispatched: { label: 'Fully Dispatched', color: 'success' },
	delivered:        { label: 'Delivered',        color: 'success' },
};

function BoxWiseTab() {
	const [warehouse, setWarehouse] = useState('');
	const [deliveryStatus, setDeliveryStatus] = useState('');
	const [search, setSearch] = useState('');
	const [expanded, setExpanded] = useState<number | null>(null);
	const { data: warehouses } = useWarehousesMinimal();

	// Backend supports filtering by model status (open/packed/dispatched/delivered).
	// delivery_status sub-states (pending_dc, part_delivered, fully_dispatched) are
	// computed, so we pull the parent status from backend and filter on the frontend.
	const backendStatus: Record<string, string> = {
		open: 'open', packed: 'packed',
		pending_dc: 'packed', part_delivered: 'packed', fully_dispatched: 'packed',
		partial_dispatch: 'partial_dispatch',
		dispatched: 'dispatched', delivered: 'delivered',
	};
	const queryParams: Record<string, string> = { page_size: '1000' };
	if (warehouse) queryParams.warehouse = warehouse;
	if (deliveryStatus && backendStatus[deliveryStatus])
		queryParams.status = backendStatus[deliveryStatus];

	const { data: boxData, isLoading } = useQuery<{ results: PackingBox[]; count: number }>({
		queryKey: ['reports', 'box-wise', warehouse, deliveryStatus],
		queryFn:  () => api.get('delivery/packing-boxes/', { searchParams: queryParams }).json(),
	});

	const allBoxes = boxData?.results ?? [];

	const boxes = allBoxes.filter(b => {
		if (deliveryStatus && (b.delivery_status ?? b.status) !== deliveryStatus) return false;
		if (!search) return true;
		const q = search.toLowerCase();
		if (b.box_number.toLowerCase().includes(q)) return true;
		return b.items.some(it =>
			(it.product_code ?? '').toLowerCase().includes(q) ||
			(it.product_name ?? '').toLowerCase().includes(q)
		);
	});

	const statusCounts = boxes.reduce((acc, b) => {
		const ds = b.delivery_status ?? b.status;
		acc[ds] = (acc[ds] || 0) + 1;
		return acc;
	}, {} as Record<string, number>);

	const uomTotals = useMemo(() => {
		const map: Record<string, { packed: number; dispatched: number; pending: number; balance: number }> = {};
		for (const box of boxes) {
			for (const it of box.items) {
				const uom = it.uom_code ?? '';
				if (!uom) continue;
				if (!map[uom]) map[uom] = { packed: 0, dispatched: 0, pending: 0, balance: 0 };
				map[uom].packed     += Number(it.quantity);
				map[uom].dispatched += Number(it.dispatched_qty ?? 0);
				map[uom].pending    += Number(it.pending_qty ?? 0);
				map[uom].balance    += Number(it.balance_qty ?? it.quantity);
			}
		}
		return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
	}, [boxes]);

	return (
		<Box>
			{/* Filters */}
			<Stack direction="row" spacing={2} mb={2} flexWrap="wrap" alignItems="center">
				<FormControl size="small" sx={{ minWidth: 160 }}>
					<InputLabel>Warehouse</InputLabel>
					<Select label="Warehouse" value={warehouse} onChange={e => setWarehouse(e.target.value)}>
						<MenuItem value="">All</MenuItem>
						{warehouses?.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
					</Select>
				</FormControl>
				<FormControl size="small" sx={{ minWidth: 180 }}>
					<InputLabel>Delivery Status</InputLabel>
					<Select label="Delivery Status" value={deliveryStatus} onChange={e => setDeliveryStatus(e.target.value)}>
						<MenuItem value="">All Statuses</MenuItem>
						{Object.entries(BOX_DELIVERY_STATUS).map(([k, { label }]) => (
							<MenuItem key={k} value={k}>{label}</MenuItem>
						))}
					</Select>
				</FormControl>
				<TextField
					size="small" placeholder="Search box or product…" value={search}
					onChange={e => setSearch(e.target.value)} sx={{ minWidth: 240 }}
					InputProps={{ startAdornment: (
						<InputAdornment position="start"><FuseSvgIcon size={16}>lucide:search</FuseSvgIcon></InputAdornment>
					)}}
				/>
				<Typography variant="caption" color="text.secondary" sx={{ ml: 'auto !important' }}>
					{boxes.length} box{boxes.length !== 1 ? 'es' : ''}
				</Typography>
			</Stack>

			{/* Clickable status summary chips */}
			{Object.keys(statusCounts).length > 0 && (
				<Stack direction="row" spacing={1} mb={2} flexWrap="wrap">
					{Object.entries(statusCounts).map(([ds, count]) => {
						const { label, color } = BOX_DELIVERY_STATUS[ds] ?? { label: ds, color: 'default' as ChipColor };
						return (
							<Chip key={ds} size="small" color={color}
								label={`${label}: ${count}`}
								variant={deliveryStatus === ds ? 'filled' : 'outlined'}
								onClick={() => setDeliveryStatus(deliveryStatus === ds ? '' : ds)}
								sx={{ cursor: 'pointer' }}
							/>
						);
					})}
				</Stack>
			)}

			{isLoading && <LinearProgress sx={{ mb: 1 }} />}

			{/* UOM totals summary */}
			{uomTotals.length > 0 && (
				<Paper variant="outlined" sx={{ p: 1.5, mb: 2, bgcolor: 'grey.50' }}>
					<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
						UOM Wise Summary
					</Typography>
					<Stack direction="row" spacing={3} flexWrap="wrap">
						{uomTotals.map(([uom, t]) => (
							<Box key={uom} sx={{ minWidth: 140 }}>
								<Typography variant="caption" color="primary.main" fontWeight={600} display="block">{uom}</Typography>
								<Stack direction="row" spacing={1.5}>
									<Box>
										<Typography variant="caption" color="text.secondary" display="block">Packed</Typography>
										<Typography variant="body2" fontWeight={700}>{fmtQty(t.packed)}</Typography>
									</Box>
									<Box>
										<Typography variant="caption" color="info.main" display="block">Dispatched</Typography>
										<Typography variant="body2" fontWeight={700} color="info.main">{fmtQty(t.dispatched)}</Typography>
									</Box>
									{t.pending > 0 && (
										<Box>
											<Typography variant="caption" color="warning.main" display="block">Pending</Typography>
											<Typography variant="body2" fontWeight={700} color="warning.main">{fmtQty(t.pending)}</Typography>
										</Box>
									)}
									<Box>
										<Typography variant="caption" color="success.main" display="block">Balance</Typography>
										<Typography variant="body2" fontWeight={700} color="success.main">{fmtQty(t.balance)}</Typography>
									</Box>
								</Stack>
							</Box>
						))}
					</Stack>
				</Paper>
			)}

			{boxes.length === 0 && !isLoading && (
				<Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
					No packing boxes found.
				</Typography>
			)}

			{/* Box-wise accordion list */}
			<Stack spacing={0.5}>
				{boxes.map(box => {
					const ds = box.delivery_status ?? box.status;
					const { label: dsLabel, color: dsColor } = BOX_DELIVERY_STATUS[ds] ?? { label: ds, color: 'default' as ChipColor };
					const isOpen = expanded === box.id;
					const totalPacked     = box.items.reduce((s, it) => s + Number(it.quantity), 0);
					const totalDispatched = box.items.reduce((s, it) => s + Number(it.dispatched_qty ?? 0), 0);
					const totalPending    = box.items.reduce((s, it) => s + Number(it.pending_qty ?? 0), 0);
					const totalBalance    = box.items.reduce((s, it) => s + Number(it.balance_qty ?? it.quantity), 0);

					return (
						<Accordion key={box.id} expanded={isOpen}
							onChange={() => setExpanded(isOpen ? null : box.id)}
							disableGutters elevation={0}
							sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '8px !important',
								overflow: 'hidden', '&:before': { display: 'none' } }}
						>
							<AccordionSummary expandIcon={<FuseSvgIcon size={16}>lucide:chevron-down</FuseSvgIcon>}
								sx={{ minHeight: 48, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
								<Stack direction="row" spacing={2} alignItems="center" sx={{ flex: 1, mr: 1, flexWrap: 'wrap' }}>
									<Typography fontWeight={700} fontFamily="monospace" sx={{ minWidth: 140 }}>
										{box.box_number}
									</Typography>
									<Chip label={dsLabel} size="small" color={dsColor} />
									<Typography variant="caption" color="text.secondary">{box.warehouse_name}</Typography>
									{box.category_name && (
										<Chip label={box.category_name} size="small" variant="outlined" />
									)}
									<Box sx={{ flex: 1 }} />
									<Stack direction="row" spacing={2} sx={{ mr: 1 }}>
										<Box sx={{ textAlign: 'right' }}>
											<Typography variant="caption" color="text.secondary" display="block">Items</Typography>
											<Typography variant="body2" fontWeight={700}>{box.item_count}</Typography>
										</Box>
										<Box sx={{ textAlign: 'right' }}>
											<Typography variant="caption" color="text.secondary" display="block">Packed</Typography>
											<Typography variant="body2" fontWeight={700}>{fmtQty(totalPacked)}</Typography>
										</Box>
										{totalDispatched > 0 && (
											<Box sx={{ textAlign: 'right' }}>
												<Typography variant="caption" color="info.main" display="block">Dispatched</Typography>
												<Typography variant="body2" fontWeight={700} color="info.main">{fmtQty(totalDispatched)}</Typography>
											</Box>
										)}
										{totalPending > 0 && (
											<Box sx={{ textAlign: 'right' }}>
												<Typography variant="caption" color="warning.main" display="block">Pending</Typography>
												<Typography variant="body2" fontWeight={700} color="warning.main">{fmtQty(totalPending)}</Typography>
											</Box>
										)}
										<Box sx={{ textAlign: 'right' }}>
											<Typography variant="caption" color="success.main" display="block">Balance</Typography>
											<Typography variant="body2" fontWeight={700}
												color={totalBalance <= 0 ? 'text.disabled' : 'success.main'}>
												{fmtQty(totalBalance)}
											</Typography>
										</Box>
									</Stack>
								</Stack>
							</AccordionSummary>
							<AccordionDetails sx={{ p: 0, borderTop: '1px solid', borderColor: 'divider' }}>
								<Table size="small">
									<TableHead>
										<TableRow sx={{ bgcolor: 'grey.50' }}>
											<TableCell sx={{ fontWeight: 700, width: 120 }}>Code</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Packed</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Dispatched</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Pending</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Balance</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 60 }}>UOM</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{box.items.length === 0 ? (
											<TableRow>
												<TableCell colSpan={7}>
													<Typography variant="caption" color="text.secondary">No items.</Typography>
												</TableCell>
											</TableRow>
										) : box.items.map((it, i) => {
											const packed     = Number(it.quantity);
											const dispatched = Number(it.dispatched_qty ?? 0);
											const pending    = Number(it.pending_qty ?? 0);
											const balance    = Number(it.balance_qty ?? packed);
											const pctD = packed > 0 ? Math.round((dispatched / packed) * 100) : 0;
											const pctP = packed > 0 ? Math.round((pending    / packed) * 100) : 0;
											const pctB = packed > 0 ? Math.round((balance    / packed) * 100) : 0;
											return (
												<TableRow key={i} sx={{ bgcolor: i % 2 === 1 ? 'action.hover' : undefined }}>
													<TableCell>
														<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
															{it.product_code}
														</Typography>
													</TableCell>
													<TableCell>
														<Typography variant="caption">{it.product_name}</Typography>
														{packed > 0 && (
															<Box sx={{ display: 'flex', height: 4, borderRadius: 2, overflow: 'hidden',
																mt: 0.3, bgcolor: 'action.hover', maxWidth: 160 }}>
																{pctD > 0 && <Box sx={{ width: `${pctD}%`, bgcolor: 'info.main' }} />}
																{pctP > 0 && <Box sx={{ width: `${pctP}%`, bgcolor: 'warning.main' }} />}
																{pctB > 0 && <Box sx={{ width: `${pctB}%`, bgcolor: balance <= 0 ? 'action.disabled' : 'success.light' }} />}
															</Box>
														)}
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace">{fmtQty(packed)}</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace"
															color={dispatched > 0 ? 'info.main' : 'text.disabled'}>
															{fmtQty(dispatched)}
														</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace"
															color={pending > 0 ? 'warning.main' : 'text.disabled'}>
															{fmtQty(pending)}
														</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace" fontWeight={700}
															color={balance <= 0 ? 'text.disabled' : balance < packed ? 'warning.main' : 'success.main'}>
															{fmtQty(balance)}
														</Typography>
													</TableCell>
													<TableCell>
														<Typography variant="caption" color="text.secondary">{it.uom_code}</Typography>
													</TableCell>
												</TableRow>
											);
										})}
									</TableBody>
								</Table>
							</AccordionDetails>
						</Accordion>
					);
				})}
			</Stack>
		</Box>
	);
}

// ── Main Reports Hub ─────────────────────────────────────────
const TABS = [
	{ label: 'Aging',            icon: 'lucide:clock',          component: <AgingTab /> },
	{ label: 'Dept Stock',       icon: 'lucide:layers',         component: <DeptStockTab /> },
	{ label: 'Warehouse Stock',  icon: 'lucide:warehouse',      component: <WhStockTab /> },
	{ label: 'Packing Stock',    icon: 'lucide:package',        component: <PackingStockTab /> },
	{ label: 'Box Wise',         icon: 'lucide:box',            component: <BoxWiseTab /> },
	{ label: 'GRN Register',     icon: 'lucide:file-text',      component: <GRNRegisterTab /> },
	{ label: 'Stock Ledger',     icon: 'lucide:book-open',      component: <StockLedgerTab /> },
	{ label: 'Dead Stock',       icon: 'lucide:triangle-alert', component: <DeadStockTab /> },
];

export default function InventoryReportsView() {
	const [tab, setTab] = useState(0);

	return (
		<Box sx={{ p: 3 }}>
			<Typography variant="h5" fontWeight={600} mb={2}>Inventory Reports</Typography>
			<Paper>
				<Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
					{TABS.map((t, i) => (
						<Tab key={i} label={t.label} icon={<FuseSvgIcon size={16}>{t.icon}</FuseSvgIcon>} iconPosition="start" />
					))}
				</Tabs>
				<Divider />
				<Box sx={{ p: 2 }}>{TABS[tab].component}</Box>
			</Paper>
		</Box>
	);
}
