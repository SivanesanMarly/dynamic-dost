import { useEffect } from 'react';
import { useFormContext, useFieldArray, Controller } from 'react-hook-form';
import {
	Autocomplete,
	Box,
	Button,
	Divider,
	IconButton,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { parseISO, format } from 'date-fns';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FormSection from '@/components/FormSection';
import SupplierSelect from '@/components/SupplierSelect';
import { useGRNs } from '../../api/hooks/useGRNs';
import { usePurchaseOrder } from '../../api/hooks/usePurchaseOrder';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { GRN } from '../../api/types';

export default function PurchaseReturnForm() {
	const { control, watch, setValue, formState: { errors } } = useFormContext();
	const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });

	const supplierId = watch('supplier');
	const selectedGrnId = watch('grn');

	const { data: grnsData } = useGRNs({
		supplier: supplierId ?? undefined,
		status: 'received,approved'
	});
	const grns = grnsData?.results ?? [];
	const selectedGrn: GRN | undefined = grns.find((g) => g.id === selectedGrnId);

	const purchaseOrderId = selectedGrn?.purchase_order_id ?? selectedGrn?.purchase_order ?? 0;
	const { data: purchaseOrder } = usePurchaseOrder(purchaseOrderId as number);

	const { data: products = [] } = useProducts();
	const { data: uoms = [] } = useUoms();

	// Auto-fill items when a GRN is selected; re-runs when PO data arrives to populate rates
	useEffect(() => {
		if (!selectedGrn) return;
		replace(
			selectedGrn.items.map((item) => {
				const poItem = purchaseOrder?.items?.find((poi) => poi.id === item.item_id);
				return {
					product: item.product_id ?? item.product_detail?.id,
					grn_item: item.id,
					quantity: 0,
					uom: item.uom_id ?? item.uom_detail?.id,
					rate: poItem?.rate ?? 0,
					_product_name: item.product_name ?? item.product_detail?.name,
					_uom_name: item.uom_name ?? item.uom_detail?.name,
					_max_qty: item.quantity_received ?? item.received_qty ?? 0
				};
			})
		);
		// Auto-set supplier and warehouse from GRN
		if (selectedGrn.supplier_id || selectedGrn.supplier) {
			setValue('supplier', selectedGrn.supplier_id ?? selectedGrn.supplier);
		}
		if (selectedGrn.warehouse) {
			setValue('warehouse', selectedGrn.warehouse);
		}
	}, [selectedGrnId, purchaseOrder?.id]);

	const addBlankItem = () =>
		append({ product: null, grn_item: null, quantity: 1, uom: null, rate: 0, _product_name: '', _uom_name: '', _max_qty: null });

	return (
		<div className="space-y-6 p-6">
			{/* --- Header --- */}
			<FormSection title="Return Details">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Controller
						name="supplier"
						control={control}
						render={({ field }) => (
							<SupplierSelect
								value={field.value}
								onChange={(id) => {
									field.onChange(id);
									setValue('grn', null);
									replace([]);
								}}
								error={!!errors.supplier}
								helperText={errors.supplier?.message as string}
								size="small"
							/>
						)}
					/>

					{/* GRN selector */}
					<Controller
						name="grn"
						control={control}
						render={({ field }) => (
							<Autocomplete
								size="small"
								options={grns}
								getOptionLabel={(o) => o.grn_number}
								value={grns.find((g) => g.id === field.value) ?? null}
								onChange={(_, v) => field.onChange(v?.id ?? null)}
								disabled={!supplierId}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Linked GRN (optional)"
										helperText={!supplierId ? 'Select supplier first' : ''}
									/>
								)}
							/>
						)}
					/>

					{/* Return date */}
					<Controller
						name="return_date"
						control={control}
						render={({ field }) => (
							<DatePicker
								label="Return Date"
								value={field.value ? parseISO(field.value) : null}
								onChange={(d) => field.onChange(d ? format(d, 'yyyy-MM-dd') : '')}
								slotProps={{
									textField: {
										size: 'small',
										fullWidth: true,
										error: !!errors.return_date,
										helperText: errors.return_date?.message as string
									}
								}}
							/>
						)}
					/>

					<Controller
						name="reason"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Reason"
								size="small"
								fullWidth
								multiline
								rows={2}
								className="sm:col-span-2 lg:col-span-2"
							/>
						)}
					/>

					<Controller
						name="remarks"
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Remarks"
								size="small"
								fullWidth
								multiline
								rows={2}
							/>
						)}
					/>
				</div>
			</FormSection>

			{/* --- Items --- */}
			<FormSection title="Return Items" noDivider>
				<Box className="overflow-x-auto rounded border border-gray-200">
					<Table size="small">
						<TableHead>
							<TableRow className="bg-gray-50">
								<TableCell sx={{ minWidth: 200 }}>Product</TableCell>
								<TableCell sx={{ minWidth: 100 }}>UOM</TableCell>
								<TableCell sx={{ minWidth: 110 }} align="right">Max Qty</TableCell>
								<TableCell sx={{ minWidth: 120 }} align="right">Return Qty</TableCell>
								<TableCell sx={{ minWidth: 110 }} align="right">Rate (₹)</TableCell>
								<TableCell sx={{ minWidth: 110 }} align="right">Amount (₹)</TableCell>
								<TableCell sx={{ width: 48 }} />
							</TableRow>
						</TableHead>
						<TableBody>
							{fields.map((field, index) => {
								const qty = watch(`items.${index}.quantity`) ?? 0;
								const rate = watch(`items.${index}.rate`) ?? 0;
								const maxQty = (field as any)._max_qty;
								const amount = (Number(qty) * Number(rate)).toFixed(2);

								return (
									<TableRow key={field.id} hover>
										{/* Product */}
										<TableCell>
											{(field as any)._product_name ? (
												<Typography variant="body2">{(field as any)._product_name}</Typography>
											) : (
												<Controller
													name={`items.${index}.product`}
													control={control}
													render={({ field: f }) => (
														<Autocomplete
															size="small"
															options={products}
															getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
															value={products.find((p) => p.id === f.value) ?? null}
															onChange={(_, v) => f.onChange(v?.id ?? null)}
															renderInput={(params) => (
																<TextField {...params} placeholder="Select product" />
															)}
															sx={{ minWidth: 180 }}
														/>
													)}
												/>
											)}
										</TableCell>

										{/* UOM */}
										<TableCell>
											{(field as any)._uom_name ? (
												<Typography variant="body2">{(field as any)._uom_name}</Typography>
											) : (
												<Controller
													name={`items.${index}.uom`}
													control={control}
													render={({ field: f }) => (
														<Autocomplete
															size="small"
															options={uoms}
															getOptionLabel={(o) => o.name}
															value={uoms.find((u) => u.id === f.value) ?? null}
															onChange={(_, v) => f.onChange(v?.id ?? null)}
															renderInput={(params) => <TextField {...params} placeholder="UOM" />}
															sx={{ minWidth: 90 }}
														/>
													)}
												/>
											)}
										</TableCell>

										{/* Max qty (received) */}
										<TableCell align="right">
											<Typography variant="body2" color="text.secondary">
												{maxQty != null ? maxQty : '—'}
											</Typography>
										</TableCell>

										{/* Return qty */}
										<TableCell align="right">
											<Controller
												name={`items.${index}.quantity`}
												control={control}
												render={({ field: f }) => (
													<TextField
														{...f}
														type="number"
														size="small"
														inputProps={{
															min: 0,
															max: maxQty ?? undefined,
															step: '0.001',
															style: { textAlign: 'right' }
														}}
														sx={{ width: 100 }}
														error={maxQty != null && Number(f.value) > Number(maxQty)}
														helperText={
															maxQty != null && Number(f.value) > Number(maxQty)
																? `Max: ${maxQty}`
																: ''
														}
													/>
												)}
											/>
										</TableCell>

										{/* Rate */}
										<TableCell align="right">
											<Controller
												name={`items.${index}.rate`}
												control={control}
												render={({ field: f }) => (
													<TextField
														{...f}
														type="number"
														size="small"
														inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }}
														sx={{ width: 100 }}
													/>
												)}
											/>
										</TableCell>

										{/* Amount */}
										<TableCell align="right">
											<Typography variant="body2" fontWeight={500}>
												{amount}
											</Typography>
										</TableCell>

										{/* Remove */}
										<TableCell>
											<Tooltip title="Remove">
												<IconButton size="small" color="error" onClick={() => remove(index)}>
													<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
												</IconButton>
											</Tooltip>
										</TableCell>
									</TableRow>
								);
							})}

							{fields.length === 0 && (
								<TableRow>
									<TableCell colSpan={7} align="center" sx={{ py: 4 }}>
										<Typography color="text.secondary" variant="body2">
											{selectedGrnId
												? 'Loading GRN items…'
												: 'Select a GRN above or add items manually below.'}
										</Typography>
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</Box>

				<Button
					size="small"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={addBlankItem}
					className="mt-3"
					disabled={!!selectedGrnId}
				>
					Add Item
				</Button>

				{/* Totals */}
				{fields.length > 0 && (
					<>
						<Divider className="my-4" />
						<div className="flex justify-end">
							<div className="space-y-1 text-right">
								{fields.map((_, i) => {
									const q = watch(`items.${i}.quantity`) ?? 0;
									const r = watch(`items.${i}.rate`) ?? 0;
									return Number(q) * Number(r);
								}).reduce((a, b) => a + b, 0) > 0 && (
									<Typography variant="subtitle1" fontWeight={700}>
										Total: ₹
										{fields
											.map((_, i) => {
												const q = watch(`items.${i}.quantity`) ?? 0;
												const r = watch(`items.${i}.rate`) ?? 0;
												return Number(q) * Number(r);
											})
											.reduce((a, b) => a + b, 0)
											.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
									</Typography>
								)}
							</div>
						</div>
					</>
				)}
			</FormSection>
		</div>
	);
}
