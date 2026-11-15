'use client';

import { Autocomplete, TextField, Divider, Button, Typography, FormControlLabel, Switch } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { format } from 'date-fns/format';
import { Controller, useFormContext, useFieldArray } from 'react-hook-form';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useTaxes } from '@/app/(control-panel)/accounting/api/hooks/useTaxes';
import { useGRNs } from '../../api/hooks/useGRNs';
import { useEffect } from 'react';
import PurchaseInvoiceAttachment from '../ui/PurchaseInvoiceAttachment';
import FormSection from 'src/components/FormSection';
import { usePurchaseOrders } from '../../api/hooks/usePurchaseOrders';
import useUser from '@auth/useUser';
import { getGSTType } from '@/utils/common';

export default function PurchaseInvoiceForm() {
	// const {user} = useAuth();
	const { data: user, signOut, isGuest } = useUser();
	const methods = useFormContext();
	const { control, watch, setValue, formState } = methods;
	const { errors } = formState;

	const itemsFieldArray = useFieldArray({ control, name: 'items' });
	const chargesFieldArray = useFieldArray({ control, name: 'charges' });

	// ----------------------
	// Fetch Data
	// ----------------------
	const { data: suppliers = [] } = useSuppliers();
	const { data: products = [] } = useProducts();
	const { data: uoms = [] } = useUoms();
	const { data: taxes = [] } = useTaxes();
	// const { data: purchaseOrders } = usePurchaseOrders(1, 10);
	const { data: purchaseOrders } = usePurchaseOrders(null, 0, {});

	const selectedSupplier = watch('supplier');
	const selectedSupplierObj = suppliers.find((s) => s.id === selectedSupplier);
	const selectedPOId = watch('purchase_order');
	// console.log('Selected purchase_order:', selectedPOId);
	const items = watch('items'); // full item objects
	// Only approved GRNs for selected supplier are eligible for invoicing
	const { data: approvedGRNs, isLoading } = useGRNs({
		status: 'approved',
		supplier: selectedSupplier
	});

	const selectedGRNs = watch('grns') || [];

	// console.log('FOrm Values', watch());
	// ----------------------
	// AUTO TAX SET (GST)
	// ----------------------
	useEffect(() => {
		if (!selectedPOId) return;

		const po = purchaseOrders?.results?.find((p) => p.id === selectedPOId);

		if (!po) return;

		const gstType = getGSTType(user?.default_company?.gst_no, po.billing_address_detail.gst_no);

		(items || []).forEach((item, index) => {
			const product = products.find((p) => p.id === item.product);

			if (!product) return;

			let filteredTaxes = product.taxes || [];

			if (gstType === 'intra') {
				filteredTaxes = taxes.filter((t) => t.tax_type === 'cgst' || t.tax_type === 'sgst').map((t) => t.id);
			} else {
				filteredTaxes = taxes.filter((t) => t.tax_type === 'igst').map((t) => t.id);
			}

			// console.log(
			// 	`Setting taxes for item ${index} (Product: ${product.name}) based on GST type (${gstType}):`,
			// 	filteredTaxes
			// );
			setValue(`items.${index}.taxes`, filteredTaxes);
		});
	}, [selectedSupplier, selectedGRNs, selectedPOId]);

	useEffect(() => {
		if (!selectedPOId) return;

		const po = purchaseOrders?.results?.find((p) => p.id === selectedPOId);

		if (!po) return;

		// Update rate of existing items if product exists in PO
		(items || []).forEach((item, index) => {
			const poItem = po.items.find((pItem) => pItem.product === item.product);

			if (poItem) {
				setValue(`items.${index}.rate`, poItem.rate || 0);
			}
		});

		recalcTotals();
	}, [selectedPOId, purchaseOrders, items]);

	// ----------------------
	// Prefill Items from Multiple GRNs
	// ----------------------
	const prefillFromGRNs = (grns) => {
		// console.log('Selected GRNs for prefill:', grns);
		itemsFieldArray.remove();

		const mergedMap = {};

		grns.forEach((grn) => {
			grn.items.forEach((item) => {
				const key = `${item.product}-${item.uom}`;

				if (!mergedMap[key]) {
					// First time seeing this product+uom: initialise with 0, then add below
					mergedMap[key] = {
						product: item.product,
						quantity: 0,
						rate: item.rate,
						uom: item.uom || ''
					};
				}

				// Always accumulate — works correctly for both first and subsequent GRNs
				mergedMap[key].quantity += Number(item.quantity_received || 0);
			});
		});

		Object.values(mergedMap).forEach((item) => itemsFieldArray.append(item));

		// Auto-set PO if all GRNs belong to the same PO
		const poSet = new Set(grns.map((g) => g.purchase_order));

		if (poSet.size === 1) setValue('purchase_order', grns[0]?.purchase_order || null);

		recalcTotals();
	};

	// ----------------------
	// Calculate Item Amount
	// ----------------------
	const calculateItemAmount = (index: number) => {
		const item = watch(`items.${index}`) || {};
		const base = Number(item.quantity || 0) * Number(item.rate || 0);
		let taxAmount = 0;

		if (item.taxes?.length) {
			for (const taxId of item.taxes) {
				const tax = taxes.find((t) => t.id === taxId);
				taxAmount += base * (tax?.rate / 100);
			}
		}

		return (base + taxAmount).toFixed(2);
	};

	const calculateChargeAmount = (index: number) => {
		const charge = watch(`charges.${index}`) || {};
		const base = Number(charge.rate || 0);
		let taxAmount = 0;

		if (charge.taxes?.length) {
			for (const taxId of charge.taxes) {
				const tax = taxes.find((t) => t.id === taxId);
				taxAmount += base * (tax?.rate / 100);
			}
		}

		return base + taxAmount;
	};

	// ----------------------
	// Recalculate Totals
	// ----------------------
	const recalcTotals = () => {
		const items = watch('items') || [];
		const charges = watch('charges') || [];

		let subtotal = 0;
		let taxTotal = 0;

		// ----------------------------
		// 1️⃣ Calculate Item Totals
		// ----------------------------
		items.forEach((item) => {
			const base = Number(item.quantity || 0) * Number(item.rate || 0);
			subtotal += base;

			if (item.taxes?.length) {
				item.taxes.forEach((taxId: number) => {
					const tax = taxes.find((t) => t.id === taxId);

					if (tax) {
						taxTotal += (base * Number(tax.rate)) / 100;
					}
				});
			}
		});

		// Preserve original subtotal for percentage charges
		const baseForCharges = subtotal;

		// ----------------------------
		// 2️⃣ Apply Charges
		// ----------------------------
		charges.forEach((charge) => {
			if (!charge) return;

			let chargeBase = 0;

			// Fixed or Percentage
			if (charge.calculation_type === 'percentage') {
				chargeBase = (baseForCharges * Number(charge.rate || 0)) / 100;
			} else {
				chargeBase = Number(charge.rate || 0);
			}

			let chargeTax = 0;

			// Apply tax only if taxable
			if (charge.taxable && charge.taxes?.length) {
				charge.taxes.forEach((taxId: number) => {
					const tax = taxes.find((t) => t.id === taxId);

					if (tax) {
						chargeTax += (chargeBase * Number(tax.rate)) / 100;
					}
				});
			}

			// Addition or Deduction
			if (charge.charge_type === 'addition') {
				subtotal += chargeBase;
				taxTotal += chargeTax;
			} else {
				subtotal -= chargeBase;
				taxTotal -= chargeTax;
			}
		});

		// ----------------------------
		// 3️⃣ Final Grand Total
		// ----------------------------
		const grandTotal = subtotal + taxTotal;

		// Prevent negative totals (important for ERP)
		const safeGrandTotal = grandTotal < 0 ? 0 : grandTotal;

		setValue('total_amount', subtotal.toFixed(2));
		setValue('tax_amount', taxTotal.toFixed(2));
		setValue('grand_total', safeGrandTotal.toFixed(2));
	};

	// ----------------------
	// Clear GRNs when supplier changes
	// ----------------------
	useEffect(() => {
		setValue('grns', []);
	}, [selectedSupplier, setValue]);
	// ----------------------
	// Render
	// ----------------------

	return (
		<div className="flex flex-col gap-4 p-4">
			<FormSection title="Supplier & GRNs">
			<div className="flex gap-4">
				<Controller
					name="supplier"
					control={control}
					render={({ field }) => (
						<Autocomplete
							fullWidth
							options={suppliers}
							value={suppliers.find((s) => s.id === field.value) || null}
							onChange={(_, newValue) => field.onChange(newValue?.id ?? undefined)}
							getOptionLabel={(option) => option.name}
							renderInput={(params) => (
								<TextField
									{...params}
									label="Supplier"
									error={!!errors.supplier}
									helperText={errors.supplier?.message as string}
								/>
							)}
						/>
					)}
				/>

				<Controller
					name="grns"
					control={control}
					render={({ field }) => (
						<Autocomplete
							fullWidth
							multiple
							options={approvedGRNs?.results || []}
							value={approvedGRNs?.results?.filter((g) => field.value?.includes(g.id)) || []}
							onChange={(_, newValue) => {
								field.onChange(newValue.map((g) => g.id));
								prefillFromGRNs(newValue);
							}}
							getOptionLabel={(option) => option.grn_number}
							renderInput={(params) => (
								<TextField
									{...params}
									label="Select Approved GRNs"
									error={!!errors.grns}
									helperText={errors.grns?.message as string}
								/>
							)}
						/>
					)}
				/>
			</div>
		</FormSection>

		<FormSection title="Invoice Details">
			<div className="flex gap-4">
				<Controller
					name="supplier_invoice_number"
					control={control}
					render={({ field }) => (
						<TextField
							{...field}
							label="Supplier Invoice Number"
							fullWidth
							error={!!errors.supplier_invoice_number}
							helperText={errors.supplier_invoice_number?.message as string}
						/>
					)}
				/>
				<Controller
				name="supplier_invoice_date"
				control={control}
				render={({ field }) => (
					<DatePicker
						label="Supplier Invoice Date"
						value={field.value ? new Date(field.value) : null}
						onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
						slotProps={{
							textField: {
								fullWidth: true,
								error: !!errors.supplier_invoice_date,
								helperText: errors.supplier_invoice_date?.message as string
							}
						}}
					/>
				)}
			/>
				<Controller
					name="supplier_invoice_amount"
					control={control}
					render={({ field }) => (
						<TextField
							{...field}
							type="number"
							label="Supplier Invoice Amount"
							fullWidth
							InputLabelProps={{ shrink: true }}
							error={!!errors.supplier_invoice_amount}
							helperText={errors.supplier_invoice_amount?.message as string}
						/>
					)}
				/>
				<Controller
					name="purchase_order"
					control={control}
					render={({ field }) => (
						<Autocomplete
							fullWidth
							options={purchaseOrders?.results}
							value={purchaseOrders?.results?.find((po) => po.id === Number(field.value)) || null}
							onChange={(_, newValue) => field.onChange(newValue?.id ?? undefined)}
							getOptionLabel={(option) => option.order_number}
							renderInput={(params) => (
								<TextField
									{...params}
									label="Purchase Order"
									error={!!errors.purchase_order}
									helperText={errors.purchase_order?.message as string}
								/>
							)}
						/>
					)}
				/>
			</div>
		</FormSection>

		<FormSection title="Invoice Items">
			{itemsFieldArray.fields.map((item, index) => (
				<div
					key={`${item.id}-${index}`}
					className="flex items-center gap-4"
				>
					<Controller
						name={`items.${index}.product`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								options={products}
								value={products.find((p) => p.id === field.value) || null}
								// onChange={(_, newValue) => field.onChange(newValue?.id ?? undefined)}
								onChange={(_, newValue) => {
									const productId = newValue?.id ?? undefined;
									field.onChange(productId);

									if (!productId) return;

									const selectedProduct = products.find((p) => p.id === productId);

									if (!selectedProduct) return;

									// 🔥 PRESELECT TAXES FROM PRODUCT MASTER
									setValue(`items.${index}.taxes`, selectedProduct.taxes || []);

									// 🔥 OPTIONAL: Pre-fill rate from product
									if (!watch(`items.${index}.rate`)) {
										setValue(
											`items.${index}.rate`,
											selectedProduct.purchase_price?.toFixed(2) || 0
										);
									}

									recalcTotals();
								}}
								getOptionLabel={(option) => option.name}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Product"
									/>
								)}
							/>
						)}
					/>
					<Controller
						name={`items.${index}.quantity`}
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Quantity"
								type="number"
								onChange={(e) => { field.onChange(e); recalcTotals(); }}
							/>
						)}
					/>
					<Controller
						name={`items.${index}.uom`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								options={uoms}
								value={uoms.find((u) => u.id === field.value) || null}
								onChange={(_, newValue) => field.onChange(newValue?.id ?? undefined)}
								getOptionLabel={(option) => option.name}
								sx={{ width: 120 }}
								renderInput={(params) => (
									<TextField
										{...params}
										label="UOM"
									/>
								)}
							/>
						)}
					/>
					<Controller
						name={`items.${index}.rate`}
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Rate"
								type="number"
								InputLabelProps={{ shrink: true }}
								onChange={(e) => { field.onChange(e); recalcTotals(); }}
							/>
						)}
					/>
					<Controller
						name={`items.${index}.taxes`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								multiple
								options={taxes}
								value={taxes.filter((t) => field.value?.includes(t.id))}
								onChange={(_, newValue) => {
									field.onChange(newValue.map((t) => t.id));
									recalcTotals();
								}}
								getOptionLabel={(option) => option.name}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Taxes"
									/>
								)}
							/>
						)}
					/>
					<TextField
						label="Amount"
						value={calculateItemAmount(index)}
						disabled
					/>
					<Button
						color="error"
						onClick={() => itemsFieldArray.remove(index)}
					>
						Remove
					</Button>
				</div>
			))}
			<Button
				variant="outlined"
				size="small"
				sx={{ mt: 1, alignSelf: 'flex-start' }}
				onClick={() => itemsFieldArray.append({ product: undefined, quantity: 0, rate: 0, taxes: [], uom: undefined })}
			>
				+ Add Item
			</Button>

		</FormSection>

		<FormSection title="Other Charges">

			{chargesFieldArray.fields.map((charge, index) => (
				<div
					key={charge.id}
					className="flex flex-wrap items-center gap-4"
				>
					{/* Name */}
					<Controller
						name={`charges.${index}.name`}
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Charge Name"
							/>
						)}
					/>

					{/* Charge Type */}
					<Controller
						name={`charges.${index}.charge_type`}
						control={control}
						defaultValue="addition"
						render={({ field }) => (
							<TextField
								{...field}
								select
								label="Type"
								SelectProps={{ native: true }}
							>
								<option value="addition">Addition</option>
								<option value="deduction">Deduction</option>
							</TextField>
						)}
					/>

					{/* Calculation Type */}
					<Controller
						name={`charges.${index}.calculation_type`}
						control={control}
						defaultValue="fixed"
						render={({ field }) => (
							<TextField
								{...field}
								select
								label="Calculation"
								SelectProps={{ native: true }}
							>
								<option value="fixed">Fixed</option>
								<option value="percentage">Percentage</option>
							</TextField>
						)}
					/>

					{/* Rate */}
					<Controller
						name={`charges.${index}.rate`}
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Rate"
								type="number"
								onChange={(e) => { field.onChange(e); recalcTotals(); }}
							/>
						)}
					/>

					{/* Taxable */}
					<Controller
						name={`charges.${index}.taxable`}
						control={control}
						defaultValue={false}
						render={({ field }) => (
							<FormControlLabel
								control={
									<Switch
										checked={!!field.value}
										onChange={(e) => field.onChange(e.target.checked)}
									/>
								}
								label="Taxable"
							/>
						)}
					/>

					{/* Taxes */}
					<Controller
						name={`charges.${index}.taxes`}
						control={control}
						render={({ field }) => (
							<Autocomplete
								multiple
								options={taxes}
								value={taxes.filter((t) => field.value?.includes(t.id))}
								onChange={(_, newValue) => {
									field.onChange(newValue.map((t) => t.id));
									recalcTotals();
								}}
								getOptionLabel={(option) => option.name}
								renderInput={(params) => (
									<TextField
										{...params}
										label="Taxes"
									/>
								)}
							/>
						)}
					/>

					{/* Amount (Auto Calculated Preview) */}
					<Controller
						name={`charges.${index}.amount`}
						control={control}
						render={({ field }) => (
							<TextField
								{...field}
								label="Amount"
								value={calculateChargeAmount(index)}
								InputLabelProps={{ shrink: true }} // ✅ fix
								InputProps={{ readOnly: true }} // better than aria-readonly

								// disabled
							/>
						)}
					/>

					<Button
						color="error"
						onClick={() => chargesFieldArray.remove(index)}
					>
						Remove
					</Button>
				</div>
			))}

			<Button
				onClick={() =>
					chargesFieldArray.append({
						name: '',
						charge_type: 'addition',
						calculation_type: 'fixed',
						rate: 0,
						amount: 0,
						taxable: false,
						taxes: []
					})
				}
			>
				+ Add Charge
			</Button>

		</FormSection>

			{/* Totals */}
			<div className="sticky bottom-0 z-10 flex justify-end gap-4 rounded-lg border border-divider bg-white/90 p-3 shadow-md backdrop-blur-sm">
				<TextField
					label="Subtotal"
					value={Number(watch('total_amount') || 0).toFixed(2)}
					disabled
				/>
				<TextField
					label="Tax"
					value={Number(watch('tax_amount') || 0).toFixed(2)}
					disabled
				/>
				<TextField
					label="Grand Total"
					value={Number(watch('grand_total') || 0).toFixed(2)}
					disabled
				/>
			</div>

			<Controller
				name="remarks"
				control={control}
				render={({ field }) => (
					<TextField
						{...field}
						label="Remarks"
						fullWidth
						multiline
						rows={4}
					/>
				)}
			/>
			<PurchaseInvoiceAttachment />
		</div>
	);
}