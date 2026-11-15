// src/app/(control-panel)/products/components/ui/ProductsTable.tsx
import { useMemo } from 'react';
import { type MRT_ColumnDef, MRT_RowData, MaterialReactTableProps } from 'material-react-table';
import {
	Box, Chip, IconButton, ListItemIcon, MenuItem, Stack, Tooltip, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import DataTable from 'src/components/data-table/DataTable';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useProductsPage } from '../../api/hooks/useProducts';
import { Product } from '../../api/types';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.products;

/* -------- Admin DataTable wrapper (same as Users/Roles/Companies) -------- */
type AdminDataTableProps<TData extends MRT_RowData> = MaterialReactTableProps<TData> & {
	onRowClick?: (row: TData) => void;
};

function AdminDataTable<TData extends MRT_RowData>({ onRowClick, ...props }: AdminDataTableProps<TData>) {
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
			muiTableContainerProps={{ sx: { flex: '0 1 auto', minHeight: 0, overflow: 'auto' } }}
			muiTablePaperProps={{
				elevation: 0, square: true,
				sx: {
					boxShadow: 'none', bgcolor: 'transparent',
					display: 'flex', flexDirection: 'column',
					minWidth: 0, maxWidth: '100%', maxHeight: '100%'
				}
			}}
			muiTableHeadCellProps={{
				sx: {
					fontSize: 12, fontWeight: 700, color: 'text.secondary',
					backgroundColor: 'background.paper',
					backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
					position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
				}
			}}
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
					header: '', size: 64,
					muiTableHeadCellProps: { align: 'right' },
					muiTableBodyCellProps: { align: 'right' }
				}
			}}
			{...props}
		/>
	);
}

