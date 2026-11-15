'use client';

import React, { ReactNode } from 'react';
import { Controller, useFormContext, useFieldArray } from 'react-hook-form';
import {
	Box,
	Button,
	Chip,
	IconButton,
	InputAdornment,
	MenuItem,
	Switch,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { Company, CompanyFormValues } from '../../api/types';

/* ===== Shared admin UI (kept in this file) ===== */

/**
 * Shared look for the Administration pages (Users, Roles, Companies).
 * One accent per module, everything else (borders, surfaces, text) comes from the MUI theme
 * so light and dark mode both work.
 */
type AdminAccent = {
	/** Solid colour for icons, links and focus */
	solid: string;
	/** Gradient used only on the primary call-to-action and the avatar tile */
	gradient: string;
	gradientHover: string;
	/** Soft background for icon tiles, selected rows, chips */
	tint: string;
	/** Soft border for selected items */
	tintBorder: string;
	/** Glow under the primary button */
	shadow: string;
};

const ADMIN_ACCENTS = {
	users: {
		solid: '#6366f1',
		gradient: 'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)',
		gradientHover: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)',
		tint: 'rgba(99, 102, 241, 0.12)',
		tintBorder: 'rgba(99, 102, 241, 0.45)',
		shadow: 'rgba(79, 70, 229, 0.45)'
	},
	roles: {
		solid: '#8b5cf6',
		gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
		gradientHover: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
		tint: 'rgba(139, 92, 246, 0.12)',
		tintBorder: 'rgba(139, 92, 246, 0.45)',
		shadow: 'rgba(139, 92, 246, 0.45)'
	},
	companies: {
		solid: '#10b981',
		gradient: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
		gradientHover: 'linear-gradient(135deg, #059669 0%, #2563eb 100%)',
		tint: 'rgba(16, 185, 129, 0.12)',
		tintBorder: 'rgba(16, 185, 129, 0.45)',
		shadow: 'rgba(16, 185, 129, 0.45)'
	}
} satisfies Record<string, AdminAccent>;

const cardSx = {
	borderRadius: 3,
	border: 1,
	borderColor: 'divider',
	bgcolor: 'background.paper',
	boxShadow: 'none'
} as const;

/** Shared rounded input look used by every admin form */
const inputSx = { '& .MuiOutlinedInput-root': { borderRadius: 2 } } as const;

type FormSectionCardProps = {
	accent: AdminAccent;
	icon: string;
	title: string;
	subtitle?: string;
	action?: ReactNode;
	children: ReactNode;
};

/** A titled card used to group related fields on the create/edit pages. */
function FormSectionCard({ accent, icon, title, subtitle, action, children }: FormSectionCardProps) {
	return (
		<Box sx={{ ...cardSx, overflow: 'hidden', minWidth: 0 }}>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					flexWrap: 'wrap',
					gap: 1.5,
					px: { xs: 2, sm: 3 },
					py: 2,
					borderBottom: 1,
					borderColor: 'divider'
				}}
			>
				<Box
					sx={{
						width: 34,
						height: 34,
						borderRadius: 2,
						bgcolor: accent.tint,
						color: accent.solid,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						flexShrink: 0
					}}
				>
					<FuseSvgIcon size={17}>{icon}</FuseSvgIcon>
				</Box>
				<Box sx={{ minWidth: 0, flex: '1 1 160px' }}>
					<Typography sx={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{title}</Typography>
					{subtitle && (
						<Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.4 }}>{subtitle}</Typography>
					)}
				</Box>
				{action}
			</Box>
			<Box sx={{ p: { xs: 2, sm: 3 } }}>{children}</Box>
		</Box>
	);
}

/* ===== Page ===== */

const accent = ADMIN_ACCENTS.companies;

interface CompanyFormProps {
	initialData?: Company;
}

const emptyAddress = {
	type: 'billing' as const,
	name: '',
	address_line1: '',
	address_line2: '',
	city: '',
	state: '',
	postal_code: '',
	country: '',
	gst_no: '',
	is_default: false
};

const iconAdornment = (icon: string) => (
	<InputAdornment position="start">
		<FuseSvgIcon size={16} className="text-slate-400">
			{icon}
		</FuseSvgIcon>
	</InputAdornment>
);

