import { Autocomplete, Box, Chip, FormControl, TextField, Button, Alert, Table, TableHead, TableRow, TableCell, TableBody, Typography, InputAdornment } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { format } from 'date-fns/format';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import PurchaseOrderAttachment from '../ui/Attachment';
import { useCompany } from '@/app/(control-panel)/companies/api/hooks/useCompany';
import useAuth from '@fuse/core/FuseAuthProvider/useAuth';
import { User } from '@auth/user';
import PurchaseOrderItemRow from './PurchaseOrderItemRow';
import FormSection from 'src/components/FormSection';
import { useTaxes } from '@/app/(control-panel)/accounting/api/hooks/useTaxes';
import { Tax } from '@/app/(control-panel)/accounting/api/types';

function getCurrentFYCode() {
	const now = new Date();
	const month = now.getMonth() + 1;
	const year = now.getFullYear();
	const startYear = month >= 4 ? year : year - 1;
	const endYear = startYear + 1;
	return `${String(startYear).slice(2)}-${String(endYear).slice(2)}`;
}

function PurchaseOrderForm() {
	const { authState } = useAuth();
	const user = authState?.user as User;

	const methods = useFormContext();
	const { control, formState, watch } = methods;
	const { errors } = formState;

	const { data: suppliers, isLoading: suppliersLoading } = useSuppliers();
	const { data: products } = useProducts();
	const { data: uoms } = useUoms();
	const { data: allTaxes = [] } = useTaxes();
	const savedCompanyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(savedCompanyId);

	const companyPrefix = company?.company_prefix || 'XX';
	const fyCode = getCurrentFYCode();
	const poNumberFormat = `${companyPrefix}/PO/${fyCode}/N`;

	const { fields, append, remove } = useFieldArray({ control, name: 'items' });

	const supplier = watch('supplier');
	const items = watch('items') || [];
	const selectedSupplier = suppliers?.find((s) => s.id === supplier);
	const billingAddresses = selectedSupplier?.addresses?.filter((a) => a.address_type === 'billing') || [];

	// Derive GST type from supplier's billing address GST number
	// '33' prefix = Tamil Nadu = intra-state (CGST + SGST), else inter-state (IGST)
	const billingGstNo = selectedSupplier?.addresses?.find((a) => a.address_type === 'billing' && a.gst_no)?.gst_no || '';
	const gstType: 'intra' | 'inter' | null = billingGstNo
		? billingGstNo.substring(0, 2) === '33'
			? 'intra'
			: 'inter'
		: null;

	// Compute totals from form state
	const subtotal = items.reduce((sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.rate) || 0), 0);
	const totalTax = items.reduce((sum, item) => {
		const amount = (Number(item?.quantity) || 0) * (Number(item?.rate) || 0);
		const itemTaxes: Tax[] = (item?.taxes || [])
			.map((id: number) => allTaxes.find((t) => t.id === id))
			.filter(Boolean) as Tax[];
		let tax = 0;
		for (const t of itemTaxes) {
			tax += amount * (t.rate / 100);
		}
		return sum + tax;
	}, 0);
	const grandTotal = subtotal + totalTax;

	return (
		<>
			{errors.non_field_errors && (
				<Alert severity="error" sx={{ mb: 2 }}>
					{errors.non_field_errors.message as string}
				</Alert>
			)}

			{/* ── Order Details ── */}
			<FormSection title="Order Details">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Controller
						name="order_number"
						control={control}
						render={({ field }) => (
							<TextField
								value={field.value || ''}
								label="Purchase Order Number"
								fullWidth
								disabled
								placeholder={poNumberFormat}
								helperText={field.value ? '' : `Format: ${poNumberFormat}`}
								InputProps={{
									endAdornment: !field.value ? (
										<InputAdornment position="end">
											<Chip label="Auto" size="small" color="info" variant="outlined" />
										</InputAdornment>
									) : undefined
								}}
							/>
						)}
					/>
					<Controller
						name="order_date"
						control={control}
						render={({ field, fieldState }) => (
							<DatePicker
								label="Order Date"
								value={field.value ? new Date(field.value) : null}
								onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
								slotProps={{
									textField: {
										fullWidth: true,
										error: !!fieldState.error,
										helperText: fieldState.error?.message
									}
								}}
							/>
						)}
					/>
					<Controller
						name="expected_delivery"
						control={control}
						render={({ field, fieldState }) => (
							<DatePicker
								label="Expected Delivery"
								value={field.value ? new Date(field.value) : null}
								onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
								slotProps={{
									textField: {
										fullWidth: true,
										error: !!fieldState.error,
										helperText: fieldState.error?.message
									}
								}}
							/>
						)}
					/>
				</div>
			</FormSection>

			{/* ── Supplier ── */}
			<FormSection title="Supplier">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Controller
						name="supplier"
						control={control}
						render={({ field, fieldState }) => (
							<FormControl fullWidth error={!!fieldState.error}>
								<Autocomplete
									options={suppliers || []}
									value={suppliers?.find((s) => s.id === field.value) || null}
									onChange={(_, val) => field.onChange(val?.id)}
									getOptionLabel={(o) => o.name}
									isOptionEqualToValue={(o, v) => o.id === v.id}
									loading={suppliersLoading}
									renderInput={(params) => (
										<TextField
											{...params}
											label="Supplier"
											error={!!fieldState.error}
											helperText={fieldState.error?.message}
										/>
									)}
								/>
								{gstType && (
									<Box sx={{ mt: 0.5 }}>
										<Chip
											size="small"
											label={gstType === 'intra' ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}
											color={gstType === 'intra' ? 'primary' : 'secondary'}
											variant="outlined"
											sx={{ fontSize: '0.7rem', height: 20 }}
										/>
									</Box>
								)}
							</FormControl>
						)}
					/>
					<Controller
						name="billing_address"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								fullWidth
								options={billingAddresses}
								getOptionLabel={(o) => o.name}
								value={field.value || null}
								onChange={(_, val) => field.onChange(val)}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Supplier Billing Address"
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
									/>
								)}
							/>
						)}
					/>
					<Controller
						name="shipping_address"
						control={control}
						render={({ field, fieldState }) => (
							<Autocomplete
								fullWidth
								options={company?.addresses || []}
								getOptionLabel={(o) => o.name}
								value={field.value || null}
								onChange={(_, val) => field.onChange(val)}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Shipping Address"
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
									/>
								)}
							/>
						)}
					/>
				</div>
			</FormSection>

			{/* ── Items ── */}
			<div className="mb-6">
				<div className="mb-2 flex items-center justify-between">
					<Typography variant="subtitle2" fontWeight={700} color="text.secondary" textTransform="uppercase" letterSpacing={0.5}>
						Items
					</Typography>
					<Button
						variant="outlined"
						size="small"
						onClick={() =>
							append({
								product: undefined,
								quantity: 1,
								uom: undefined,
								rate: 0,
								taxes: [],
								delivery_schedules: []
							})
						}
					>
						+ Add Item
					</Button>
				</div>

				<Table size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
					<TableHead>
						<TableRow sx={{ backgroundColor: 'grey.100' }}>
							<TableCell>Product</TableCell>
							<TableCell sx={{ width: 90 }}>Qty</TableCell>
							<TableCell sx={{ minWidth: 120 }}>UOM</TableCell>
							<TableCell sx={{ width: 160 }}>Rate</TableCell>
							<TableCell sx={{ minWidth: 200 }}>Tax</TableCell>
							<TableCell align="right" sx={{ width: 90 }}>Tax Amt</TableCell>
							<TableCell align="right" sx={{ width: 100 }}>Amount</TableCell>
							<TableCell sx={{ width: 90 }} />
						</TableRow>
					</TableHead>
					<TableBody>
						{fields.map((item, index) => (
							<PurchaseOrderItemRow
								key={item.id}
								index={index}
								control={control}
								remove={remove}
								products={products}
								uoms={uoms}
								supplierId={supplier}
								gstType={gstType}
								allTaxes={allTaxes}
							/>
						))}
						{fields.length === 0 && (
							<TableRow>
								<TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>
									No items yet — click "+ Add Item" to begin
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>

				{/* Totals */}
				{fields.length > 0 && (
					<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', mt: 1, gap: 0.5 }}>
						<Typography variant="body2" color="text.secondary">
							Subtotal: <strong>₹{subtotal.toFixed(2)}</strong>
						</Typography>
						<Typography variant="body2" color="text.secondary">
							Tax: <strong>₹{totalTax.toFixed(2)}</strong>
						</Typography>
						<Typography variant="subtitle2" fontWeight={700}>
							Grand Total: ₹{grandTotal.toFixed(2)}
						</Typography>
					</Box>
				)}
			</div>

			{/* ── Notes & Attachments ── */}
			<FormSection title="Notes & Attachments" noDivider>
				<Controller
					name="remarks"
					control={control}
					render={({ field }) => (
						<TextField
							{...field}
							label="Remarks"
							multiline
							rows={3}
							fullWidth
							sx={{ mb: 2 }}
						/>
					)}
				/>
				<PurchaseOrderAttachment />
			</FormSection>
		</>
	);
}

export default PurchaseOrderForm;
