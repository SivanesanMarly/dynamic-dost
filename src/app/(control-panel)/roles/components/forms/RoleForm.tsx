'use client';

import React, { useMemo, useState, ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import {
	Box,
	Button,
	Checkbox,
	Chip,
	FormControlLabel,
	IconButton,
	InputAdornment,
	Switch,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { Permission, Role } from '../../api/types';
import { usePermissions } from '../../api/hooks/usePermissions';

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

const accent = ADMIN_ACCENTS.roles;

interface RoleFormProps {
	initialData?: Role;
}

const moduleTitle = (m: string) => m.replace(/[-_.]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const RoleForm: React.FC<RoleFormProps> = ({ initialData }) => {
	const { control, formState } = useFormContext();
	const { errors } = formState;
	const { data: permissionsList = [], isLoading: permsLoading } = usePermissions();
	const [query, setQuery] = useState('');

	const groupedPermissions = useMemo(() => {
		const q = query.trim().toLowerCase();
		return permissionsList
			.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.module ?? '').toLowerCase().includes(q))
			.reduce((acc: Record<string, Permission[]>, perm) => {
				const key = perm.module || 'general';
				(acc[key] ??= []).push(perm);
				return acc;
			}, {});
	}, [permissionsList, query]);

	const moduleEntries = Object.entries(groupedPermissions) as [string, Permission[]][];

	return (
		<div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
			{/* ---------- Details + status ---------- */}
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:info" title="Role details" subtitle="Name and description">
					<div className="flex flex-col gap-4">
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Role name is required' }}
							defaultValue={initialData?.name || ''}
							render={({ field }) => (
								<TextField
									{...field}
									label="Role name"
									required
									fullWidth
									error={!!errors.name}
									helperText={(errors?.name?.message as string) ?? 'Internal name, e.g. purchase_manager'}
									sx={inputSx}
									slotProps={{
										input: {
											startAdornment: (
												<InputAdornment position="start">
													<FuseSvgIcon size={16} className="text-slate-400">lucide:tag</FuseSvgIcon>
												</InputAdornment>
											)
										}
									}}
								/>
							)}
						/>
						<Controller
							name="display_name"
							control={control}
							defaultValue={initialData?.display_name || ''}
							render={({ field }) => (
								<TextField {...field} value={field.value ?? ''} label="Display name" fullWidth helperText="How the role appears across the app" sx={inputSx} />
							)}
						/>
						<Controller
							name="description"
							control={control}
							defaultValue={initialData?.description || ''}
							render={({ field }) => (
								<TextField {...field} value={field.value ?? ''} label="Description" fullWidth multiline minRows={3} sx={inputSx} />
							)}
						/>
					</div>
				</FormSectionCard>

				<FormSectionCard accent={accent} icon="lucide:activity" title="Status" subtitle="Turn the role on or off">
					<Controller
						name="is_active"
						control={control}
						defaultValue={initialData?.is_active ?? true}
						render={({ field }) => (
							<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
								<Box>
									<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{field.value ? 'Active' : 'Inactive'}</Typography>
									<Typography variant="caption" color="text.secondary">
										{field.value ? 'Users with this role can access the system' : 'Users with this role are blocked'}
									</Typography>
								</Box>
								<Switch checked={!!field.value} onChange={field.onChange} inputProps={{ 'aria-label': 'Role is active' }} />
							</Box>
						)}
					/>
				</FormSectionCard>
			</div>

			{/* ---------- Permissions ---------- */}
			<Controller
				name="permissions"
				control={control}
				defaultValue={initialData?.permissions || []}
				render={({ field }) => {
					const current: Permission[] = field.value || [];
					const isChecked = (id: string) => current.some((p) => p.id === id);

					const toggleModule = (perms: Permission[], checked: boolean) => {
						if (checked) {
							const add = perms.filter((p) => !isChecked(p.id));
							field.onChange([...current, ...add]);
						} else {
							field.onChange(current.filter((p) => !perms.some((mp) => mp.id === p.id)));
						}
					};

					return (
						<FormSectionCard
							accent={accent}
							icon="lucide:shield-check"
							title="Permissions"
							subtitle={`${current.length} of ${permissionsList.length} selected`}
							action={
								<Box sx={{ display: 'flex', gap: 1 }}>
									<Button size="small" onClick={() => field.onChange([...permissionsList])} disabled={!permissionsList.length} sx={{ textTransform: 'none', fontWeight: 600 }}>
										Select all
									</Button>
									<Button size="small" color="inherit" onClick={() => field.onChange([])} disabled={!current.length} sx={{ textTransform: 'none', fontWeight: 600 }}>
										Clear
									</Button>
								</Box>
							}
						>
							<TextField
								size="small"
								fullWidth
								placeholder="Filter permissions"
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								sx={{ ...inputSx, mb: 2.5 }}
								inputProps={{ 'aria-label': 'Filter permissions' }}
								slotProps={{
									input: {
										startAdornment: (
											<InputAdornment position="start">
												<FuseSvgIcon size={16} className="text-slate-400">lucide:search</FuseSvgIcon>
											</InputAdornment>
										),
										endAdornment: query ? (
											<InputAdornment position="end">
												<IconButton size="small" aria-label="Clear filter" onClick={() => setQuery('')}>
													<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>
												</IconButton>
											</InputAdornment>
										) : undefined
									}
								}}
							/>

							{permsLoading && <Typography color="text.secondary" sx={{ fontSize: 13 }}>Loading permissions…</Typography>}
							{!permsLoading && moduleEntries.length === 0 && (
								<Typography color="text.secondary" sx={{ fontSize: 13, py: 3, textAlign: 'center' }}>
									No permissions match “{query}”.
								</Typography>
							)}

							<div className="flex flex-col gap-5">
								{moduleEntries.map(([module, perms]) => {
									const selectedCount = perms.filter((p) => isChecked(p.id)).length;
									const allChecked = selectedCount === perms.length;
									const someChecked = selectedCount > 0 && !allChecked;

									return (
										<Box key={module}>
											<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25, px: 0.5 }}>
												<Checkbox
													size="small"
													checked={allChecked}
													indeterminate={someChecked}
													onChange={(e) => toggleModule(perms, e.target.checked)}
													inputProps={{ 'aria-label': `Select all ${moduleTitle(module)} permissions` }}
													sx={{ p: 0.5, '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: accent.solid } }}
												/>
												<Typography sx={{ fontWeight: 700, fontSize: 14 }}>{moduleTitle(module)}</Typography>
												<Chip
													label={`${selectedCount}/${perms.length}`}
													size="small"
													sx={{
														ml: 'auto',
														height: 22,
														fontSize: 11.5,
														fontWeight: 700,
														bgcolor: selectedCount ? accent.tint : 'action.hover',
														color: selectedCount ? accent.solid : 'text.secondary',
														borderRadius: 1.25
													}}
												/>
											</Box>

											<Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' } }}>
												{perms.map((perm) => {
													const checked = isChecked(perm.id);
													return (
														<FormControlLabel
															key={perm.id}
															control={
																<Checkbox
																	size="small"
																	checked={checked}
																	onChange={(e) =>
																		field.onChange(
																			e.target.checked ? [...current, perm] : current.filter((p) => p.id !== perm.id)
																		)
																	}
																	sx={{ '&.Mui-checked': { color: accent.solid } }}
																/>
															}
															label={<Typography sx={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{perm.name}</Typography>}
															sx={{
																m: 0,
																px: 1,
																py: 0.5,
																minWidth: 0,
																borderRadius: 2,
																border: 1,
																borderColor: checked ? accent.tintBorder : 'divider',
																bgcolor: checked ? accent.tint : 'transparent',
																transition: 'background-color 150ms ease, border-color 150ms ease',
																'&:hover': { bgcolor: checked ? accent.tint : 'action.hover' }
															}}
														/>
													);
												})}
											</Box>
										</Box>
									);
								})}
							</div>
						</FormSectionCard>
					);
				}}
			/>
		</div>
	);
};

export default RoleForm;
