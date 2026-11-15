// inventory/components/views/reports/AgingReportPage.tsx
import { useMemo, useState } from 'react';
import {
	Box, Chip, FormControl, InputLabel, LinearProgress,
	MenuItem, Select, Stack, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	useAgingReport, useWarehousesMinimal, useDepartmentsMinimal
} from '../../../api/hooks/useInventory';
import type { GRNEntry } from '../../../api/types';
import {
	AGING_COLORS, AGING_LABELS, groupByUom, fmtCurrency,
	ItemFilter, UomTotalsSummary, ReportShell
} from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

export default function AgingReportPage() {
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
	const resetPage = () => setPage(0);

	const columns: MRT_ColumnDef<GRNEntry>[] = [
		{
			accessorKey: 'grn_number', header: 'GRN', size: 130,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'entry_date', header: 'Date', size: 110 },
		{ accessorKey: 'age_days', header: 'Age (days)', size: 100 },
		{
			accessorKey: 'bucket', header: 'Bucket', size: 120,
			Cell: ({ cell }) => (
				<Chip
					label={AGING_LABELS[cell.getValue<string>()] ?? cell.getValue<string>()}
					size="small"
					sx={{ backgroundColor: AGING_COLORS[cell.getValue<string>()], color: '#fff' }}
				/>
			)
		},
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 150 },
		{ accessorKey: 'department_name', header: 'Department', size: 150 },
		{ accessorKey: 'product_name', header: 'Product', size: 220 },
		{
			accessorKey: 'qty', header: 'Qty', size: 130,
			Cell: ({ row }) => `${(row.original as GRNEntry).qty} ${(row.original as GRNEntry).uom_code}`
		},
		{
			accessorKey: 'grn_price', header: 'Price', size: 110,
			Cell: ({ cell }) => fmtCurrency(cell.getValue<string | null>())
		},
		{
			accessorKey: 'total_value', header: 'Value', size: 120,
			Cell: ({ cell }) => fmtCurrency(cell.getValue<string | null>())
		}
	];

	return (
		<ReportShell
			icon="lucide:clock"
			title="Aging Report"
			subtitle="GRN-wise stock aging buckets with per-UOM totals"
			kpis={
				summary
					? Object.entries(AGING_LABELS).map(([key, label]) => ({
							label,
							value: summary[key as keyof typeof summary],
							color: AGING_COLORS[key]
						}))
					: []
			}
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
					columns={columns as MRT_ColumnDef<object>[]}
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