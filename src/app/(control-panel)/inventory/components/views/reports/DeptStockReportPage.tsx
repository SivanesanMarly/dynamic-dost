// inventory/components/views/reports/DeptStockReportPage.tsx
import { useMemo, useState } from 'react';
import {
	Box, FormControl, InputLabel, LinearProgress,
	MenuItem, Select, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	useDepartmentStockReport, useWarehousesMinimal, useDepartmentsMinimal
} from '../../../api/hooks/useInventory';
import { groupByUom, ItemFilter, UomTotalsSummary, ReportShell } from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

export default function DeptStockReportPage() {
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

	const uomTotals = useMemo(
		() => groupByUom((data as unknown[]) ?? [], 'total_qty', 'uom__code'),
		[data]
	);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'warehouse__name', header: 'Warehouse', size: 160 },
		{ accessorKey: 'department__name', header: 'Department', size: 160 },
		{
			accessorKey: 'department__code', header: 'Dept Code', size: 110,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'product__name', header: 'Product', size: 220 },
		{
			accessorKey: 'product__product_code', header: 'Code', size: 120,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace">{cell.getValue<string>()}</Typography>
		},
		{
			accessorKey: 'total_qty', header: 'Stock Qty', size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['total_qty']} ${r['uom__code']}`;
			}
		},
		{
			accessorKey: 'packing_qty', header: 'Packed Qty', size: 135,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['packing_qty']} ${r['uom__code']}`;
			}
		},
		{
			accessorKey: 'reserved_qty', header: 'Reserved', size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="body2"
						color={Number(cell.getValue<string>()) > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'unpacked_qty', header: 'Available Qty', size: 140,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['unpacked_qty']} ${r['uom__code']}`;
			}
		}
	];

	return (
		<ReportShell
			icon="lucide:layers"
			title="Dept Stock Report"
			subtitle="Department-wise stock with packed, reserved and available quantities"
			kpis={
				uomTotals.length > 0
					? uomTotals.slice(0, 4).map(t => ({ label: `Total ${t.uom}`, value: t.total.toLocaleString('en-IN', { maximumFractionDigits: 3 }) }))
					: undefined
			}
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
						<Select label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
							<MenuItem value="">All</MenuItem>
							{departments?.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
						</Select>
					</FormControl>
					<ItemFilter value={product} onChange={setProduct}
						onTypeChange={setProductType} onCategoryChange={setProductCategory} />
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 2 }} />}
			<UomTotalsSummary totals={uomTotals} />
			<Box sx={{ mt: 2 }}>
				<InventoryDataTable
					data={(data as object[]) ?? []}
					rowCount={(data as unknown[])?.length ?? 0}
					columns={columns}
				/>
			</Box>
		</ReportShell>
	);
}