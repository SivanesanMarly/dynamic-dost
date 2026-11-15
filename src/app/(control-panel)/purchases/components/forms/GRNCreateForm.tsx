import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { format } from 'date-fns/format';
import {
	Autocomplete,
	Button,
	CircularProgress,
	TextField,
	Typography,
	Box,
	Alert,
	Table,
	TableHead,
	TableRow,
	TableCell,
	TableBody
} from '@mui/material';
import { usePurchaseOrder } from '../../api/hooks/usePurchaseOrder';
import FuseLoading from '@fuse/core/FuseLoading';
import { useCreateGRN } from '../../api/hooks/useGRNs';
import { useWarehousesMinimal } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';

export default function GRNCreateForm() {
	const routeParams = useParams();
	const navigate = useNavigate();
	const { purchaseOrderId } = routeParams as { purchaseOrderId: string };
	const { data: po, isLoading } = usePurchaseOrder(Number(purchaseOrderId));
	const { mutate: createGRN, isPending: isSubmitting } = useCreateGRN();
	const { data: warehouses = [] } = useWarehousesMinimal();

	const {
		control,
		handleSubmit,
		register,
		reset,
		setError,
		formState: { errors }
	} = useForm({
		defaultValues: {
			warehouse: null as number | null,
			remarks: '',
			supplier_invoice_number: '',
			supplier_invoice_date: '',
			items: [] as {
				product: number;
				uom: number;
				quantity_received: number | string;
			}[]
		}
	});

	const { fields } = useFieldArray({ control, name: 'items' });

	useEffect(() => {
		if (!po) return;
		reset({
			warehouse: null,
			remarks: '',
			supplier_invoice_number: '',
			supplier_invoice_date: '',
			items: po.items.map((item) => ({
				product: item.product,
				uom: item.uom,
				quantity_received: Number(item.remaining_quantity) > 0 ? Number(item.remaining_quantity) : 0
			}))
		});
	}, [po, reset]);

	if (isLoading) return <FuseLoading />;

	const onSubmit = async (data) => {
		// FIX 8: JS-level validation — quantity must be > 0 and ≤ remaining
		const errors: string[] = [];
		const filteredItems = data.items
			.map((item, i) => ({
				...item,
				quantity_received: Number(item.quantity_received),
				remaining: Number(po.items[i].remaining_quantity)
			}))
			.filter((item, i) => {
				if (Number(item.quantity_received) <= 0) return false;

				if (Number(item.quantity_received) > item.remaining) {
					errors.push(
						`${po.items[i].product_detail.name}: received (${item.quantity_received}) exceeds remaining (${item.remaining})`
					);
				}

				return true;
			});

		if (errors.length > 0) {
			setError('root', { type: 'manual', message: errors.join('. ') });
			return;
		}

		if (filteredItems.length === 0) {
			setError('root', { type: 'manual', message: 'Enter at least one received quantity' });
			return;
		}

		createGRN(
			{
				...data,
				items: filteredItems.map(({ remaining, ...rest }) => rest),
				supplier: po.supplier,
				purchase_order: po.id
			},
			{
				onSuccess: (response) => {
					enqueueSnackbar('GRN created successfully', { variant: 'success' });
					navigate(`/apps/purchases/goods-receipt/${response.id}/print`);
				},
				onError: async (error: HTTPError) => {
					const data = (await error.response.json()) as DRFError;
					setDRFErrors(data, setError);
				}
			}
		);
	};

	return (
		<Box
			component="form"
			onSubmit={handleSubmit(onSubmit)}
			sx={{ mt: 2 }}
		>
			{/* FIX 5: errors.root.message (not errors.root.serverError) */}
			{errors.root && (
				<Box mb={2}>
					<Alert severity="error">{errors.root.message}</Alert>
				</Box>
			)}

			{/* Supplier (read-only) */}
			<TextField
				label="Supplier"
				value={po?.supplier_detail?.name || ''}
				InputProps={{ readOnly: true }}
				fullWidth
				sx={{ mb: 2 }}
			/>

			{/* Warehouse */}
			<Controller
				name="warehouse"
				control={control}
				rules={{ required: 'Warehouse is required' }}
				render={({ field, fieldState }) => (
					<Autocomplete
						options={warehouses}
						getOptionLabel={(o) => `${o.code} – ${o.name}`}
						isOptionEqualToValue={(o, v) => o.id === v.id}
						value={warehouses.find((w) => w.id === field.value) || null}
						onChange={(_, v) => field.onChange(v?.id ?? null)}
						renderInput={(params) => (
							<TextField
								{...params}
								label="Warehouse"
								fullWidth
								sx={{ mb: 2 }}
								error={!!fieldState.error}
								helperText={fieldState.error?.message}
							/>
						)}
					/>
				)}
			/>

			{/* Remarks */}
			<TextField
				label="Remarks (GRN)"
				{...register('remarks')}
				multiline
				rows={3}
				fullWidth
				sx={{ mb: 2 }}
			/>

			{/* Supplier Invoice Number */}
			<TextField
				label="Supplier Invoice Number"
				{...register('supplier_invoice_number')}
				error={!!errors.supplier_invoice_number}
				helperText={errors.supplier_invoice_number?.message}
				fullWidth
				sx={{ mb: 2 }}
			/>

			{/* Supplier Invoice Date */}
			<Controller
				name="supplier_invoice_date"
				control={control}
				render={({ field, fieldState }) => (
					<DatePicker
						label="Supplier Invoice Date"
						value={field.value ? new Date(field.value) : null}
						onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
						slotProps={{
							textField: {
								fullWidth: true,
								sx: { mb: 2 },
								error: !!fieldState.error,
								helperText: fieldState.error?.message
							}
						}}
					/>
				)}
			/>

			{/* Items Table */}
			<Table
				size="small"
				sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
			>
				<TableHead>
					<TableRow sx={{ backgroundColor: 'grey.100' }}>
						<TableCell>Product</TableCell>
						<TableCell align="right">Ordered</TableCell>
						<TableCell align="right">Already Received</TableCell>
						{/* FIX 3: Pending = remaining_quantity directly from PO */}
						<TableCell align="right">Pending</TableCell>
						<TableCell align="right">Receiving Now</TableCell>
					</TableRow>
				</TableHead>

				<TableBody>
					{fields.map((field, index) => {
						const poItem = po?.items[index];

						if (!poItem) return null;

						const ordered = Number(poItem.quantity);
						const alreadyReceived = Number(poItem.received_quantity ?? 0);
						const remaining = Number(poItem.remaining_quantity ?? 0);

						// FIX 2: disable when nothing left to receive
						const isFullyReceived = remaining <= 0;

						return (
							<TableRow
								key={field.id}
								sx={{
									backgroundColor: errors.items?.[index]?.quantity_received
										? 'rgba(255,0,0,0.04)'
										: isFullyReceived
											? 'grey.50'
											: 'inherit'
								}}
							>
								{/* Product name */}
								<TableCell>
									<Typography
										variant="body2"
										fontWeight={isFullyReceived ? 400 : 500}
									>
										{poItem.product_detail?.name}
									</Typography>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										{poItem.product_detail?.product_code}
									</Typography>
								</TableCell>

								{/* Ordered */}
								<TableCell align="right">
									<Typography variant="body2">{ordered}</Typography>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										{poItem.uom_detail?.name}
									</Typography>
								</TableCell>

								{/* Already received */}
								<TableCell align="right">
									<Typography
										variant="body2"
										color={alreadyReceived > 0 ? 'success.main' : 'text.secondary'}
									>
										{alreadyReceived}
									</Typography>
								</TableCell>

								{/* Pending (from PO remaining_quantity) */}
								<TableCell align="right">
									<Typography
										variant="body2"
										color={isFullyReceived ? 'text.disabled' : 'warning.main'}
										fontWeight={isFullyReceived ? 400 : 600}
									>
										{remaining}
									</Typography>
								</TableCell>

								{/* Editable quantity */}
								<TableCell align="right">
									{/* FIX 7: hidden fields via input type=hidden, not visible TextField */}
									<input
										type="hidden"
										{...register(`items.${index}.product`)}
									/>
									<input
										type="hidden"
										{...register(`items.${index}.uom`)}
									/>

									<Controller
										name={`items.${index}.quantity_received`}
										control={control}
										render={({ field }) => (
											<TextField
												{...field}
												type="number"
												variant="standard"
												// FIX 2: disable when fully received
												disabled={isFullyReceived}
												error={!!errors.items?.[index]?.quantity_received}
												helperText={errors.items?.[index]?.quantity_received?.message}
												sx={{ width: 120 }}
												InputProps={{
													endAdornment: (
														<Typography
															variant="caption"
															sx={{
																ml: 0.5,
																color: 'text.secondary',
																whiteSpace: 'nowrap'
															}}
														>
															{poItem.uom_detail?.name}
														</Typography>
													)
												}}
												inputProps={{
													min: 0,
													max: remaining,
													// Allow up to 3 decimal places for weight-based UOMs
													step: 0.001
												}}
												onChange={(e) => {
													const val = e.target.value;

													if (val === '') {
														field.onChange('');
														return;
													}

													const decimals = val.split('.')[1];

													if (decimals && decimals.length > 3) return;

													field.onChange(val);
												}}
											/>
										)}
									/>
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>

			{/* Submit */}
			<Button
				type="submit"
				variant="contained"
				color="primary"
				disabled={isSubmitting}
				startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : undefined}
				sx={{ mt: 2 }}
			>
				{isSubmitting ? 'Submitting...' : 'Confirm Receipt'}
			</Button>
		</Box>
	);
}
