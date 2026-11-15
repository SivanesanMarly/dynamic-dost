import { useMemo } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import { Box, Chip, ListItemIcon, MenuItem, Stack, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useSuppliersPage } from '../../api/hooks/useSuppliers';
import { Supplier } from '../../api/types';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar,
	StatusBadge
} from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.suppliers;

function SuppliersTable() {
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:suppliers.edit']);
	const navigate = useNavigate();

	const {
		filters: f, debounced, setFilter,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({ search: '' });

	const { data, isLoading, refetch, isFetching } = useSuppliersPage(
		pageIndex, pageSize, debounced.search || undefined
	);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const activeCount = rows.filter((r) => r.status === 'active').length;

	const openSupplier = (id: number) => navigate(`/apps/suppliers/list/${id}`);

	const columns = useMemo<MRT_ColumnDef<Supplier>[]>(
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
				header: 'Supplier',
				size: 280,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar
							label={row.original.name}
							color={accent.solid}
							icon="lucide:users"
						/>
						<Box sx={{ minWidth: 0 }}>
							<Typography
								{...(canEdit ? { component: Link, to: `/apps/suppliers/list/${row.original.id}` } : {})}
								noWrap
								sx={{
									fontSize: 13.5, fontWeight: 600, color: 'text.primary',
									textDecoration: 'none', display: 'block',
									...(canEdit && { '&:hover': { color: accent.solid, textDecoration: 'underline' } })
								}}
							>
								{row.original.name}
							</Typography>
							{row.original.supplier_code && (
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
									Code: {row.original.supplier_code}
								</Typography>
							)}
						</Box>
					</Box>
				)
			},
			{
				accessorKey: 'email',
				header: 'Email',
				size: 220,
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" noWrap>
						{row.original.email || '—'}
					</Typography>
				)
			},
			{
				accessorKey: 'phone',
				header: 'Phone',
				size: 140,
				Cell: ({ row }) => (
					<Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
						{row.original.phone || '—'}
					</Typography>
				)
			},
			{
				accessorKey: 'city',
				header: 'Location',
				size: 180,
				Cell: ({ row }) => (
					<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
						{row.original.city && (
							<Chip
								label={row.original.city}
								size="small"
								sx={{
									height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
									bgcolor: 'action.hover', color: 'text.secondary',
									'& .MuiChip-label': { px: 1 }
								}}
							/>
						)}
						{row.original.state && (
							<Typography variant="caption" color="text.secondary">
								{row.original.state}
							</Typography>
						)}
					</Stack>
				)
			},
			{
				accessorKey: 'status',
				header: 'Status',
				size: 130,
				Cell: ({ row }) => (
					<StatusBadge
						active={row.original.status === 'active'}
						activeLabel="Active"
						inactiveLabel={row.original.status === 'blocked' ? 'Blocked' : 'Inactive'}
					/>
				)
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	return (
		<AdminListLayout
			dense
			accent={accent}
			title="All suppliers"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search suppliers by name, code or email"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:users"
			emptyTitle={f.search ? 'No suppliers match your search' : 'No suppliers yet'}
			emptyHint={
				f.search
					? 'Try a different name, code or email.'
					: 'Add your first supplier to start tracking purchases, ledgers and payment terms.'
			}
			emptyAction={
				!f.search && (
					<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/suppliers/list/new">
						Create supplier
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile
						icon="lucide:users"
						label="Total suppliers"
						value={totalCount.toLocaleString()}
						color={accent.solid}
						tint={accent.tint}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:circle-check"
						label="Active"
						hint="On this page"
						value={activeCount.toLocaleString()}
						color="#10b981"
						tint="rgba(16,185,129,0.12)"
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:map-pin"
						label="Cities covered"
						hint="On this page"
						value={new Set(rows.map((r) => r.city).filter(Boolean)).size.toLocaleString()}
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
				<AdminDataTable<Supplier> minTableWidth={1050}
					data={rows}
					columns={columns}
					state={{ isLoading }}
					onRowClick={canEdit ? (s) => openSupplier(s.id!) : undefined}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem
							key="edit"
							disabled={!canEdit}
							onClick={() => { openSupplier(row.original.id!); closeMenu(); }}
						>
							<ListItemIcon>
								<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
							</ListItemIcon>
							Edit supplier
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{rows.map((s) => (
						<MobileListItem
							key={s.id}
							leading={<TileAvatar label={s.name} color={accent.solid} size={40} icon="lucide:users" />}
							onClick={canEdit ? () => openSupplier(s.id!) : undefined}
							ariaLabel={`Edit ${s.name}`}
						>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
								{s.name}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{s.supplier_code || '—'} · {s.city || 'No city'}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip
									label={s.phone || '—'}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }}
								/>
								<Chip
									label={s.status || 'active'}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary', textTransform: 'capitalize' }}
								/>
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);
}

export default SuppliersTable;