function ToggleRow({
	label,
	hint,
	checked,
	onChange
}: {
	label: string;
	hint: string;
	checked: boolean;
	onChange: (v: boolean) => void;
}) {
	return (
		<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
			<Box sx={{ minWidth: 0 }}>
				<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{label}</Typography>
				<Typography variant="caption" color="text.secondary">
					{hint}
				</Typography>
			</Box>
			<Switch checked={checked} onChange={(e) => onChange(e.target.checked)} inputProps={{ 'aria-label': label }} />
		</Box>
	);
}

const CompanyForm: React.FC<CompanyFormProps> = () => {
	const { control, formState } = useFormContext<CompanyFormValues>();
	const { errors } = formState;
	const { fields, append, remove } = useFieldArray({ control, name: 'addresses' });

	const emailField = (name: 'email_purchase_order' | 'email_proforma_invoice' | 'email_sales_invoice' | 'email_delivery', label: string, placeholder: string) => (
		<Controller
			name={name}
			control={control}
			render={({ field }) => (
				<TextField {...field} value={field.value ?? ''} label={label} type="email" fullWidth placeholder={placeholder} sx={inputSx} />
			)}
		/>
	);

	return (
		<div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			{/* ---------- Main column ---------- */}
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard accent={accent} icon="lucide:building-2" title="Company details" subtitle="Identity and contact information">
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Company name is required' }}
							render={({ field }) => (
								<TextField {...field} label="Company name" required fullWidth error={!!errors.name} helperText={errors?.name?.message as string} sx={inputSx} />
							)}
						/>
						<Controller
							name="company_prefix"
							control={control}
							rules={{ required: 'Company prefix is required', maxLength: { value: 10, message: 'Max 10 characters' } }}
							render={({ field }) => (
								<TextField
									{...field}
									label="Company prefix"
									required
									fullWidth
									inputProps={{ maxLength: 10 }}
									error={!!errors.company_prefix}
									helperText={(errors?.company_prefix?.message as string) ?? 'Short code used in document numbers, e.g. ABC'}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="email"
							control={control}
							render={({ field }) => (
								<TextField {...field} value={field.value ?? ''} label="Email" type="email" fullWidth sx={inputSx} slotProps={{ input: { startAdornment: iconAdornment('lucide:mail') } }} />
							)}
						/>
						<Controller
							name="phone"
							control={control}
							render={({ field }) => (
								<TextField {...field} value={field.value ?? ''} label="Phone number" type="tel" fullWidth sx={inputSx} slotProps={{ input: { startAdornment: iconAdornment('lucide:phone') } }} />
							)}
						/>
						<div className="sm:col-span-2">
							<Controller
								name="gst_no"
								control={control}
								render={({ field }) => <TextField {...field} value={field.value ?? ''} label="GST number" fullWidth sx={inputSx} />}
							/>
						</div>
					</div>
				</FormSectionCard>

				<FormSectionCard
					accent={accent}
					icon="lucide:map-pin"
					title="Addresses"
					subtitle="Billing and delivery addresses"
					action={
						<Button
							variant="outlined"
							size="small"
							startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
							onClick={() => append({ ...emptyAddress })}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							Add address
						</Button>
					}
				>
					{fields.length === 0 ? (
						<Box sx={{ py: 5, textAlign: 'center', borderRadius: 2, border: 1, borderStyle: 'dashed', borderColor: 'divider' }}>
							<FuseSvgIcon size={30} className="mb-2 text-slate-300">
								lucide:map-pin-off
							</FuseSvgIcon>
							<Typography sx={{ fontSize: 14, fontWeight: 600 }}>No addresses yet</Typography>
							<Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Add a billing address to print on invoices.</Typography>
						</Box>
					) : (
						<div className="flex flex-col gap-4">
							{fields.map((field, index) => (
								<Box key={field.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 2.5, p: { xs: 2, sm: 2.5 } }}>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
										<Typography sx={{ fontSize: 14, fontWeight: 700, flex: 1 }}>Address {index + 1}</Typography>
										<Controller
											name={`addresses.${index}.is_default`}
											control={control}
											render={({ field: f }) => (
												<Tooltip title="Use as the default address for its type">
													<Chip
														label={f.value ? 'Default' : 'Set as default'}
														size="small"
														onClick={() => f.onChange(!f.value)}
														sx={{
															fontWeight: 600,
															borderRadius: 1.5,
															bgcolor: f.value ? accent.tint : 'action.hover',
															color: f.value ? accent.solid : 'text.secondary'
														}}
													/>
												</Tooltip>
											)}
										/>
										<Tooltip title="Remove address">
											<IconButton size="small" color="error" aria-label={`Remove address ${index + 1}`} onClick={() => remove(index)}>
												<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
											</IconButton>
										</Tooltip>
									</Box>

									<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
										<Controller
											name={`addresses.${index}.type`}
											control={control}
											render={({ field: f }) => (
												<TextField select {...f} label="Type" required fullWidth sx={inputSx}>
													<MenuItem value="billing">Billing</MenuItem>
													<MenuItem value="delivery">Delivery</MenuItem>
												</TextField>
											)}
										/>
										<Controller
											name={`addresses.${index}.name`}
											control={control}
											render={({ field: f }) => <TextField {...f} value={f.value ?? ''} label="Address name" fullWidth sx={inputSx} />}
										/>
										<Controller
											name={`addresses.${index}.address_line1`}
											control={control}
											rules={{ required: 'Address line 1 is required' }}
											render={({ field: f }) => (
												<TextField {...f} label="Address line 1" required fullWidth error={!!errors.addresses?.[index]?.address_line1} helperText={errors.addresses?.[index]?.address_line1?.message} sx={inputSx} />
											)}
										/>
										<Controller
											name={`addresses.${index}.address_line2`}
											control={control}
											render={({ field: f }) => <TextField {...f} value={f.value ?? ''} label="Address line 2" fullWidth sx={inputSx} />}
										/>
										<Controller
											name={`addresses.${index}.city`}
											control={control}
											rules={{ required: 'City is required' }}
											render={({ field: f }) => (
												<TextField {...f} label="City" required fullWidth error={!!errors.addresses?.[index]?.city} helperText={errors.addresses?.[index]?.city?.message} sx={inputSx} />
											)}
										/>
										<Controller
											name={`addresses.${index}.state`}
											control={control}
											rules={{ required: 'State is required' }}
											render={({ field: f }) => (
												<TextField {...f} label="State" required fullWidth error={!!errors.addresses?.[index]?.state} helperText={errors.addresses?.[index]?.state?.message} sx={inputSx} />
											)}
										/>
										<Controller
											name={`addresses.${index}.postal_code`}
											control={control}
											rules={{ required: 'Postal code is required' }}
											render={({ field: f }) => (
												<TextField {...f} label="Postal code" required fullWidth error={!!errors.addresses?.[index]?.postal_code} helperText={errors.addresses?.[index]?.postal_code?.message} sx={inputSx} />
											)}
										/>
										<Controller
											name={`addresses.${index}.country`}
											control={control}
											rules={{ required: 'Country is required' }}
											render={({ field: f }) => (
												<TextField {...f} label="Country" required fullWidth error={!!errors.addresses?.[index]?.country} helperText={errors.addresses?.[index]?.country?.message} sx={inputSx} />
											)}
										/>
										<div className="sm:col-span-2">
											<Controller
												name={`addresses.${index}.gst_no`}
												control={control}
												render={({ field: f }) => <TextField {...f} value={f.value ?? ''} label="GST number" fullWidth sx={inputSx} />}
											/>
										</div>
									</div>
								</Box>
							))}
						</div>
					)}
				</FormSectionCard>
			</div>

			{/* ---------- Side column ---------- */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:activity" title="Status" subtitle="Availability and login default">
					<div className="flex flex-col gap-4">
						<Controller
							name="is_active"
							control={control}
							render={({ field }) => (
								<ToggleRow label="Active" hint="Allow transactions for this company" checked={!!field.value} onChange={field.onChange} />
							)}
						/>
						<Box sx={{ borderTop: 1, borderColor: 'divider' }} />
						<Controller
							name="is_default"
							control={control}
							render={({ field }) => (
								<ToggleRow label="Default company" hint="Pre-select this company on login" checked={!!field.value} onChange={field.onChange} />
							)}
						/>
					</div>
				</FormSectionCard>

				<FormSectionCard accent={accent} icon="lucide:mail" title="Document CC emails" subtitle="Added as CC when a document is emailed">
					<div className="flex flex-col gap-4">
						{emailField('email_purchase_order', 'Purchase order', 'purchase@company.com')}
						{emailField('email_proforma_invoice', 'Proforma invoice', 'sales@company.com')}
						{emailField('email_sales_invoice', 'Sales invoice', 'accounts@company.com')}
						{emailField('email_delivery', 'Delivery order', 'logistics@company.com')}
					</div>
				</FormSectionCard>
			</div>
		</div>
	);
};

export default CompanyForm;
