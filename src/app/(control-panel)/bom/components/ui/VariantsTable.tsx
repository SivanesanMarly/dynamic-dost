// src/app/(control-panel)/bom/components/ui/VariantsTable.tsx
'use client';

import { useMemo, useState } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import {
	Autocomplete,
	Box,
	Button,
	Chip,
	Divider,
	IconButton,
	ListItemIcon,
	MenuItem,
	Stack,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate } from 'react-router';
import { enqueueSnackbar } from 'notistack';

import { ItemVariant } from '../../api/types';
import { useVariants, useDeleteVariant } from '../../api/hooks/useVariants';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import {
	BOMShell,
	BOMDataTable,
	BOMActionButton,
	BOMSearchField,
	bomAccent
} from './BOMShell';

function VariantsTable() {
	const navigate = useNavigate();
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(25);
	const [productFilter, setProductFilter] = useState<number | undefined>(undefined);
	const [search, setSearch] = useState('');

	const { data: variantsData, isLoading } = useVariants({
		page: pageIndex + 1,
		page_size: pageSize,
		product: productFilter,
		search: search || undefined
	});

	const { data: products } = useProducts();
	const { mutate: deleteVariant } = useDeleteVariant();

	const finishedProducts = useMemo(
		() => products?.filter((p) => p.product_type === 'finished' || p.product_type === 'semi') || [],
		[products]
	);

	const columns = useMemo<MRT_ColumnDef<ItemVariant>[]>(
		() => [
			{
				accessorKey: 'product_name',
				header: 'Product',
				size: 220
			},
			{
				accessorKey: 'variant_code',
				header: 'Code',
				size: 130,
				Cell: ({ cell }) => (
					<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
						{cell.getValue<string>()}
					</Typography>
				)
			},
			{
				accessorKey: 'variant_name',
				header: 'Variant Name',
				size: 220
			},
			{
				id: 'attributes',
				header: 'Attributes',
				size: 300,
				Cell: ({ row }) => {
					const attrs = row.original.attributes;
					if (!attrs?.length)
						return <Typography variant="body2" color="text.secondary">—</Typography>;
					return (
						<Stack direction="row" gap={0.5} flexWrap="wrap" useFlexGap>
							{attrs.map((a) => (
								<Chip
									key={a.id}
									label={`${a.attribute_name}: ${a.value}`}
									size="small"
									variant="outlined"
								/>
							))}
						</Stack>
					);
				}
			},
			{
				accessorKey: 'active_bom_code',
				header: 'Active BOM',
				size: 140,
				Cell: ({ row }) =>
					row.original.active_bom_code ? (
						<Chip label={row.original.active_bom_code} size="small" color="success" variant="outlined" />
					) : (
						<Typography variant="body2" color="text.secondary">No BOM</Typography>
					)
			},
			{
				accessorKey: 'is_active',
				header: 'Status',
				size: 110,
				Cell: ({ row }) => (
					<Chip
						label={row.original.is_active ? 'Active' : 'Inactive'}
						color={row.original.is_active ? 'success' : 'default'}
						size="small"
					/>
				)
			}
		],
		[]
	);

	const hasFilters = productFilter !== undefined || search !== '';

	return (
		<BOMShell
			icon="lucide:git-branch"
			title="Item Variants"
			subtitle="Define product variants (Size, Color, Material, etc.)"
			kpis={[
				{ label: 'Total Variants', value: variantsData?.count ?? 0, icon: 'lucide:git-branch' },
				{
					label: 'Active',
					value: variantsData?.results?.filter(v => v.is_active).length ?? 0,
					icon: 'lucide:circle-check',
					color: '#10b981',
					tint: 'rgba(16, 185, 129, 0.12)'
				},
				{
					label: 'With Active BOM',
					value: variantsData?.results?.filter(v => v.active_bom_code).length ?? 0,
					icon: 'lucide:link',
					color: '#0ea5e9',
					tint: 'rgba(14, 165, 233, 0.12)'
				}
			]}
			actions={
				<BOMActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={() => navigate('/apps/bom/variants/new')}
				>
					New Variant
				</BOMActionButton>
			}
			filters={
				<>
					<Box
						component="span"
						sx={{
							px: 1.25, height: 28,
							display: 'inline-flex', alignItems: 'center',
							bgcolor: bomAccent.tint, color: bomAccent.solid,
							borderRadius: 1.5, fontSize: 12, fontWeight: 600
						}}
					>
						{(variantsData?.count ?? 0).toLocaleString()} total
					</Box>
					<BOMSearchField
						value={search}
						onChange={(v) => { setSearch(v); setPageIndex(0); }}
						placeholder="Search variant code…"
					/>
					<Autocomplete
						sx={{ minWidth: 260 }}
						size="small"
						options={finishedProducts}
						getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
						value={finishedProducts.find((p) => p.id === productFilter) || null}
						onChange={(_, v) => { setProductFilter(v?.id); setPageIndex(0); }}
						renderInput={(params) => <TextField {...params} label="Filter by Product" size="small" />}
					/>
					{hasFilters && (
						<Tooltip title="Clear filters">
							<IconButton
								size="small"
								onClick={() => {
									setProductFilter(undefined);
									setSearch('');
									setPageIndex(0);
								}}
							>
								<FuseSvgIcon>lucide:x</FuseSvgIcon>
							</IconButton>
						</Tooltip>
					)}
				</>
			}
		>
			<Divider />
			<BOMDataTable
				columns={columns}
				data={variantsData?.results || []}
				rowCount={variantsData?.count || 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				onRowClick={(row) => navigate(`/apps/bom/variants/${row.id}`)}
				renderRowActionMenuItems={({ row, closeMenu }) => [
					<MenuItem
						key="edit"
						onClick={() => {
							navigate(`/apps/bom/variants/${row.original.id}`);
							closeMenu();
						}}
					>
						<ListItemIcon><FuseSvgIcon>lucide:pencil</FuseSvgIcon></ListItemIcon>
						Edit
					</MenuItem>,
					<MenuItem
						key="delete"
						onClick={() => {
							deleteVariant(row.original.id, {
								onSuccess: () => enqueueSnackbar('Variant deleted', { variant: 'success' }),
								onError: () =>
									enqueueSnackbar('Cannot delete — variant has associated BOMs', { variant: 'error' })
							});
							closeMenu();
						}}
						sx={{ color: 'error.main' }}
					>
						<ListItemIcon sx={{ color: 'inherit' }}>
							<FuseSvgIcon>lucide:trash-2</FuseSvgIcon>
						</ListItemIcon>
						Delete
					</MenuItem>
				]}
			/>
		</BOMShell>
	);
}

export default VariantsTable;