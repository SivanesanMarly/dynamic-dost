'use client';

import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { zodResolver } from '@hookform/resolvers/zod';
import {
	Autocomplete,
	Box,
	Button,
	Chip,
	IconButton,
	InputAdornment,
	MenuItem,
	Switch,
	TextField,
	Typography
} from '@mui/material';
import { styled } from '@mui/material/styles';
import _ from 'lodash';
import { motion } from 'motion/react';
import { useEffect, useState, ReactNode } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';
import { useCompaniesList } from '@/app/(control-panel)/companies/api/hooks/useCompanies';
import { usePermission } from '@/hooks/usePermission';
import UserHeader from '../ui/users/UserHeader';
import CompanyRoleSelector from '../ui/users/CompanyRoleSelector';
import { useRoles } from '../../api/hooks/useRoles';
import { useUser } from '../../api/hooks/useUser';
import UserModel from '../../api/models/UserModel';
import { UserSchema } from '../../api/schemas';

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

type TileAvatarProps = { label: string; color?: string; size?: number };

const PALETTE = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

/** Deterministic colour from a string so a person keeps the same colour between pages. */
function colorFor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
	return PALETTE[Math.abs(hash) % PALETTE.length];
}

/** Rounded-square initial tile used for users and companies. */
function TileAvatar({ label, color, size = 36 }: TileAvatarProps) {
	const bg = color ?? colorFor(label);
	return (
		<Box
			aria-hidden="true"
			sx={{
				width: size,
				height: size,
				borderRadius: size > 40 ? 3 : 2,
				background: `linear-gradient(135deg, ${bg} 0%, ${bg}cc 100%)`,
				color: '#fff',
				fontWeight: 700,
				fontSize: Math.round(size * 0.4),
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				flexShrink: 0
			}}
		>
			{label?.[0]?.toUpperCase() ?? '?'}
		</Box>
	);
}

type StatusBadgeProps = { active: boolean; activeLabel?: string; inactiveLabel?: string };

/** Compact status pill: coloured dot + label on a soft background. */
function StatusBadge({ active, activeLabel = 'Active', inactiveLabel = 'Inactive' }: StatusBadgeProps) {
	const color = active ? 'success.main' : 'error.main';
	return (
		<Box
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: 0.75,
				px: 1.1,
				height: 24,
				borderRadius: 999,
				fontSize: 12,
				fontWeight: 600,
				color,
				bgcolor: active ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
				whiteSpace: 'nowrap'
			}}
		>
			<Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: color }} />
			{active ? activeLabel : inactiveLabel}
		</Box>
	);
}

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

const accent = ADMIN_ACCENTS.users;

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' }
}));

