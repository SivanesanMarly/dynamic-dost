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
import { enqueueSnackbar } from 'notistack';
import { useCustomersPage, useDeleteCustomer } from '../../api/hooks/useCustomers';
import { Customer } from '../../api/types';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem,
	TileAvatar, StatusBadge
} from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.customers;

function CustomersTable() {
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:customers.edit']);
	const canDelete = hasPermission(['perm:customers.delete']);
	const navigate = useNavigate();
	const { mutate: deleteCustomer } = useDeleteCustomer();

	const {
		filters: f, debounced, setFilter,
		pageIndex, pageSize, setPageIndex, setPageSize
	} = useTableFilters({ search: '' });

	const { data, isLoading, refetch, isFetching } = useCustomersPage(
		pageIndex, pageSize, debounced.search || undefined
	);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const activeCount = rows.filter((r) => (r.status ?? 'active') === 'active').length;
	const openCustomer = (id: number) => navigate(`/apps/customers/list/${id}`);

	const columns = useMemo<MRT_ColumnDef<Customer>[]>(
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
				header: 'Customer',
				size: 280,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar
							label={row.original.name}
							color={accent.solid}
							icon="lucide:user-check"
						/>
						<Box sx={{ minWidth: 0 }}>
							<Typography
								{...(canEdit ? { component: Link, to: `/apps/customers/list/${row.original.id}` } : {})}
								noWrap
								sx={{
									fontSize: 13.5, fontWeight: 600, color: 'text.primary',
									textDecoration: 'none', display: 'block',
									...(canEdit && { '&:hover': { color: accent.solid, textDecoration: 'underline' } })
								}}
							>
								{row.original.name}
							</Typography>
							{row.original.customer_code && (
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
									Code: {row.original.customer_code}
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
				id: 'city',
				header: 'Location',
				size: 180,
				Cell: ({ row }) => {
					const billing =
						row.original.addresses?.find((a) => a.address_type === 'billing' && a.is_default) ??
						row.original.addresses?.find((a) => a.address_type === 'billing');
					if (!billing?.city)
						return <Typography variant="caption" color="text.disabled">—</Typography>;
					return (
						<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
							<Chip
								label={billing.city}
								size="small"
								sx={{
									height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25,
									bgcolor: 'action.hover', color: 'text.secondary',
									'& .MuiChip-label': { px: 1 }
								}}
							/>
							{billing.state && (
								<Typography variant="caption" color="text.secondary">
									{billing.state}
								</Typography>
							)}
						</Stack>
					);
				}
			},
			{
				accessorKey: 'status',
				header: 'Status',
				size: 130,
				Cell: ({ row }) => {
					const s = row.original.status ?? 'active';
					return (
						<StatusBadge
							active={s === 'active'}
							activeLabel="Active"
							inactiveLabel={s === 'blocked' ? 'Blocked' : 'Inactive'}
						/>
					);
				}
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	return (
		<AdminListLayout
			dense
			accent={accent}
			title="All customers"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => { setFilter('search', v); setPageIndex(0); }}
			searchPlaceholder="Search customers by name, code or email"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:user-check"
			emptyTitle={f.search ? 'No customers match your search' : 'No customers yet'}
			emptyHint={
				f.search
					? 'Try a different name, code or email.'
					: 'Add your first customer to start tracking orders, rates and ledgers.'
			}
			emptyAction={
				!f.search && (
					<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/customers/list/new">
						Create customer
					</GradientButton>
				)
			}
			kpis={
				<>
					<KpiTile
						icon="lucide:user-check"
						label="Total customers"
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
						value={
							new Set(
								rows
									.map((r) => r.addresses?.find((a) => a.address_type === 'billing')?.city)
									.filter(Boolean)
							).size.toLocaleString()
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
				<AdminDataTable<Customer> minTableWidth={1050}
					data={rows}
					columns={columns}
					state={{ isLoading }}
					onRowClick={canEdit ? (c) => openCustomer(c.id!) : undefined}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem
							key="edit"
							disabled={!canEdit}
							onClick={() => { openCustomer(row.original.id!); closeMenu(); }}
						>
							<ListItemIcon>
								<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
							</ListItemIcon>
							Edit customer
						</MenuItem>,
						<MenuItem
							key="delete"
							disabled={!canDelete}
							onClick={() => {
								deleteCustomer(row.original.id!, {
									onSuccess: () => enqueueSnackbar('Customer deleted', { variant: 'success' }),
									onError: () => enqueueSnackbar('Failed to delete customer', { variant: 'error' })
								});
								closeMenu();
							}}
							sx={{ color: 'error.main' }}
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
							leading={<TileAvatar label={c.name} color={accent.solid} size={40} icon="lucide:user-check" />}
							onClick={canEdit ? () => openCustomer(c.id!) : undefined}
							ariaLabel={`Edit ${c.name}`}
						>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
								{c.name}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{c.customer_code || '—'} · {c.email || 'No email'}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip
									label={c.phone || '—'}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }}
								/>
								<Chip
									label={c.status ?? 'active'}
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

export default CustomersTable;