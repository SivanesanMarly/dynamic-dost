// src/app/(control-panel)/bom/components/ui/BOMsTable.tsx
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
import { HTTPError } from 'ky';

import { BOM } from '../../api/types';
import {
	useBOMs,
	useDeleteBOM,
	useActivateBOM,
	useDeactivateBOM,
	useDuplicateBOM
} from '../../api/hooks/useBOMs';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import {
	BOMShell,
	BOMDataTable,
	BOMActionButton,
	BOMSearchField,
	bomAccent
} from './BOMShell';

function BOMsTable() {
	const navigate = useNavigate();
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(25);
	const [itemFilter, setItemFilter] = useState<number | undefined>(undefined);
	const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined);
	const [search, setSearch] = useState('');

	const { data: bomsData, isLoading } = useBOMs({
		page: pageIndex + 1,
		page_size: pageSize,
		item: itemFilter,
		is_active: activeFilter,
		search: search || undefined
	});

	const { data: products } = useProducts();
	const { mutate: deleteBOM } = useDeleteBOM();
	const { mutate: activateBOM } = useActivateBOM();
	const { mutate: deactivateBOM } = useDeactivateBOM();
	const { mutate: duplicateBOM } = useDuplicateBOM();

	const finishedProducts = useMemo(
		() => products?.filter((p) => p.product_type === 'finished' || p.product_type === 'semi') || [],
		[products]
	);

	const columns = useMemo<MRT_ColumnDef<BOM>[]>(
		() => [
			{
				accessorKey: 'bom_code',
				header: 'BOM Code',
				size: 130,
				Cell: ({ cell }) => (
					<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
						{cell.getValue<string>()}
					</Typography>
				)
			},
			{
				accessorKey: 'item_name',
				header: 'Item',
				size: 220
			},
			{
				accessorKey: 'item_variant_name',
				header: 'Variant',
				size: 200,
				Cell: ({ row }) => {
					const attrs = row.original.variant_attributes;
					if (!attrs?.length) return <Typography variant="body2" color="text.secondary">—</Typography>;
					return (
						<Stack direction="row" gap={0.5} flexWrap="wrap" useFlexGap>
							{attrs.map((a, i) => (
								<Chip key={i} label={`${a.attribute}: ${a.value}`} size="small" variant="outlined" />
							))}
						</Stack>
					);
				}
			},
			{
				accessorKey: 'supplier_name',
				header: 'Supplier',
				size: 170,
				Cell: ({ row }) =>
					row.original.supplier_name
						? <Typography variant="body2">{row.original.supplier_name}</Typography>
						: <Typography variant="body2" color="text.secondary">—</Typography>
			},
			{
				accessorKey: 'version',
				header: 'Ver.',
				size: 80,
				Cell: ({ row }) => (
					<Chip label={`v${row.original.version}`} size="small" variant="outlined" />
				)
			},
			{
				id: 'yield_summary',
				header: 'Roll / Material Yield',
				size: 210,
				Cell: ({ row }) => {
					const items = row.original.bom_items || [];
					const rollLine = items.find((i) => (i.uom || '').toUpperCase() === 'ROLL');
					if (rollLine) {
						const netPcs =
							Number(rollLine.pieces_per_unit) ||
							(Number(rollLine.weight_grams) > 0 ? 1 / Number(rollLine.weight_grams) : 0);
						return (
							<Chip
								size="small"
								color="primary"
								variant="outlined"
								label={`1 ROLL → ${Math.floor(netPcs).toLocaleString('en-IN')} net pcs`}
								sx={{ fontWeight: 700, fontFamily: 'monospace' }}
							/>
						);
					}
					const first = items[0];
					if (first) {
						return (
							<Typography variant="caption" fontFamily="monospace" fontWeight={600}>
								{Number(first.input_qty ?? first.weight_grams)} {first.uom} →{' '}
								{Number(first.output_pieces ?? 1)} pcs
							</Typography>
						);
					}
					return (
						<Typography variant="body2" color="text.secondary">
							—
						</Typography>
					);
				}
			},
			{
				accessorKey: 'raw_material_count',
				header: 'Materials',
				size: 100,
				Cell: ({ row }) => (
					<Chip
						label={row.original.raw_material_count}
						size="small"
						variant="outlined"
					/>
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

	const rollBasedCount = useMemo(() => {
		return (
			bomsData?.results?.filter((b) =>
				(b.bom_items || []).some((i) => (i.uom || '').toUpperCase() === 'ROLL')
			).length ?? 0
		);
	}, [bomsData]);

	const hasActiveFilters =
		itemFilter !== undefined || activeFilter !== undefined || search !== '';

	return (
		<BOMShell
			icon="lucide:layers"
			title="Bill of Materials (BOM)"
			subtitle="Define practical yield-based BOMs (e.g. 1 Roll → Pieces + Wastage) for zipper production & job work"
			kpis={[
				{
					label: 'Total BOMs',
					value: bomsData?.count ?? 0,
					icon: 'lucide:list'
				},
				{
					label: 'Active',
					value: bomsData?.results?.filter(b => b.is_active).length ?? 0,
					icon: 'lucide:circle-check',
					color: '#10b981',
					tint: 'rgba(16, 185, 129, 0.12)'
				},
				{
					label: 'Roll-Based BOMs',
					value: rollBasedCount,
					icon: 'lucide:calculator',
					color: '#2563eb',
					tint: 'rgba(37, 99, 235, 0.12)'
				},
				{
					label: 'Inactive',
					value: bomsData?.results?.filter(b => !b.is_active).length ?? 0,
					icon: 'lucide:circle-x',
					color: '#ef4444',
					tint: 'rgba(239, 68, 68, 0.12)'
				}
			]}
			actions={
				<BOMActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={() => navigate('/apps/bom/boms/new')}
				>
					New BOM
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
						{(bomsData?.count ?? 0).toLocaleString()} total
					</Box>
					<BOMSearchField
						value={search}
						onChange={(v) => { setSearch(v); setPageIndex(0); }}
						placeholder="Search BOM code…"
					/>
					<Autocomplete
						sx={{ minWidth: 260 }}
						size="small"
						options={finishedProducts}
						getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
						value={finishedProducts.find((p) => p.id === itemFilter) || null}
						onChange={(_, v) => { setItemFilter(v?.id); setPageIndex(0); }}
						renderInput={(params) => <TextField {...params} label="Filter by Item" size="small" />}
					/>
					<Autocomplete
						sx={{ minWidth: 170 }}
						size="small"
						options={[
							{ label: 'Active', value: true },
							{ label: 'Inactive', value: false }
						]}
						getOptionLabel={(o) => o.label}
						value={
							activeFilter === undefined
								? null
								: activeFilter
								? { label: 'Active', value: true }
								: { label: 'Inactive', value: false }
						}
						onChange={(_, v) => { setActiveFilter(v?.value); setPageIndex(0); }}
						renderInput={(params) => <TextField {...params} label="Status" size="small" />}
					/>
					{hasActiveFilters && (
						<Tooltip title="Clear filters">
							<IconButton
								size="small"
								onClick={() => {
									setItemFilter(undefined);
									setActiveFilter(undefined);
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
				data={bomsData?.results || []}
				rowCount={bomsData?.count || 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				onRowClick={(row) => navigate(`/apps/bom/boms/${row.id}/view`)}
				renderRowActionMenuItems={({ row, closeMenu }) => [
					<MenuItem
						key="view"
						onClick={() => {
							navigate(`/apps/bom/boms/${row.original.id}/view`);
							closeMenu();
						}}
					>
						<ListItemIcon><FuseSvgIcon>lucide:eye</FuseSvgIcon></ListItemIcon>
						View
					</MenuItem>,
					<MenuItem
						key="edit"
						onClick={() => {
							navigate(`/apps/bom/boms/${row.original.id}`);
							closeMenu();
						}}
					>
						<ListItemIcon><FuseSvgIcon>lucide:pencil</FuseSvgIcon></ListItemIcon>
						Edit
					</MenuItem>,
					row.original.is_active ? (
						<MenuItem
							key="deactivate"
							onClick={() => {
								deactivateBOM(row.original.id!, {
									onSuccess: () => enqueueSnackbar('BOM deactivated', { variant: 'success' }),
									onError: () => enqueueSnackbar('Failed to deactivate', { variant: 'error' })
								});
								closeMenu();
							}}
						>
							<ListItemIcon><FuseSvgIcon>lucide:toggle-left</FuseSvgIcon></ListItemIcon>
							Deactivate
						</MenuItem>
					) : (
						<MenuItem
							key="activate"
							onClick={() => {
								activateBOM(row.original.id!, {
									onSuccess: () => enqueueSnackbar('BOM activated', { variant: 'success' }),
									onError: async (err) => {
										const data = await (err as HTTPError).response.json() as { detail?: string };
										enqueueSnackbar(data.detail || 'Failed to activate', { variant: 'error' });
									}
								});
								closeMenu();
							}}
						>
							<ListItemIcon><FuseSvgIcon>lucide:toggle-right</FuseSvgIcon></ListItemIcon>
							Activate
						</MenuItem>
					),
					<MenuItem
						key="duplicate"
						onClick={() => {
							duplicateBOM(row.original.id!, {
								onSuccess: (newBOM) => {
									enqueueSnackbar(`Duplicated as ${newBOM.bom_code}`, { variant: 'success' });
									navigate(`/apps/bom/boms/${newBOM.id}`);
								},
								onError: () => enqueueSnackbar('Failed to duplicate', { variant: 'error' })
							});
							closeMenu();
						}}
					>
						<ListItemIcon><FuseSvgIcon>lucide:copy</FuseSvgIcon></ListItemIcon>
						Duplicate BOM
					</MenuItem>,
					<MenuItem
						key="delete"
						onClick={() => {
							deleteBOM(row.original.id!, {
								onSuccess: () => enqueueSnackbar('BOM deleted', { variant: 'success' }),
								onError: () => enqueueSnackbar('Failed to delete', { variant: 'error' })
							});
							closeMenu();
						}}
						sx={{ color: 'error.main' }}
					>
						<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon>lucide:trash-2</FuseSvgIcon></ListItemIcon>
						Delete
					</MenuItem>
				]}
			/>
		</BOMShell>
	);
}

export default BOMsTable;