function UserDetail() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { userId } = routeParams as { userId: string };
	const [showPassword, setShowPassword] = useState(false);

	const { hasPermission } = usePermission();
	const isSuperuser = hasPermission(['superuser']);

	const { data: user, isLoading, isError } = useUser(userId);
	const { data: roles, isLoading: rolesLoading } = useRoles();
	const { data: companies = [], isLoading: companiesLoading } = useCompaniesList();

	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(UserSchema)
	});

	const { reset, watch, control, getValues, setValue } = methods;
	const form = watch();

	useEffect(() => {
		if (userId === 'new') reset(UserModel({}));
	}, [userId, reset]);

	useEffect(() => {
		if (user) {
			const company_role_map: Record<string, number | null> = {};
			user.roles?.forEach((role) => {
				if (role.company_id != null) company_role_map[String(role.company_id)] = role.id;
			});
			reset({
				...user,
				role: user.roles?.[0]?.id ?? null,
				company_ids: user.companies?.map((c) => c.id) ?? [],
				company_role_map
			});
		}
	}, [user, reset]);

	if (isLoading || rolesLoading || (isSuperuser && companiesLoading)) return <FuseLoading />;

	if (isError && userId !== 'new') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center gap-1 p-6 text-center"
			>
				<Typography variant="h5" sx={{ fontWeight: 700 }}>
					We couldn’t find this user
				</Typography>
				<Typography color="text.secondary">They may have been removed, or the link is incorrect.</Typography>
				<Button className="mt-4" component={Link} variant="outlined" to="/apps/users/list" color="inherit">
					Back to users
				</Button>
			</motion.div>
		);
	}

	if (_.isEmpty(form) || (user && routeParams.userId !== String(user.id) && routeParams.userId !== 'new')) {
		return <FuseLoading />;
	}

	const selectedCompanies = companies.filter((c) => ((watch('company_ids') as number[]) ?? []).includes(c.id));
	const isNew = userId === 'new';
	const previewName =
		[watch('first_name'), watch('last_name')].filter(Boolean).join(' ') || (watch('username') as string) || 'New user';

	return (
		<FormProvider {...methods}>
			<Root
				header={<UserHeader />}
				scroll={isMobile ? 'page' : 'content'}
				content={
					<div className="grid grid-cols-1 items-start gap-5 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_340px]">
						{/* ---------- Main column ---------- */}
						<div className="flex min-w-0 flex-col gap-5">
							<FormSectionCard accent={accent} icon="lucide:user" title="User details" subtitle="Name, login and contact information">
								<div className="flex flex-col gap-4">
									<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
										<Controller
											name="first_name"
											control={control}
											render={({ field, fieldState }) => (
												<TextField {...field} value={field.value ?? ''} label="First name" fullWidth autoComplete="given-name" error={!!fieldState.error} helperText={fieldState.error?.message} sx={inputSx} />
											)}
										/>
										<Controller
											name="last_name"
											control={control}
											render={({ field, fieldState }) => (
												<TextField {...field} value={field.value ?? ''} label="Last name" fullWidth autoComplete="family-name" error={!!fieldState.error} helperText={fieldState.error?.message} sx={inputSx} />
											)}
										/>
										<Controller
											name="username"
											control={control}
											render={({ field, fieldState }) => (
												<TextField
													{...field}
													value={field.value ?? ''}
													label="Username"
													fullWidth
													disabled={!isNew}
													error={!!fieldState.error}
													helperText={fieldState.error?.message ?? (isNew ? 'Used to sign in. Cannot be changed later.' : undefined)}
													sx={inputSx}
												/>
											)}
										/>
										<Controller
											name="email"
											control={control}
											render={({ field, fieldState }) => (
												<TextField
													{...field}
													value={field.value ?? ''}
													label="Email"
													type="email"
													fullWidth
													error={!!fieldState.error}
													helperText={fieldState.error?.message}
													sx={inputSx}
													slotProps={{
														input: {
															startAdornment: (
																<InputAdornment position="start">
																	<FuseSvgIcon size={16} className="text-slate-400">lucide:mail</FuseSvgIcon>
																</InputAdornment>
															)
														}
													}}
												/>
											)}
										/>
									</div>

									<Controller
										name="password"
										control={control}
										render={({ field, fieldState }) => (
											<TextField
												{...field}
												value={field.value ?? ''}
												label={isNew ? 'Password' : 'New password'}
												type={showPassword ? 'text' : 'password'}
												fullWidth
												autoComplete="new-password"
												error={!!fieldState.error}
												helperText={fieldState.error?.message ?? (isNew ? undefined : 'Leave blank to keep the current password')}
												sx={inputSx}
												slotProps={{
													input: {
														endAdornment: (
															<InputAdornment position="end">
																<IconButton
																	size="small"
																	edge="end"
																	aria-label={showPassword ? 'Hide password' : 'Show password'}
																	onClick={() => setShowPassword((s) => !s)}
																>
																	<FuseSvgIcon size={16}>{showPassword ? 'lucide:eye-off' : 'lucide:eye'}</FuseSvgIcon>
																</IconButton>
															</InputAdornment>
														)
													}
												}}
											/>
										)}
									/>
								</div>
							</FormSectionCard>

							{!isSuperuser && (
								<FormSectionCard accent={accent} icon="lucide:shield" title="Role" subtitle="What this user is allowed to do">
									<Controller
										name="role"
										control={control}
										render={({ field }) => (
											<TextField
												select
												{...field}
												label="Assigned role"
												fullWidth
												onChange={(e) => field.onChange(Number(e.target.value))}
												value={field.value ?? ''}
												sx={inputSx}
											>
												{roles?.map((role) => (
													<MenuItem key={role.id} value={role.id}>
														{role.display_name || role.name}
													</MenuItem>
												))}
											</TextField>
										)}
									/>
								</FormSectionCard>
							)}

							{isSuperuser && (
								<FormSectionCard
									accent={accent}
									icon="lucide:building-2"
									title="Company access"
									subtitle="Pick the companies this user can open, then set their role in each"
								>
									<div className="flex flex-col gap-5">
										<Controller
											name="company_ids"
											control={control}
											render={({ field }) => {
												const selected = companies.filter((c) => (field.value as number[])?.includes(c.id));
												return (
													<Autocomplete
														multiple
														disableCloseOnSelect
														options={companies}
														getOptionLabel={(option) => option.name}
														value={selected}
														onChange={(_e, newValue) => {
															const newIds = newValue.map((c) => c.id);
															field.onChange(newIds);
															const currentMap = getValues('company_role_map') ?? {};
															const pruned = Object.fromEntries(
																Object.entries(currentMap).filter(([id]) => newIds.includes(Number(id)))
															);
															setValue('company_role_map', pruned, { shouldDirty: true });
														}}
														isOptionEqualToValue={(option, value) => option.id === value.id}
														renderTags={(value, getTagProps) =>
															value.map((option, index) => (
																<Chip
																	label={option.name}
																	size="small"
																	{...getTagProps({ index })}
																	key={option.id}
																	sx={{ borderRadius: 1.25, fontWeight: 600, bgcolor: accent.tint, color: accent.solid }}
																/>
															))
														}
														renderInput={(params) => (
															<TextField {...params} label="Companies" placeholder={selected.length ? '' : 'Select companies'} sx={inputSx} />
														)}
													/>
												);
											}}
										/>

										{selectedCompanies.length > 0 ? (
											<div className="flex flex-col gap-3">
												<Typography sx={{ fontSize: 13, fontWeight: 700 }}>Role in each company</Typography>
												<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
													{selectedCompanies.map((company) => (
														<CompanyRoleSelector key={company.id} company={company} control={control} />
													))}
												</div>
											</div>
										) : (
											<Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
												Select at least one company to assign roles.
											</Typography>
										)}
									</div>
								</FormSectionCard>
							)}
						</div>

						{/* ---------- Side column ---------- */}
						<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
							<Box sx={{ ...cardSx, p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1 }}>
								<TileAvatar label={previewName} size={64} color={accent.solid} />
								<Typography sx={{ fontWeight: 700, fontSize: 16, maxWidth: '100%' }} noWrap>
									{previewName}
								</Typography>
								<Typography sx={{ fontSize: 12.5, color: 'text.secondary', maxWidth: '100%' }} noWrap>
									{(watch('email') as string) || 'No email yet'}
								</Typography>
								<StatusBadge active={!!watch('is_active')} />
							</Box>

							<FormSectionCard accent={accent} icon="lucide:activity" title="Status" subtitle="Control whether this user can sign in">
								<Controller
									name="is_active"
									control={control}
									defaultValue={true}
									render={({ field }) => (
										<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
											<Box>
												<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
													{field.value ? 'Active' : 'Inactive'}
												</Typography>
												<Typography variant="caption" color="text.secondary">
													{field.value ? 'Can sign in and use the system' : 'Blocked from signing in'}
												</Typography>
											</Box>
											<Switch
												checked={!!field.value}
												onChange={(e) => field.onChange(e.target.checked)}
												inputProps={{ 'aria-label': 'User is active' }}
											/>
										</Box>
									)}
								/>
							</FormSectionCard>
						</div>
					</div>
				}
			/>
		</FormProvider>
	);
}

export default UserDetail;
