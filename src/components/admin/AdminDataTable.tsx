// src/components/admin/AdminDataTable.tsx
// One shared MRT wrapper for the admin list pages (customers, suppliers, rates, sales orders,
// proforma invoices). Replaces the per-page copies that each scrolled differently.
// Scroll behaviour lives in adminScrollTableProps (see adminTableProps.ts).
import type { MRT_RowData, MaterialReactTableProps } from 'material-react-table';
import DataTable from 'src/components/data-table/DataTable';
import { adminScrollTableProps } from './adminTableProps';

export type AdminDataTableProps<TData extends MRT_RowData> = MaterialReactTableProps<TData> & {
	onRowClick?: (row: TData) => void;
	/** Minimum width of the <table>; below this the table container scrolls sideways. */
	minTableWidth?: number;
};

export function AdminDataTable<TData extends MRT_RowData>({
	onRowClick,
	minTableWidth = 900,
	...props
}: AdminDataTableProps<TData>) {
	return (
		<DataTable<TData>
			enableGlobalFilter={false}
			enableRowSelection={false}
			enableTopToolbar={false}
			enableBottomToolbar={false}
			enablePagination={false}
			enableColumnOrdering={false}
			enableGrouping={false}
			enableColumnPinning={false}
			enableColumnActions={false}
			{...(adminScrollTableProps(minTableWidth) as any)}
			muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
			muiTableBodyRowProps={({ row }) => ({
				onClick: onRowClick ? () => onRowClick(row.original) : undefined,
				sx: {
					cursor: onRowClick ? 'pointer' : 'default',
					transition: 'background-color 150ms ease',
					'&:hover td': { bgcolor: 'action.hover' }
				}
			})}
			displayColumnDefOptions={{
				'mrt-row-actions': {
					header: '',
					size: 64,
					muiTableHeadCellProps: { align: 'right' },
					muiTableBodyCellProps: { align: 'right' }
				}
			}}
			{...props}
		/>
	);
}

export default AdminDataTable;
