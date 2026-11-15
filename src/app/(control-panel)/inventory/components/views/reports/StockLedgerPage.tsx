// inventory/components/views/reports/StockLedgerPage.tsx
import { useState } from 'react';
import {
	Box, FormControl, InputLabel, LinearProgress, MenuItem,
	Paper, Select, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	useStockLedgerReport, useWarehousesMinimal, useDepartmentsMinimal
} from '../../../api/hooks/useInventory';
import { ItemFilter, LedgerUomTotals, ReportShell } from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

export default function StockLedgerPage() {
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
		{ accessorKey: 'transaction_date', header: 'Date', size: 110 },
		{ accessorKey: 'transaction_type', header: 'Type', size: 130 },
		{ accessorKey: 'reference', header: 'Reference', size: 170 },
		{ accessorKey: 'warehouse', header: 'Warehouse', size: 150 },
		{ accessorKey: 'department', header: 'Department', size: 150 },
		{
			accessorKey: 'quantity_in', header: 'IN', size: 110,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="caption" fontFamily="monospace" color="success.main" fontWeight={600}>
						{r['quantity_in']} {r['uom_code'] ?? r['uom']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'quantity_out', header: 'OUT', size: 110,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="caption" fontFamily="monospace" color="error.main" fontWeight={600}>
						{r['quantity_out']} {r['uom_code'] ?? r['uom']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'balance', header: 'Balance', size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
						{r['balance']} {r['uom_code'] ?? r['uom']}
					</Typography>
				);
			}
		}
	];

	return (
		<ReportShell
			icon="lucide:book-open"
			title="Stock Ledger"
			subtitle="Transaction ledger with IN / OUT / Balance"
			kpis={data ? [
				{ label: 'Closing Balance', value: data.closing_balance },
				{ label: 'Rows', value: data.rows?.length ?? 0 }
			] : undefined}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select label="Warehouse" value={warehouse}
							onChange={(e) => { setWarehouse(e.target.value); setDepartment(''); }}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Department</InputLabel>
						<Select label="Department" value={department}
							onChange={(e) => setDepartment(e.target.value)}>
							<MenuItem value="">All</MenuItem>
							{departments?.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
						</Select>
					</FormControl>
					<TextField label="Date From" type="date" size="small" value={dateFrom}
						onChange={(e) => setDateFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
					<TextField label="Date To" type="date" size="small" value={dateTo}
						onChange={(e) => setDateTo(e.target.value)} InputLabelProps={{ shrink: true }} />
					<ItemFilter value={product} onChange={setProduct}
						onTypeChange={setProductType} onCategoryChange={setProductCategory} />
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 2 }} />}
			<LedgerUomTotals rows={(data?.rows as unknown[]) ?? []} />
			<Box sx={{ mt: 2 }}>
				<InventoryDataTable
					data={(data?.rows as object[]) ?? []}
					rowCount={data?.rows?.length ?? 0}
					columns={columns}
				/>
			</Box>
		</ReportShell>
	);
}