// src/app/(control-panel)/bom/components/ui/AttributesTable.tsx
'use client';

import { useMemo, useState } from 'react';
import {
	Box,
	Button,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	IconButton,
	ListItemIcon,
	MenuItem,
	Stack,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Tooltip,
	Typography
} from '@mui/material';
import { MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';

import { ItemAttribute } from '../../api/types';
import { ItemAttributeSchema, ItemAttributeFormData } from '../../api/schemas';
import {
	useAttributesPage,
	useCreateAttribute,
	useUpdateAttribute,
	useDeleteAttribute
} from '../../api/hooks/useAttributes';
import {
	useAttributeValuesByAttribute,
	useCreateAttributeValue,
	useDeleteAttributeValue
} from '../../api/hooks/useAttributeValues';
import { useTableFilters } from 'src/hooks/useTableFilters';
import {
	BOMShell,
	BOMDataTable,
	BOMActionButton,
	BOMSearchField,
	bomAccent
} from './BOMShell';

// ── Helpers ────────────────────────────────────────────────────
function toAutoCode(value: string): string {
	return value.trim().toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_]/g, '');
}

// ── Attribute Values Sub-Panel ─────────────────────────────────
function AttributeValuesPanel({ attributeId }: { attributeId: number }) {
	const { data: values, isLoading } = useAttributeValuesByAttribute(attributeId);
	const { mutate: createValue, isPending } = useCreateAttributeValue();
	const { mutate: deleteValue } = useDeleteAttributeValue();

	const [inputValue, setInputValue] = useState('');
	const [inputCode, setInputCode] = useState('');
	const [codeManuallySet, setCodeManuallySet] = useState(false);
	const [batchInput, setBatchInput] = useState('');
	const [addMode, setAddMode] = useState<'single' | 'batch'>('single');

	function handleValueChange(v: string) {
		setInputValue(v);
		if (!codeManuallySet) setInputCode(toAutoCode(v));
	}
	function handleCodeChange(c: string) {
		setInputCode(c.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
		setCodeManuallySet(c.length > 0);
	}

	function addOne(value: string, code: string) {
		return new Promise<void>((resolve, reject) => {
			createValue(
				{
					attribute: attributeId,
					value: value.trim(),
					code: code || toAutoCode(value),
					sort_order: 0,
					is_active: true
				},
				{ onSuccess: () => resolve(), onError: () => reject() }
			);
		});
	}

	async function handleSingleAdd() {
		if (!inputValue.trim()) return;
		try {
			await addOne(inputValue, inputCode);
			enqueueSnackbar('Value added', { variant: 'success' });
			setInputValue('');
			setInputCode('');
			setCodeManuallySet(false);
		} catch {
			enqueueSnackbar('Failed to add value', { variant: 'error' });
		}
	}

	async function handleBatchAdd() {
		const items = batchInput.split(',').map((s) => s.trim()).filter(Boolean);
		if (!items.length) return;
		let ok = 0, fail = 0;
		for (const item of items) {
			try { await addOne(item, ''); ok++; }
			catch { fail++; }
		}
		if (ok) enqueueSnackbar(`${ok} value${ok > 1 ? 's' : ''} added`, { variant: 'success' });
		if (fail) enqueueSnackbar(`${fail} value${fail > 1 ? 's' : ''} failed`, { variant: 'error' });
		setBatchInput('');
	}

	function handleDeleteValue(id: number) {
		deleteValue(id, {
			onSuccess: () => enqueueSnackbar('Value removed', { variant: 'success' }),
			onError: () =>
				enqueueSnackbar('Cannot delete — value is used in a variant', { variant: 'error' })
		});
	}

	return (
		<Box sx={{ p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2, minHeight: 32, alignItems: 'center' }}>
				{isLoading ? (
					<CircularProgress size={16} />
				) : values?.length ? (
					values.map((v) => (
						<Chip
							key={v.id}
							label={
								<>
									<strong>{v.value}</strong>
									<span style={{ opacity: 0.55, fontSize: 11, marginLeft: 4 }}>{v.code}</span>
								</>
							}
							onDelete={() => handleDeleteValue(v.id)}
							size="small"
							variant="outlined"
							color="primary"
						/>
					))
				) : (
					<Typography variant="caption" color="text.disabled">
						No values yet — add one below
					</Typography>
				)}
			</Box>

			<Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
					Add:
				</Typography>
				<ToggleButtonGroup
					value={addMode}
					exclusive
					onChange={(_, v) => v && setAddMode(v)}
					size="small"
					sx={{ height: 24 }}
				>
					<ToggleButton value="single" sx={{ px: 1.5, py: 0, fontSize: 11 }}>Single</ToggleButton>
					<ToggleButton value="batch" sx={{ px: 1.5, py: 0, fontSize: 11 }}>Multiple (comma-separated)</ToggleButton>
				</ToggleButtonGroup>
			</Stack>

			{addMode === 'single' ? (
				<Stack direction="row" spacing={1} alignItems="flex-start">
					<TextField
						size="small"
						placeholder="Value  e.g. Red"
						value={inputValue}
						onChange={(e) => handleValueChange(e.target.value)}
						onKeyDown={(e) => e.key === 'Enter' && handleSingleAdd()}
						sx={{ flex: 2 }}
					/>
					<TextField
						size="small"
						placeholder="Code (auto)"
						value={inputCode}
						onChange={(e) => handleCodeChange(e.target.value)}
						onKeyDown={(e) => e.key === 'Enter' && handleSingleAdd()}
						sx={{ flex: 1 }}
						helperText="Auto-filled from value"
					/>
					<Button
						variant="contained"
						color="secondary"
						size="small"
						disabled={!inputValue.trim() || isPending}
						onClick={handleSingleAdd}
						sx={{ mt: 0.5 }}
					>
						Add
					</Button>
				</Stack>
			) : (
				<Stack spacing={1}>
					<TextField
						size="small"
						placeholder="Red, Green, Blue, Yellow"
						value={batchInput}
						onChange={(e) => setBatchInput(e.target.value)}
						fullWidth
						helperText="Separate each value with a comma · Codes are auto-generated"
						onKeyDown={(e) => e.key === 'Enter' && handleBatchAdd()}
					/>
					<Button
						variant="contained"
						color="secondary"
						size="small"
						disabled={!batchInput.trim() || isPending}
						onClick={handleBatchAdd}
						sx={{ alignSelf: 'flex-end' }}
					>
						Add All
					</Button>
				</Stack>
			)}
		</Box>
	);
}

// ── Main Attributes Table ──────────────────────────────────────
function AttributesTable() {
	const { mutate: createAttribute } = useCreateAttribute();
	const { mutate: updateAttribute } = useUpdateAttribute();
	const { mutate: deleteAttribute } = useDeleteAttribute();

	const [addOpen, setAddOpen] = useState(false);
	const [editItem, setEditItem] = useState<ItemAttribute | null>(null);

	const { filters: f, debounced, setFilter, pageIndex, pageSize, setPageIndex, setPageSize } =
		useTableFilters({ search: '' });

	const { data, isLoading } = useAttributesPage(pageIndex, pageSize, debounced.search || undefined);

	const methods = useForm<ItemAttributeFormData>({
		resolver: zodResolver(ItemAttributeSchema),
		defaultValues: { name: '', code: '', sort_order: 0, description: '' }
	});

	function handleSave(data: ItemAttributeFormData) {
		if (editItem) {
			updateAttribute(
				{ id: editItem.id, data },
				{
					onSuccess: () => {
						enqueueSnackbar('Attribute updated', { variant: 'success' });
						setEditItem(null);
					},
					onError: async (err) => {
						const d = await (err as HTTPError).response.json() as Record<string, string[]>;
						Object.entries(d).forEach(([k, v]) =>
							methods.setError(k as any, { message: v.join(', ') })
						);
					}
				}
			);
		} else {
			createAttribute(
				{
					name: data.name,
					code: data.code,
					sort_order: data.sort_order ?? 0,
					description: data.description ?? '',
					is_active: true
				},
				{
					onSuccess: () => {
						enqueueSnackbar('Attribute created', { variant: 'success' });
						setAddOpen(false);
						methods.reset();
					},
					onError: async (err) => {
						const d = await (err as HTTPError).response.json() as Record<string, string[]>;
						Object.entries(d).forEach(([k, v]) =>
							methods.setError(k as any, { message: v.join(', ') })
						);
					}
				}
			);
		}
	}

	function openEdit(attr: ItemAttribute) {
		setEditItem(attr);
		methods.reset({
			name: attr.name,
			code: attr.code,
			sort_order: attr.sort_order,
			description: attr.description
		});
	}

	const columns = useMemo<MRT_ColumnDef<ItemAttribute>[]>(
		() => [
			{
				accessorKey: 'name',
				header: 'Name',
				size: 170
			},
			{
				accessorKey: 'code',
				header: 'Code',
				size: 110,
				Cell: ({ cell }) => (
					<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
						{cell.getValue<string>()}
					</Typography>
				)
			},
			{ accessorKey: 'sort_order', header: 'Order', size: 80 },
			{ accessorKey: 'description', header: 'Description', size: 220 },
			{
				accessorKey: 'value_count',
				header: 'Values',
				size: 90,
				Cell: ({ row }) => (
					<Chip label={row.original.value_count} size="small" color="primary" variant="outlined" />
				)
			},
			{
				accessorKey: 'is_active',
				header: 'Active',
				size: 90,
				Cell: ({ row }) => (
					<Chip
						label={row.original.is_active ? 'Yes' : 'No'}
						color={row.original.is_active ? 'success' : 'default'}
						size="small"
					/>
				)
			}
		],
		[]
	);

	const totalValues = useMemo(
		() => data?.results?.reduce((sum, a) => sum + (a.value_count ?? 0), 0) ?? 0,
		[data]
	);

	return (
		<BOMShell
			icon="lucide:tag"
			title="Item Attributes"
			subtitle="Define attributes (Size, Color, Material, etc.) and their values"
			kpis={[
				{ label: 'Total Attributes', value: data?.count ?? 0, icon: 'lucide:tag' },
				{ label: 'Total Values', value: totalValues, icon: 'lucide:list' },
				{
					label: 'Active',
					value: data?.results?.filter(a => a.is_active).length ?? 0,
					icon: 'lucide:circle-check',
					color: '#10b981',
					tint: 'rgba(16, 185, 129, 0.12)'
				}
			]}
			actions={
				<BOMActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={() => {
						methods.reset({ name: '', code: '', sort_order: 0, description: '' });
						setAddOpen(true);
					}}
				>
					New Attribute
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
						{(data?.count ?? 0).toLocaleString()} total
					</Box>
					<BOMSearchField
						value={f.search}
						onChange={(v) => setFilter('search', v)}
						placeholder="Search attributes…"
					/>
				</>
			}
		>
			<Divider />
			<BOMDataTable
				columns={columns}
				data={data?.results || []}
				rowCount={data?.count ?? 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				muiPaginationProps={{
					rowsPerPageOptions: [10, 25, 50, 100],
					showFirstButton: true,
					showLastButton: true
				}}
				renderDetailPanel={({ row }) => <AttributeValuesPanel attributeId={row.original.id} />}
				renderRowActionMenuItems={({ row, closeMenu }) => [
					<MenuItem
						key="edit"
						onClick={() => {
							openEdit(row.original);
							closeMenu();
						}}
					>
						<ListItemIcon><FuseSvgIcon>lucide:pencil</FuseSvgIcon></ListItemIcon>
						Edit
					</MenuItem>,
					<MenuItem
						key="delete"
						onClick={() => {
							deleteAttribute(row.original.id, {
								onSuccess: () => enqueueSnackbar('Attribute deleted', { variant: 'success' }),
								onError: () =>
									enqueueSnackbar('Cannot delete — attribute has values in use', {
										variant: 'error'
									})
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

			{/* Add / Edit Dialog */}
			<Dialog
				open={addOpen || !!editItem}
				onClose={() => { setAddOpen(false); setEditItem(null); }}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>{editItem ? 'Edit Attribute' : 'New Attribute'}</DialogTitle>
				<DialogContent>
					<Stack gap={2} pt={1}>
						<Controller
							name="name"
							control={methods.control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name *"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
								/>
							)}
						/>
						<Controller
							name="code"
							control={methods.control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Code *"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
								/>
							)}
						/>
						<Controller
							name="sort_order"
							control={methods.control}
							render={({ field }) => (
								<TextField
									{...field}
									label="Sort Order"
									type="number"
									fullWidth
									onChange={(e) => field.onChange(Number(e.target.value))}
								/>
							)}
						/>
						<Controller
							name="description"
							control={methods.control}
							render={({ field }) => (
								<TextField {...field} label="Description" fullWidth multiline rows={2} />
							)}
						/>
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => { setAddOpen(false); setEditItem(null); }}>Cancel</Button>
					<Button variant="contained" color="secondary" onClick={methods.handleSubmit(handleSave)}>
						{editItem ? 'Save' : 'Create'}
					</Button>
				</DialogActions>
			</Dialog>
		</BOMShell>
	);
}

export default AttributesTable;