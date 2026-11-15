// src/app/(control-panel)/products/components/ui/CategoriesTable.tsx
import { useMemo } from 'react';
import { type MRT_ColumnDef, MRT_RowData, MaterialReactTableProps } from 'material-react-table';
import { Box, Chip, ListItemIcon, MenuItem, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import { enqueueSnackbar } from 'notistack';
import DataTable from 'src/components/data-table/DataTable';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useCategoriesPage } from '../../api/hooks/useCategories';
import { useDeleteCategory } from '../../api/hooks/useDeleteCategory';
import { Category } from '../../api/types';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.categories;

type AdminDataTableProps<TData extends MRT_RowData> = MaterialReactTableProps<TData> & {
	onRowClick?: (row: TData) => void;
};

function AdminDataTable<TData extends MRT_RowData>({ onRowClick, ...props }: AdminDataTableProps<TData>) {
	return (
		<DataTable<TData>
			enableGlobalFilter={false} enableRowSelection={false} enableTopToolbar={false}
			enableBottomToolbar={false} enablePagination={false} enableColumnOrdering={false}
			enableGrouping={false} enableColumnPinning={false} enableColumnActions={false}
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
				'mrt-row-actions': { header: '', size: 64, muiTableHeadCellProps: { align: 'right' }, muiTableBodyCellProps: { align: 'right' } }
			}}
			{...props}
		/>
	);
}

function CategoriesTable() {
	const navigate = useNavigate();
	const { mutate: deleteCategory } = useDeleteCategory();

	const {
		filters: f, debounced, setFilter,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({ search: '' });

	const { data, isLoading, refetch, isFetching } = useCategoriesPage(
		pageIndex, pageSize, debounced.search || undefined
	);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const rootCount = rows.filter((r) => !r.parent).length;

	const openCategory = (id: number) => navigate(`/apps/products/categories/${id}`);

	const columns = useMemo<MRT_ColumnDef<Category>[]>(
		() => [
			{
				header: '#', id: 'index',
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
				header: 'Category',
				size: 340,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.name} color={accent.solid} icon="lucide:layers" />
						<Box sx={{ minWidth: 0 }}>
							<Typography
								component={Link}
								to={`/apps/products/categories/${row.original.id}`}
								noWrap
								sx={{
									fontSize: 13.5, fontWeight: 600, color: 'text.primary',
									textDecoration: 'none', display: 'block',
									'&:hover': { color: accent.solid, textDecoration: 'underline' }
								}}
							>
								{row.original.name}
							</Typography>
							{row.original.prefix && (
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
									Prefix: <span className="font-mono">{row.original.prefix}</span>
								</Typography>
							)}
						</Box>
					</Box>
				)
			},
			{
				id: 'parent',
				header: 'Parent category',
				size: 260,
				Cell: ({ row }) =>
					row.original.parent_name ? (
						<Chip
							label={row.original.parent_name}
							size="small"
							sx={{
								height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
								bgcolor: accent.tint, color: accent.solid,
								'& .MuiChip-label': { px: 1 }
							}}
						/>
					) : (
						<Typography variant="caption" color="text.disabled">Root category</Typography>
					)
			}
		],
		[pageIndex, pageSize]
	);

	return (
		<AdminListLayout
			accent={accent}
			title="All categories"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search categories"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:layers"
			emptyTitle={f.search ? 'No categories match your search' : 'No categories yet'}
			emptyHint={f.search ? 'Try a different name.' : 'Create categories to group your items.'}
			emptyAction={
				!f.search && (
					<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/products/categories/new">
						Create category
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile icon="lucide:layers" label="Total categories" value={totalCount.toLocaleString()} color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:house" label="Root categories" hint="On this page" value={rootCount.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:corner-down-right" label="Sub categories" hint="On this page" value={(rows.length - rootCount).toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			pagination={{
				pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex,
				onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
			}}
			desktop={
				<AdminDataTable<Category>
					data={rows}
					columns={columns}
					state={{ isLoading }}
					onRowClick={(r) => openCategory(r.id)}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="edit" onClick={() => { openCategory(row.original.id); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
							Edit category
						</MenuItem>,
						<MenuItem
							key="delete"
							sx={{ color: 'error.main' }}
							onClick={() => {
								deleteCategory(row.original.id, {
									onSuccess: () => enqueueSnackbar('Category deleted', { variant: 'success' }),
									onError: () => enqueueSnackbar('Could not delete. It may still have items.', { variant: 'error' })
								});
								closeMenu();
							}}
						>
							<ListItemIcon sx={{ color: 'inherit' }}>
								<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
							</ListItemIcon>
							Delete
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{rows.map((c) => (
						<MobileListItem
							key={c.id}
							leading={<TileAvatar label={c.name} color={accent.solid} size={40} icon="lucide:layers" />}
							onClick={() => openCategory(c.id)}
							ariaLabel={`Edit ${c.name}`}
						>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{c.name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{c.prefix ? `Prefix: ${c.prefix}` : 'No prefix'}
							</Typography>
							{c.parent_name ? (
								<Chip
									label={`Parent: ${c.parent_name}`}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }}
								/>
							) : (
								<Chip
									label="Root category"
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary' }}
								/>
							)}
						</MobileListItem>
					))}
				</>
			}
		/>
	);
}

export default CategoriesTable;