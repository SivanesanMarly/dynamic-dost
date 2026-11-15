import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import {
	Box, Button, Checkbox, FormControl, FormControlLabel, FormLabel,
	IconButton, MenuItem, TextField
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.suppliers;

function SupplierForm() {
	const { control, watch, formState } = useFormContext();
	const { errors } = formState;
	const isTaxRegistered = watch('is_tax_registered');

	const { fields: contactFields, append: appendContact, remove: removeContact } = useFieldArray({ control, name: 'contacts' });
	const { fields: addressFields, append: appendAddress, remove: removeAddress } = useFieldArray({ control, name: 'addresses' });

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			{/* ---------- Main column ---------- */}
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard
					accent={accent}
					icon="lucide:info"
					title="Supplier identity"
					subtitle="Code, name and legal details"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="supplier_code"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Supplier code"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'Auto-generated'}
									slotProps={{ input: { readOnly: true } }}
									sx={{ ...inputSx, '& .MuiInputBase-root': { bgcolor: 'action.hover' } }}
								/>
							)}
						/>
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Name is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name"
									required autoFocus fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="legal_name"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Legal name"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="status"
							control={control}
							render={({ field }) => (
								<TextField {...field} select label="Status" fullWidth sx={inputSx}>
									<MenuItem value="active">Active</MenuItem>
									<MenuItem value="inactive">Inactive</MenuItem>
									<MenuItem value="blocked">Blocked</MenuItem>
								</TextField>
							)}
						/>
					</div>
				</FormSectionCard>

				<FormSectionCard
					accent={accent}
					icon="lucide:phone"
					title="Contact"
					subtitle="Email, phone and website"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						{[
							['email', 'Email'],
							['phone', 'Phone'],
							['website', 'Website']
						].map(([n, label]) => (
							<Controller
								key={n}
								name={n}
								control={control}
								render={({ field, fieldState }) => (
									<TextField
										{...field}
										label={label}
										fullWidth
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									/>
								)}
							/>
						))}
					</div>
				</FormSectionCard>

				<FormSectionCard
					accent={accent}
					icon="lucide:map-pin"
					title="Addresses"
					subtitle="Billing and shipping locations"
					action={
						<Button
							size="small"
							variant="outlined"
							startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
							onClick={() => appendAddress({
								address_type: 'billing', name: '', address_line1: '', address_line2: '',
								city: '', state: '', country: '', postal_code: '', gst_no: '', is_default: false
							})}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							Add address
						</Button>
					}
				>
					{addressFields.length === 0 && (
						<Box sx={{ py: 3, textAlign: 'center', color: 'text.secondary', fontSize: 13 }}>
							No addresses yet. Click "Add address" to add one.
						</Box>
					)}
					<div className="flex flex-col gap-3">
						{addressFields.map((item, index) => (
							<div key={item.id} className="grid grid-cols-1 gap-3 rounded-xl border p-4 md:grid-cols-3" style={{ borderColor: 'divider' }}>
								<Controller
									name={`addresses.${index}.address_type`}
									control={control}
									render={({ field }) => (
										<TextField {...field} select label="Type" sx={inputSx}>
											<MenuItem value="billing">Billing</MenuItem>
											<MenuItem value="shipping">Shipping</MenuItem>
										</TextField>
									)}
								/>
								<Controller
									name={`addresses.${index}.name`}
									control={control}
									render={({ field }) => <TextField {...field} label="Company name" sx={inputSx} />}
								/>
								<Controller
									name={`addresses.${index}.gst_no`}
									control={control}
									render={({ field }) => <TextField {...field} label="GST no" sx={inputSx} />}
								/>
								{[
									['address_line1', 'Address line 1'],
									['address_line2', 'Address line 2'],
									['city', 'City'],
									['state', 'State'],
									['country', 'Country'],
									['postal_code', 'Postal code']
								].map(([n, label]) => (
									<Controller
										key={n}
										name={`addresses.${index}.${n}`}
										control={control}
										render={({ field }) => <TextField {...field} label={label} sx={inputSx} />}
									/>
								))}
								<Controller
									name={`addresses.${index}.is_default`}
									control={control}
									render={({ field }) => (
										<FormControlLabel
											control={<Checkbox {...field} checked={field.value || false} size="small" />}
											label="Default"
										/>
									)}
								/>
								<Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
									<IconButton size="small" color="error" onClick={() => removeAddress(index)}>
										<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
									</IconButton>
								</Box>
							</div>
						))}
					</div>
				</FormSectionCard>

				<FormSectionCard
					accent={accent}
					icon="lucide:user-plus"
					title="Contact persons"
					subtitle="Named people at this supplier"
					action={
						<Button
							size="small"
							variant="outlined"
							startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
							onClick={() => appendContact({ name: '', designation: '', email: '', phone: '', is_primary: false })}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							Add contact
						</Button>
					}
				>
					{contactFields.length === 0 && (
						<Box sx={{ py: 3, textAlign: 'center', color: 'text.secondary', fontSize: 13 }}>
							No contacts yet. Click "Add contact" to add one.
						</Box>
					)}
					<div className="flex flex-col gap-3">
						{contactFields.map((item, index) => (
							<div key={item.id} className="grid grid-cols-1 gap-2 md:grid-cols-5">
								{['name', 'designation', 'email', 'phone'].map((n) => (
									<Controller
										key={n}
										name={`contacts.${index}.${n}`}
										control={control}
										render={({ field }) => (
											<TextField {...field} placeholder={n} sx={inputSx} />
										)}
									/>
								))}
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
									<IconButton size="small" color="error" onClick={() => removeContact(index)}>
										<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
									</IconButton>
								</Box>
							</div>
						))}
					</div>
				</FormSectionCard>
			</div>

			{/* ---------- Side column ---------- */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:badge-dollar-sign" title="Commercial terms" subtitle="Credit and payment">
					<div className="flex flex-col gap-4">
						<Controller
							name="credit_limit"
							control={control}
							render={({ field }) => (
								<TextField {...field} label="Credit limit" type="number" fullWidth sx={inputSx} />
							)}
						/>
						<Controller
							name="payment_terms_days"
							control={control}
							render={({ field }) => (
								<TextField {...field} label="Payment terms (days)" type="number" fullWidth sx={inputSx} />
							)}
						/>
					</div>
				</FormSectionCard>

				<FormSectionCard accent={accent} icon="lucide:file-badge" title="Tax" subtitle="Registration details">
					<div className="flex flex-col gap-3">
						<Controller
							name="is_tax_registered"
							control={control}
							render={({ field }) => (
								<FormControlLabel
									control={<Checkbox {...field} checked={field.value || false} />}
									label="Tax registered"
								/>
							)}
						/>
						{isTaxRegistered && (
							<Controller
								name="tax_number"
								control={control}
								render={({ field, fieldState }) => (
									<TextField
										{...field}
										label="Tax number"
										fullWidth
										error={!!fieldState.error}
										helperText={fieldState.error?.message}
										sx={inputSx}
									/>
								)}
							/>
						)}
					</div>
				</FormSectionCard>

				<FormSectionCard accent={accent} icon="lucide:landmark" title="Bank" subtitle="For supplier payouts">
					<div className="flex flex-col gap-4">
						{[
							['bank_name', 'Bank name'],
							['bank_account_number', 'Account number'],
							['bank_ifsc_swift', 'IFSC / SWIFT']
						].map(([n, label]) => (
							<Controller
								key={n}
								name={n}
								control={control}
								render={({ field }) => <TextField {...field} label={label} fullWidth sx={inputSx} />}
							/>
						))}
					</div>
				</FormSectionCard>

				<FormSectionCard accent={accent} icon="lucide:file-text" title="Notes" subtitle="Internal remarks">
					<Controller
						name="notes"
						control={control}
						render={({ field }) => (
							<TextField {...field} multiline rows={4} fullWidth sx={inputSx} />
						)}
					/>
				</FormSectionCard>
			</div>
		</div>
	);
}

export default SupplierForm;