// inventory/components/views/reports/GRNRegisterPage.tsx
import { useMemo, useState } from 'react';
import {
	Box, FormControl, InputLabel, LinearProgress,
	MenuItem, Select, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	useGRNRegister, useWarehousesMinimal, useDepartmentsMinimal
} from '../../../api/hooks/useInventory';
import { groupByUom, ItemFilter, UomTotalsSummary, ReportShell } from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

export default function GRNRegisterPage() {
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
		page_size: String(pageSize)
	};
	if (dateFrom) params.date_from = dateFrom;
	if (dateTo) params.date_to = dateTo;
	if (warehouse) params.warehouse = warehouse;
	if (department) params.department = department;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;

	const { data, isLoading } = useGRNRegister(params);
	const uomTotals = useMemo(
		() => groupByUom(data?.results ?? [], 'qty', 'uom_code'),
		[data?.results]
	);

	const columns: MRT_ColumnDef<object>[] = [
		{
			accessorKey: 'grn_number', header: 'GRN No', size: 140,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'entry_date', header: 'Date', size: 110 },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 200 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 150 },
		{ accessorKey: 'department_name', header: 'Department', size: 150 },
		{ accessorKey: 'product_name', header: 'Product', size: 220 },
		{
			accessorKey: 'qty', header: 'Qty', size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['qty']} ${r['uom_code']}`;
			}
		},
		{ accessorKey: 'net_weight', header: 'Net Wt', size: 100 },
		{ accessorKey: 'grn_price', header: 'Price', size: 110 },
		{ accessorKey: 'total_value', header: 'Value', size: 120 }
	];

	return (
		<ReportShell
			icon="lucide:file-text"
			title="GRN Register"
			subtitle="Goods Receipt Note register with quantities and values"
			kpis={[
				{ label: 'Total GRNs', value: data?.count ?? 0 },
				...uomTotals.slice(0, 3).map(t => ({
					label: `Total ${t.uom}`,
					value: t.total.toLocaleString('en-IN', { maximumFractionDigits: 3 })
				}))
			]}
			filters={
				<>
					<TextField label="Date From" type="date" size="small" value={dateFrom}
						onChange={(e) => { setDateFrom(e.target.value); resetPage(); }}
						InputLabelProps={{ shrink: true }} sx={{ width: 160 }} />
					<TextField label="Date To" type="date" size="small" value={dateTo}
						onChange={(e) => { setDateTo(e.target.value); resetPage(); }}
						InputLabelProps={{ shrink: true }} sx={{ width: 160 }} />
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select label="Warehouse" value={warehouse}
							onChange={(e) => { setWarehouse(e.target.value); setDepartment(''); resetPage(); }}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Department</InputLabel>
						<Select label="Department" value={department}
							onChange={(e) => { setDepartment(e.target.value); resetPage(); }}>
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
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 2 }} />}
			<UomTotalsSummary totals={uomTotals} />
			<Box sx={{ mt: 2 }}>
				<InventoryDataTable
					data={(data?.results ?? []) as object[]}
					rowCount={data?.count ?? 0}
					columns={columns}
					state={{ isLoading, pagination: { pageIndex: page, pageSize } }}
					manualPagination
					onPaginationChange={(updater) => {
						const next = typeof updater === 'function' ? updater({ pageIndex: page, pageSize }) : updater;
						setPage(next.pageIndex); setPageSize(next.pageSize);
					}}
				/>
			</Box>
		</ReportShell>
	);
}