/* ---------------------------- PAGE ---------------------------- */
function ProductsTable() {
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:products.edit']);
	const navigate = useNavigate();

	const {
		filters: f, debounced, setFilter,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({ search: '' });

	const { data, isLoading, refetch, isFetching } = useProductsPage(
		pageIndex, pageSize, debounced.search || undefined
	);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;

	const openProduct = (id: number) => navigate(`/apps/products/list/${id}`);

	const columns = useMemo<MRT_ColumnDef<Product>[]>(
		() => [
			{
				header: '#',
				id: 'index',
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
						{pageIndex * pageSize + row.index + 1}
					</Typography>
				),
				enableSorting: false, size: 56,
				muiTableHeadCellProps: { align: 'center' },
				muiTableBodyCellProps: { align: 'center' }
			},
			{
				accessorKey: 'name',
				header: 'Item',
				size: 300,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar
							label={row.original.name}
							color={accent.solid}
							icon="lucide:package"
						/>
						<Box sx={{ minWidth: 0 }}>
							<Typography
								{...(canEdit ? { component: Link, to: `/apps/products/list/${row.original.id}` } : {})}
								noWrap
								sx={{
									fontSize: 13.5, fontWeight: 600, color: 'text.primary',
									textDecoration: 'none', display: 'block',
									...(canEdit && { '&:hover': { color: accent.solid, textDecoration: 'underline' } })
								}}
							>
								{row.original.name}
							</Typography>
							{row.original.product_code && (
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
									Code: {row.original.product_code}
								</Typography>
							)}
						</Box>
					</Box>
				)
			},
			{
				accessorKey: 'category',
				header: 'Category',
				size: 200,
				Cell: ({ row }) =>
					row.original.category_detail?.name ? (
						<Chip
							label={row.original.category_detail.name}
							size="small"
							sx={{
								height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
								bgcolor: 'action.hover', color: 'text.secondary',
								'& .MuiChip-label': { px: 1 }
							}}
						/>
					) : (
						<Typography variant="caption" color="text.disabled">—</Typography>
					)
			},
			{
				accessorKey: 'product_type_display',
				header: 'Type',
				size: 140,
				Cell: ({ row }) => (
					<Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
						{row.original.product_type_display || '—'}
					</Typography>
				)
			},
			{
				accessorKey: 'selling_price',
				header: 'Selling price',
				size: 130,
				Cell: ({ row }) => (
					<Typography sx={{ fontSize: 13, fontWeight: 600 }}>
						₹{Number(row.original.selling_price || 0).toLocaleString()}
					</Typography>
				)
			},
			{
				id: 'uom_conversions',
				header: 'UOM / weight',
				enableSorting: false,
				size: 280,
				Cell: ({ row }) => {
					const conversions = row.original.uom_conversions;
					if (!conversions?.length) {
						return <Typography variant="caption" color="text.disabled">—</Typography>;
					}
					return (
						<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
							{conversions.slice(0, 3).map((uom) => (
								<Tooltip
									key={uom.id}
									title={`${uom.uom_name}: 1 ${uom.uom_code} = ${parseFloat(uom.weight_grams).toLocaleString()} g`}
								>
									<Chip
										label={`${uom.uom_code} · ${parseFloat(uom.weight_grams).toLocaleString()}g`}
										size="small"
										color={uom.is_primary ? 'warning' : 'default'}
										variant={uom.is_primary ? 'filled' : 'outlined'}
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
									/>
								</Tooltip>
							))}
							{conversions.length > 3 && (
								<Chip
									label={`+${conversions.length - 3}`}
									size="small"
									sx={{
										height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
										bgcolor: accent.tint, color: accent.solid
									}}
								/>
							)}
						</Stack>
					);
				}
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	return (
		<AdminListLayout
			accent={accent}
			title="All items"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search items by name or code"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:package"
			emptyTitle={f.search ? 'No items match your search' : 'No items yet'}
			emptyHint={
				f.search
					? 'Try a different name or item code.'
					: 'Add your first item to start tracking stock, pricing and UOM conversions.'
			}
			emptyAction={
				!f.search && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/products/list/new"
					>
						Create item
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile
						icon="lucide:package"
						label="Total items"
						value={totalCount.toLocaleString()}
						color={accent.solid}
						tint={accent.tint}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:layers"
						label="Categories used"
						hint="On this page"
						value={new Set(rows.map((r) => r.category)).size.toLocaleString()}
						color="#06b6d4"
						tint="rgba(6,182,212,0.12)"
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:tag"
						label="Avg. selling price"
						hint="On this page"
						value={
							rows.length
								? `₹${Math.round(
										rows.reduce((s, r) => s + Number(r.selling_price || 0), 0) / rows.length
									).toLocaleString()}`
								: '—'
						}
						color="#f59e0b"
						tint="rgba(245,158,11,0.14)"
						isLoading={isLoading}
					/>
				</>
			}
			pagination={{
				pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex,
				onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
			}}
			desktop={
				<AdminDataTable<Product>
					data={rows}
					columns={columns}
					state={{ isLoading }}
					onRowClick={canEdit ? (p) => openProduct(p.id) : undefined}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem
							key="edit"
							disabled={!canEdit}
							onClick={() => { openProduct(row.original.id); closeMenu(); }}
						>
							<ListItemIcon>
								<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
							</ListItemIcon>
							Edit item
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{rows.map((p) => (
						<MobileListItem
							key={p.id}
							leading={<TileAvatar label={p.name} color={accent.solid} size={40} icon="lucide:package" />}
							onClick={canEdit ? () => openProduct(p.id) : undefined}
							ariaLabel={`Edit ${p.name}`}
						>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
								{p.name}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{p.product_code || '—'} · {p.category_detail?.name || 'No category'}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip
									label={`₹${Number(p.selling_price || 0).toLocaleString()}`}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }}
								/>
								{p.uom_conversions?.slice(0, 1).map((u) => (
									<Chip
										key={u.id}
										label={`${u.uom_code} · ${parseFloat(u.weight_grams).toLocaleString()}g`}
										size="small"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary' }}
									/>
								))}
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);
}

export default ProductsTable;