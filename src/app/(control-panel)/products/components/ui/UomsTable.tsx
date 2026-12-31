// src/app/(control-panel)/products/components/ui/UomsTable.tsx
import { useMemo } from 'react';
import { type MRT_ColumnDef, MRT_RowData, MaterialReactTableProps } from 'material-react-table';
import { Box, Chip, ListItemIcon, MenuItem, Stack, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import { enqueueSnackbar } from 'notistack';
import DataTable from 'src/components/data-table/DataTable';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useUomsPage } from '../../api/hooks/useUoms';
import { useDeleteUom } from '../../api/hooks/useDeleteUom';
import { UnitOfMeasure } from '../../api/types';
import { findStandardUomMeta } from '../forms/UomForm';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.uoms;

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

function UomsTable() {
	const navigate = useNavigate();
	const { mutate: deleteUom } = useDeleteUom();

	const {
		filters: f, debounced, setFilter,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({ search: '' });

	const { data, isLoading, refetch, isFetching } = useUomsPage(
		pageIndex, pageSize, debounced.search || undefined
	);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const weightBased = rows.filter((r) => r.is_weight_based).length;

	const openUom = (id: number) => navigate(`/apps/products/units-of-measure/${id}`);

	const columns = useMemo<MRT_ColumnDef<UnitOfMeasure>[]>(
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
				header: 'Unit',
				size: 320,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.code || row.original.name} color={accent.solid} />
						<Box sx={{ minWidth: 0 }}>
							<Typography
								component={Link}
								to={`/apps/products/units-of-measure/${row.original.id}`}
								noWrap
								sx={{
									fontSize: 13.5, fontWeight: 600, color: 'text.primary',
									textDecoration: 'none', display: 'block',
									'&:hover': { color: accent.solid, textDecoration: 'underline' }
								}}
							>
								{row.original.name}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								Code: <span className="font-mono">{row.original.code}</span>
							</Typography>
						</Box>
					</Box>
				)
			},
			{
				accessorKey: 'is_weight_based',
				header: 'Weight based',
				size: 160,
				Cell: ({ row }) => (
					<Box
						sx={{
							display: 'inline-flex', alignItems: 'center', gap: 0.75,
							px: 1.1, height: 24, borderRadius: 999,
							fontSize: 12, fontWeight: 600,
							color: row.original.is_weight_based ? 'success.main' : 'text.secondary',
							bgcolor: row.original.is_weight_based ? 'rgba(34,197,94,0.12)' : 'action.hover',
							whiteSpace: 'nowrap'
						}}
					>
						<FuseSvgIcon size={12}>
							{row.original.is_weight_based ? 'lucide:circle-check' : 'lucide:circle-minus'}
						</FuseSvgIcon>
						{row.original.is_weight_based ? 'Weight based' : 'Count based'}
					</Box>
				)
			},
			{
				id: 'auto_conversions',
				header: 'Auto Conversions',
				size: 320,
				enableSorting: false,
				Cell: ({ row }) => {
					const meta = findStandardUomMeta(row.original.code);
					if (!meta) {
						return (
							<Typography variant="caption" color="text.disabled">
								Custom unit
							</Typography>
						);
					}
					return (
						<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap alignItems="center">
							<Chip
								size="small"
								color="primary"
								variant="outlined"
								label={meta.family}
								sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }}
							/>
							{meta.conversions.slice(0, 2).map((c) => (
								<Chip
									key={c.targetCode}
									size="small"
									label={c.formula}
									sx={{ height: 20, fontSize: 10.5 }}
								/>
							))}
						</Stack>
					);
				}
			}
		],
		[pageIndex, pageSize]
	);

	return (
		<AdminListLayout
			accent={accent}
			title="All units"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search UOMs"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:ruler"
			emptyTitle={f.search ? 'No units match your search' : 'No units yet'}
			emptyHint={f.search ? 'Try a different name or code.' : 'Add the units you use, e.g. KG, PCS, LTR.'}
			emptyAction={
				!f.search && (
					<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/products/units-of-measure/new">
						Create UOM
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile icon="lucide:ruler" label="Total units" value={totalCount.toLocaleString()} color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:scale" label="Weight based" hint="On this page" value={weightBased.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:list-ordered" label="Count based" hint="On this page" value={(rows.length - weightBased).toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			pagination={{
				pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex,
				onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
			}}
			desktop={
				<AdminDataTable<UnitOfMeasure>
					data={rows}
					columns={columns}
					state={{ isLoading }}
					onRowClick={(r) => openUom(r.id)}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="edit" onClick={() => { openUom(row.original.id); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
							Edit unit
						</MenuItem>,
						<MenuItem
							key="delete"
							sx={{ color: 'error.main' }}
							onClick={() => {
								deleteUom(row.original.id, {
									onSuccess: () => enqueueSnackbar('Unit deleted', { variant: 'success' }),
									onError: () => enqueueSnackbar('Could not delete. It may be in use.', { variant: 'error' })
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
					{rows.map((r) => (
						<MobileListItem
							key={r.id}
							leading={<TileAvatar label={r.code || r.name} color={accent.solid} size={40} />}
							onClick={() => openUom(r.id)}
							ariaLabel={`Edit ${r.name}`}
						>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{r.name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.75 }}>
								Code: <span className="font-mono">{r.code}</span>
							</Typography>
							<Box
								sx={{
									display: 'inline-flex', alignItems: 'center', gap: 0.75,
									px: 1.1, height: 22, borderRadius: 999,
									fontSize: 11.5, fontWeight: 600,
									color: r.is_weight_based ? 'success.main' : 'text.secondary',
									bgcolor: r.is_weight_based ? 'rgba(34,197,94,0.12)' : 'action.hover'
								}}
							>
								<FuseSvgIcon size={11}>
									{r.is_weight_based ? 'lucide:circle-check' : 'lucide:circle-minus'}
								</FuseSvgIcon>
								{r.is_weight_based ? 'Weight based' : 'Count based'}
							</Box>
						</MobileListItem>
					))}
				</>
			}
		/>
	);
}

export default UomsTable;