import {
	Autocomplete, Box, Button, Chip, IconButton, Stack, Table, TableBody, TableCell,
	TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { format } from 'date-fns/format';
import { useEffect, useMemo, useRef } from 'react';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useQuery, useQueries } from '@tanstack/react-query';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useSalesOrders } from '@/app/(control-panel)/sales-orders/api/hooks/useSalesOrders';
import { bomApi } from '@/app/(control-panel)/bom/api/services/bomApi';
import { productsApi } from '@/app/(control-panel)/products/api/services/productsApi';

const accent = ADMIN_ACCENTS.production;

const STATUS_CHOICES = [
	{ value: 'draft', label: 'Draft' },
	{ value: 'in_progress', label: 'In Progress' },
	{ value: 'completed', label: 'Completed' },
	{ value: 'cancelled', label: 'Cancelled' }
];

export default function ProductionEntryForm({ readOnly = false }: { readOnly?: boolean }) {
	const { control, watch, getValues, formState } = useFormContext();
	const { data: products = [] } = useProducts();
	const { data: uoms = [] } = useUoms();
	const { data: soData } = useSalesOrders({ page: 1, page_size: 200 });
	const salesOrders = soData?.results ?? [];

	const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });

	const productId = watch('product') as number | undefined;
	const entryNumber = watch('entry_number') as string;
	const isNew = !entryNumber;
	const productionQty = Number(watch('quantity')) || 1;

	const { data: bomData } = useQuery({
		queryKey: ['bom', 'boms', 'active-for-product', productId],
		queryFn: () => bomApi.getBOMsList({ item: productId!, is_active: true, page_size: 5 }),
		enabled: !!productId
	});
	const activeBOM = bomData?.results?.[0] ?? null;

	const uomCodeMap = useMemo(() => {
		const map: Record<string, number> = {};
		uoms.forEach((u) => { map[u.code] = u.id; });
		return map;
	}, [uoms]);

	const buildItemsFromBOM = () =>
		(activeBOM?.bom_items ?? []).map((bi) => ({
			product: bi.raw_material,
			quantity: Number(bi.weight_grams) * productionQty,
			uom: uomCodeMap[bi.uom] ?? undefined,
			remarks: bi.remarks ?? ''
		}));

	const rawItems = watch('items') as any[];

	const uniqueProductIds = useMemo(() => {
		const ids = new Set<number>();
		(rawItems ?? []).forEach((item: any) => { if (item?.product) ids.add(Number(item.product)); });
		return Array.from(ids);
	}, [rawItems]);

	const puomResults = useQueries({
		queries: uniqueProductIds.map((pid) => ({
			queryKey: ['products', 'uom-conversions', pid],
			queryFn: () => productsApi.getProductUOMs(pid),
			enabled: !!pid
		}))
	});

	const weightMap = useMemo(() => {
		const map: Record<string, number> = {};
		puomResults.forEach((r, i) => {
			const pid = uniqueProductIds[i];
			(r.data ?? []).forEach((pu) => { map[`${pid}_${pu.uom}`] = Number(pu.weight_grams); });
		});
		return map;
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [puomResults, uniqueProductIds]);

	const totals = useMemo(() => {
		const items = (rawItems ?? []) as any[];
		const qtyByUom: Record<number, { name: string; total: number }> = {};
		let weightGrams = 0;
		let weightKnown = false;
		items.forEach((item) => {
			const qty = Number(item?.quantity) || 0;
			const uomObj = uoms.find((u) => u.id === item?.uom);
			if (uomObj) {
				if (!qtyByUom[item.uom]) qtyByUom[item.uom] = { name: uomObj.name, total: 0 };
				qtyByUom[item.uom].total += qty;
			}
			const wKey = `${item?.product}_${item?.uom}`;
			if (weightMap[wKey] !== undefined) {
				weightGrams += qty * weightMap[wKey];
				weightKnown = true;
			}
		});
		const qtyLabel = Object.values(qtyByUom)
			.filter((g) => g.total > 0)
			.map((g) => `${g.total.toLocaleString(undefined, { maximumFractionDigits: 3 })} ${g.name}`)
			.join(' · ');
		const weightLabel = weightKnown
			? weightGrams >= 1000
				? `${(weightGrams / 1000).toLocaleString(undefined, { maximumFractionDigits: 3 })} kg`
				: `${weightGrams.toLocaleString(undefined, { maximumFractionDigits: 3 })} g`
			: null;
		return { qtyLabel, weightLabel, count: items.length };
	}, [rawItems, uoms, weightMap]);

	const lastAutoFilledProductRef = useRef<number | undefined>(undefined);
	useEffect(() => {
		if (!productId || !activeBOM?.bom_items?.length) return;
		if (lastAutoFilledProductRef.current === productId) return;
		lastAutoFilledProductRef.current = productId;
		if (!isNew) return;
		const currentItems = (getValues('items') as any[]) ?? [];
		if (currentItems.length > 0) return;
		replace(buildItemsFromBOM());
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [productId, activeBOM]);

	const isQtyDirty = !!formState.dirtyFields.quantity;
	useEffect(() => {
		if (!isQtyDirty || !activeBOM?.bom_items?.length) return;
		const currentItems = (getValues('items') as any[]) ?? [];
		if (!currentItems.length) return;
		replace(buildItemsFromBOM());
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [productionQty, isQtyDirty, activeBOM]);

	return (
		<Stack spacing={3}>
			<FormSectionCard accent={accent} icon="lucide:info" title="Entry details" subtitle="Number, date and status">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Controller
						name="entry_number"
						control={control}
						render={({ field }) => (
							<TextField {...field} label="Entry number" InputProps={{ readOnly: true }} disabled fullWidth
								helperText="Auto-generated"
								sx={{ ...inputSx, '& .MuiInputBase-root': { bgcolor: 'action.hover' } }} />
						)}
					/>
					<Controller
						name="production_date"
						control={control}
						render={({ field, fieldState }) => (
							<DatePicker label="Production date"
								value={field.value ? new Date(field.value) : null}
								onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
								disabled={readOnly}
								slotProps={{ textField: { fullWidth: true, error: !!fieldState.error, helperText: fieldState.error?.message } }} />
						)}
					/>
					<Controller
						name="status"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete options={STATUS_CHOICES}
								value={STATUS_CHOICES.find((s) => s.value === field.value) ?? null}
								onChange={(_, val) => field.onChange(val?.value)}
								getOptionLabel={(o) => o.label}
								disabled={readOnly}
								renderInput={(params) => (
									<TextField {...params} label="Status" error={!!fieldState.error} helperText={fieldState.error?.message} sx={inputSx} />
								)} />
						)}
					/>
				</div>
			</FormSectionCard>

			<FormSectionCard accent={accent} icon="lucide:package" title="Finished product" subtitle="What is being produced">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Controller
						name="product"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete options={products}
								value={products.find((p) => p.id === field.value) ?? null}
								onChange={(_, val) => field.onChange(val?.id)}
								getOptionLabel={(p) => `[${p.product_code}] ${p.name}`}
								isOptionEqualToValue={(a, b) => a.id === b.id}
								disabled={readOnly}
								renderInput={(params) => (
									<TextField {...params} label="Product *" error={!!fieldState.error} helperText={fieldState.error?.message} sx={inputSx} />
								)} />
						)}
					/>
					<Controller
						name="quantity"
						control={control}
						render={({ field, fieldState }) => (
							<TextField {...field} label="Quantity *" type="number" fullWidth
								inputProps={{ min: 0, step: 0.001 }}
								error={!!fieldState.error} helperText={fieldState.error?.message}
								InputProps={{ readOnly }} sx={inputSx} />
						)}
					/>
					<Controller
						name="uom"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete options={uoms}
								value={uoms.find((u) => u.id === field.value) ?? null}
								onChange={(_, val) => field.onChange(val?.id)}
								getOptionLabel={(u) => u.name}
								isOptionEqualToValue={(a, b) => a.id === b.id}
								disabled={readOnly}
								renderInput={(params) => (
									<TextField {...params} label="UOM *" error={!!fieldState.error} helperText={fieldState.error?.message} sx={inputSx} />
								)} />
						)}
					/>
				</div>
			</FormSectionCard>

			<FormSectionCard accent={accent} icon="lucide:link" title="Sales order" subtitle="Optional — link this entry to an order">
				<Controller
					name="sales_order"
					control={control}
					render={({ field }) => (
						<Autocomplete options={salesOrders}
							value={salesOrders.find((so) => so.id === field.value) ?? null}
							onChange={(_, val) => field.onChange(val?.id ?? null)}
							getOptionLabel={(so) => `${so.order_number} — ${so.customer_name ?? ''}`}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							disabled={readOnly}
							renderInput={(params) => (
								<TextField {...params} label="Sales Order" helperText="Leave empty if not linked" sx={inputSx} />
							)} />
					)}
				/>
			</FormSectionCard>

			<FormSectionCard
				accent={accent}
				icon="lucide:layers"
				title="Raw materials consumed"
				subtitle="Auto-populated from active BOM; edit if needed"
				action={
					!readOnly && (
						<Stack direction="row" spacing={1}>
							{activeBOM?.bom_items?.length ? (
								<Button variant="outlined" size="small" color="info"
									startIcon={<FuseSvgIcon size={14}>lucide:refresh-cw</FuseSvgIcon>}
									onClick={() => replace(buildItemsFromBOM())}
									sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
									Load from BOM
								</Button>
							) : null}
							<Button variant="outlined" size="small"
								onClick={() => append({ product: undefined, quantity: 1, uom: undefined, remarks: '' })}
								startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
								sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
								Add item
							</Button>
						</Stack>
					)
				}
			>
				{activeBOM && (
					<Tooltip title={`Active BOM: ${activeBOM.bom_code}`}>
						<Chip label={`BOM: ${activeBOM.bom_code}`} size="small" color="info" variant="outlined"
							sx={{ mb: 1.5, height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
					</Tooltip>
				)}
				<Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
					<Table size="small">
						<TableHead>
							<TableRow sx={{ bgcolor: 'grey.50' }}>
								<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Product</TableCell>
								<TableCell sx={{ fontWeight: 700, fontSize: 12, width: 100 }}>Qty</TableCell>
								<TableCell sx={{ fontWeight: 700, fontSize: 12, minWidth: 120 }}>UOM</TableCell>
								<TableCell sx={{ fontWeight: 700, fontSize: 12 }}>Remarks</TableCell>
								{!readOnly && <TableCell sx={{ width: 48 }} />}
							</TableRow>
						</TableHead>
						<TableBody>
							{fields.map((item, index) => (
								<TableRow key={item.id} hover>
									<TableCell sx={{ py: 0.75 }}>
										<Controller name={`items.${index}.product`} control={control}
											render={({ field }) => (
												<Autocomplete options={products}
													value={products.find((p) => p.id === field.value) ?? null}
													onChange={(_, val) => field.onChange(val?.id)}
													getOptionLabel={(p) => `[${p.product_code}] ${p.name}`}
													isOptionEqualToValue={(a, b) => a.id === b.id}
													size="small" disabled={readOnly}
													renderInput={(params) => <TextField {...params} placeholder="Product" variant="standard" />} />
											)} />
									</TableCell>
									<TableCell sx={{ py: 0.75 }}>
										<Controller name={`items.${index}.quantity`} control={control}
											render={({ field }) => (
												<TextField {...field} type="number" variant="standard" size="small"
													inputProps={{ min: 0, step: 0.001 }} sx={{ width: 80 }} InputProps={{ readOnly }} />
											)} />
									</TableCell>
									<TableCell sx={{ py: 0.75 }}>
										<Controller name={`items.${index}.uom`} control={control}
											render={({ field }) => (
												<Autocomplete options={uoms}
													value={uoms.find((u) => u.id === field.value) ?? null}
													onChange={(_, val) => field.onChange(val?.id)}
													getOptionLabel={(u) => u.name}
													isOptionEqualToValue={(a, b) => a.id === b.id}
													size="small" disabled={readOnly}
													renderInput={(params) => <TextField {...params} placeholder="UOM" variant="standard" />} />
											)} />
									</TableCell>
									<TableCell sx={{ py: 0.75 }}>
										<Controller name={`items.${index}.remarks`} control={control}
											render={({ field }) => (
												<TextField {...field} variant="standard" size="small" fullWidth placeholder="Remarks" InputProps={{ readOnly }} />
											)} />
									</TableCell>
									{!readOnly && (
										<TableCell sx={{ py: 0.75 }}>
											<IconButton size="small" color="error" onClick={() => remove(index)}>
												<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
											</IconButton>
										</TableCell>
									)}
								</TableRow>
							))}
							{fields.length === 0 && (
								<TableRow>
									<TableCell colSpan={readOnly ? 4 : 5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
										{productId && !activeBOM
											? 'No active BOM found for this product — add items manually'
											: 'No raw materials added'}
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</Box>
				{totals.count > 0 && (
					<Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 2, px: 2, py: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
						<Typography variant="body2"><strong>Items:</strong> {totals.count}</Typography>
						{totals.qtyLabel && <Typography variant="body2"><strong>Total Qty:</strong> {totals.qtyLabel}</Typography>}
						{totals.weightLabel && <Typography variant="body2"><strong>Total Weight:</strong> {totals.weightLabel}</Typography>}
					</Box>
				)}
			</FormSectionCard>

			<FormSectionCard accent={accent} icon="lucide:file-text" title="Remarks" subtitle="Internal notes">
				<Controller name="remarks" control={control}
					render={({ field }) => (
						<TextField {...field} label="Remarks" multiline rows={3} fullWidth InputProps={{ readOnly }} sx={inputSx} />
					)} />
			</FormSectionCard>
		</Stack>
	);
}