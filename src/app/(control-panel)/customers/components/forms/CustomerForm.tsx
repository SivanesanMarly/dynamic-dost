import {
	Box, Button, Checkbox, Chip, FormControl, FormControlLabel, FormHelperText,
	IconButton, MenuItem, Stack, TextField, Typography
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.customers;

function CustomerForm() {
	const {
		control,
		watch,
		formState: { errors }
	} = useFormContext();
	const isTaxRegistered = watch('is_tax_registered');

	const { fields: contactFields, append: appendContact, remove: removeContact } = useFieldArray({ control, name: 'contacts' });
	const { fields: addressFields, append: appendAddress, remove: removeAddress } = useFieldArray({ control, name: 'addresses' });

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			{/* ---------- MAIN COLUMN ---------- */}
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard
					accent={accent}
					icon="lucide:info"
					title="Customer identity"
					subtitle="Code, name and legal details"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="customer_code"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Customer code *"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="name"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name *"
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
									label="Legal / trade name"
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
							['phone', 'Phone *'],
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
							onClick={() =>
								appendAddress({
									address_type: 'billing', name: '', address_line1: '', address_line2: '',
									city: '', state: '', country: 'India', postal_code: '', gst_no: '', is_default: false
								})
							}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							Add address
						</Button>
					}
				>
					{errors.addresses && (
						<FormHelperText error sx={{ mb: 1 }}>
							{String((errors.addresses as { message?: string })?.message || 'Address error')}
						</FormHelperText>
					)}
					<Stack spacing={2}>
						{addressFields.map((item, index) => (
							<Box key={item.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 2 }}>
								<Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
									<Controller
										name={`addresses.${index}.address_type`}
										control={control}
										render={({ field }) => (
											<TextField {...field} select label="Type" size="small" sx={{ ...inputSx, minWidth: 130 }}>
												<MenuItem value="billing">
													<Chip label="Billing" size="small" color="primary" />
												</MenuItem>
												<MenuItem value="shipping">
													<Chip label="Shipping" size="small" color="secondary" />
												</MenuItem>
											</TextField>
										)}
									/>
									<Controller
										name={`addresses.${index}.is_default`}
										control={control}
										render={({ field }) => (
											<FormControlLabel
												control={<Checkbox {...field} checked={!!field.value} size="small" />}
												label="Default"
												sx={{ ml: 0 }}
											/>
										)}
									/>
									<Box sx={{ flex: 1 }} />
									<IconButton size="small" color="error" onClick={() => removeAddress(index)}>
										<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
									</IconButton>
								</Stack>
								<Stack spacing={1.5}>
									<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
										<Controller
											name={`addresses.${index}.name`}
											control={control}
											render={({ field }) => (
												<TextField {...field} label="Company / name" size="small" sx={{ ...inputSx, flex: 2 }} />
											)}
										/>
										<Controller
											name={`addresses.${index}.gst_no`}
											control={control}
											render={({ field }) => (
												<TextField {...field} label="GST no" size="small" sx={{ ...inputSx, flex: 1 }} />
											)}
										/>
									</Stack>
									<Controller
										name={`addresses.${index}.address_line1`}
										control={control}
										render={({ field }) => (
											<TextField {...field} label="Address line 1 *" size="small" fullWidth sx={inputSx} />
										)}
									/>
									<Controller
										name={`addresses.${index}.address_line2`}
										control={control}
										render={({ field }) => (
											<TextField {...field} label="Address line 2" size="small" fullWidth sx={inputSx} />
										)}
									/>
									<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
										{(
											[
												['city', 'City *'],
												['state', 'State *'],
												['country', 'Country *'],
												['postal_code', 'Postal code *']
											] as [string, string][]
										).map(([fname, flabel]) => (
											<Controller
												key={fname}
												name={`addresses.${index}.${fname}`}
												control={control}
												render={({ field }) => (
													<TextField {...field} label={flabel} size="small" sx={{ ...inputSx, flex: 1 }} />
												)}
											/>
										))}
									</Stack>
								</Stack>
							</Box>
						))}
						{addressFields.length === 0 && (
							<Box sx={{ py: 3, textAlign: 'center', color: 'text.secondary', fontSize: 13 }}>
								No addresses yet. Click "Add address" to add one.
							</Box>
						)}
					</Stack>
				</FormSectionCard>

				<FormSectionCard
					accent={accent}
					icon="lucide:user-plus"
					title="Contact persons"
					subtitle="Named people at this customer"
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
					<Stack spacing={1.5}>
						{contactFields.map((item, index) => (
							<Stack
								key={item.id}
								direction={{ xs: 'column', sm: 'row' }}
								spacing={1}
								alignItems={{ sm: 'center' }}
								sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 1.5 }}
							>
								<Controller
									name={`contacts.${index}.name`}
									control={control}
									render={({ field }) => (
										<TextField {...field} label="Name *" size="small" sx={{ ...inputSx, flex: 2, minWidth: 140 }} />
									)}
								/>
								<Controller
									name={`contacts.${index}.designation`}
									control={control}
									render={({ field }) => (
										<TextField {...field} label="Designation" size="small" sx={{ ...inputSx, flex: 1.5, minWidth: 120 }} />
									)}
								/>
								<Controller
									name={`contacts.${index}.email`}
									control={control}
									render={({ field }) => (
										<TextField {...field} label="Email" size="small" sx={{ ...inputSx, flex: 2, minWidth: 160 }} />
									)}
								/>
								<Controller
									name={`contacts.${index}.phone`}
									control={control}
									render={({ field }) => (
										<TextField {...field} label="Phone" size="small" sx={{ ...inputSx, flex: 1.5, minWidth: 120 }} />
									)}
								/>
								<Controller
									name={`contacts.${index}.is_primary`}
									control={control}
									render={({ field }) => (
										<FormControlLabel
											control={<Checkbox {...field} checked={!!field.value} size="small" />}
											label="Primary"
											sx={{ mx: 0, whiteSpace: 'nowrap' }}
										/>
									)}
								/>
								<IconButton size="small" color="error" onClick={() => removeContact(index)}>
									<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
								</IconButton>
							</Stack>
						))}
						{contactFields.length === 0 && (
							<Box sx={{ py: 3, textAlign: 'center', color: 'text.secondary', fontSize: 13 }}>
								No contacts yet. Click "Add contact" to add one.
							</Box>
						)}
					</Stack>
				</FormSectionCard>
			</div>

			{/* ---------- SIDE COLUMN ---------- */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:badge-dollar-sign" title="Commercial terms" subtitle="Credit and payment">
					<div className="flex flex-col gap-4">
						<Controller
							name="credit_limit"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Credit limit (₹)"
									type="number"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="payment_terms_days"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Payment terms (days)"
									type="number"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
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
									control={<Checkbox {...field} checked={!!field.value} />}
									label="GST / Tax registered"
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
										label="GSTIN / Tax number"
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

export default CustomerForm;