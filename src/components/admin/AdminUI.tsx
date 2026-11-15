// src/components/admin/AdminUI.tsx
'use client';

import React, { ReactNode } from 'react';
import {
	Box, Button, ButtonProps, Chip, CircularProgress, Dialog, DialogActions,
	DialogContent, DialogTitle, IconButton, InputAdornment, MenuItem,
	Paper, Select, Skeleton, TextField, Tooltip, Typography, ButtonBase
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';

/* ============================================================
 * ACCENTS
 * ============================================================ */
export type AdminAccent = {
	solid: string;
	gradient: string;
	gradientHover: string;
	tint: string;
	tintBorder: string;
	shadow: string;
};

export const ADMIN_ACCENTS = {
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
	},
	products: {
		solid: '#0ea5e9',
		gradient: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',
		gradientHover: 'linear-gradient(135deg, #0284c7 0%, #4f46e5 100%)',
		tint: 'rgba(14, 165, 233, 0.12)',
		tintBorder: 'rgba(14, 165, 233, 0.45)',
		shadow: 'rgba(14, 165, 233, 0.45)'
	},
	uoms: {
		solid: '#f59e0b',
		gradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
		gradientHover: 'linear-gradient(135deg, #d97706 0%, #dc2626 100%)',
		tint: 'rgba(245, 158, 11, 0.14)',
		tintBorder: 'rgba(245, 158, 11, 0.45)',
		shadow: 'rgba(245, 158, 11, 0.45)'
	},
	categories: {
		solid: '#06b6d4',
		gradient: 'linear-gradient(135deg, #06b6d4 0%, #0ea5e9 100%)',
		gradientHover: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
		tint: 'rgba(6, 182, 212, 0.12)',
		tintBorder: 'rgba(6, 182, 212, 0.45)',
		shadow: 'rgba(6, 182, 212, 0.45)'
	},
	gallery: {
		solid: '#ec4899',
		gradient: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
		gradientHover: 'linear-gradient(135deg, #db2777 0%, #7c3aed 100%)',
		tint: 'rgba(236, 72, 153, 0.12)',
		tintBorder: 'rgba(236, 72, 153, 0.45)',
		shadow: 'rgba(236, 72, 153, 0.45)'
	},
		suppliers: {
		solid: '#6366f1',
		gradient: 'linear-gradient(135deg, #6366f1 0%, #0ea5e9 100%)',
		gradientHover: 'linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)',
		tint: 'rgba(99, 102, 241, 0.12)',
		tintBorder: 'rgba(99, 102, 241, 0.45)',
		shadow: 'rgba(99, 102, 241, 0.45)'
	},
	supplierRates: {
		solid: '#10b981',
		gradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
		gradientHover: 'linear-gradient(135deg, #059669 0%, #0891b2 100%)',
		tint: 'rgba(16, 185, 129, 0.12)',
		tintBorder: 'rgba(16, 185, 129, 0.45)',
		shadow: 'rgba(16, 185, 129, 0.45)'
	},
	customers: {
		solid: '#8b5cf6',
		gradient: 'linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%)',
		gradientHover: 'linear-gradient(135deg, #7c3aed 0%, #0891b2 100%)',
		tint: 'rgba(139, 92, 246, 0.12)',
		tintBorder: 'rgba(139, 92, 246, 0.45)',
		shadow: 'rgba(139, 92, 246, 0.45)'
	},
	customerRates: {
		solid: '#0ea5e9',
		gradient: 'linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 100%)',
		gradientHover: 'linear-gradient(135deg, #0284c7 0%, #7c3aed 100%)',
		tint: 'rgba(14, 165, 233, 0.12)',
		tintBorder: 'rgba(14, 165, 233, 0.45)',
		shadow: 'rgba(14, 165, 233, 0.45)'
	},
	salesOrders: {
		solid: '#f97316',
		gradient: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
		gradientHover: 'linear-gradient(135deg, #ea580c 0%, #db2777 100%)',
		tint: 'rgba(249, 115, 22, 0.12)',
		tintBorder: 'rgba(249, 115, 22, 0.45)',
		shadow: 'rgba(249, 115, 22, 0.45)'
	},
	proformaInvoices: {
		solid: '#C17327',
		gradient: 'linear-gradient(135deg, #C17327 0%, #f59e0b 100%)',
		gradientHover: 'linear-gradient(135deg, #a05c1c 0%, #d97706 100%)',
		tint: 'rgba(193, 115, 39, 0.12)',
		tintBorder: 'rgba(193, 115, 39, 0.45)',
		shadow: 'rgba(193, 115, 39, 0.45)'
	},
		inventory: {
		solid: '#0d9488',
		gradient: 'linear-gradient(135deg, #0d9488 0%, #0ea5e9 100%)',
		gradientHover: 'linear-gradient(135deg, #0f766e 0%, #0284c7 100%)',
		tint: 'rgba(13, 148, 136, 0.12)',
		tintBorder: 'rgba(13, 148, 136, 0.45)',
		shadow: 'rgba(13, 148, 136, 0.45)'
	},
	warehouses: {
		solid: '#14b8a6',
		gradient: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
		gradientHover: 'linear-gradient(135deg, #0d9488 0%, #0891b2 100%)',
		tint: 'rgba(20, 184, 166, 0.12)',
		tintBorder: 'rgba(20, 184, 166, 0.45)',
		shadow: 'rgba(20, 184, 166, 0.45)'
	},
	departments: {
		solid: '#06b6d4',
		gradient: 'linear-gradient(135deg, #06b6d4 0%, #0ea5e9 100%)',
		gradientHover: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
		tint: 'rgba(6, 182, 212, 0.12)',
		tintBorder: 'rgba(6, 182, 212, 0.45)',
		shadow: 'rgba(6, 182, 212, 0.45)'
	},
	stockTransfers: {
		solid: '#f59e0b',
		gradient: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
		gradientHover: 'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
		tint: 'rgba(245, 158, 11, 0.14)',
		tintBorder: 'rgba(245, 158, 11, 0.45)',
		shadow: 'rgba(245, 158, 11, 0.45)'
	},
	openingStock: {
		solid: '#8b5cf6',
		gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
		gradientHover: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
		tint: 'rgba(139, 92, 246, 0.12)',
		tintBorder: 'rgba(139, 92, 246, 0.45)',
		shadow: 'rgba(139, 92, 246, 0.45)'
	},
	employeeAccess: {
		solid: '#ef4444',
		gradient: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
		gradientHover: 'linear-gradient(135deg, #dc2626 0%, #ea580c 100%)',
		tint: 'rgba(239, 68, 68, 0.12)',
		tintBorder: 'rgba(239, 68, 68, 0.45)',
		shadow: 'rgba(239, 68, 68, 0.45)'
	},
	reports: {
		solid: '#0ea5e9',
		gradient: 'linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 100%)',
		gradientHover: 'linear-gradient(135deg, #0284c7 0%, #7c3aed 100%)',
		tint: 'rgba(14, 165, 233, 0.12)',
		tintBorder: 'rgba(14, 165, 233, 0.45)',
		shadow: 'rgba(14, 165, 233, 0.45)'
	},
	advancedStock: {
		solid: '#7c3aed',
		gradient: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
		gradientHover: 'linear-gradient(135deg, #6d28d9 0%, #db2777 100%)',
		tint: 'rgba(124, 58, 237, 0.12)',
		tintBorder: 'rgba(124, 58, 237, 0.45)',
		shadow: 'rgba(124, 58, 237, 0.45)'
	},
		production: {
		solid: '#f97316',
		gradient: 'linear-gradient(135deg, #f97316 0%, #ef4444 100%)',
		gradientHover: 'linear-gradient(135deg, #ea580c 0%, #dc2626 100%)',
		tint: 'rgba(249, 115, 22, 0.12)',
		tintBorder: 'rgba(249, 115, 22, 0.45)',
		shadow: 'rgba(249, 115, 22, 0.45)'
	},
	delivery: {
		solid: '#6366f1',
		gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
		gradientHover: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
		tint: 'rgba(99, 102, 241, 0.12)',
		tintBorder: 'rgba(99, 102, 241, 0.45)',
		shadow: 'rgba(99, 102, 241, 0.45)'
	},
	packing: {
		solid: '#0ea5e9',
		gradient: 'linear-gradient(135deg, #0ea5e9 0%, #06b6d4 100%)',
		gradientHover: 'linear-gradient(135deg, #0284c7 0%, #0891b2 100%)',
		tint: 'rgba(14, 165, 233, 0.12)',
		tintBorder: 'rgba(14, 165, 233, 0.45)',
		shadow: 'rgba(14, 165, 233, 0.45)'
	},
	preDelivery: {
		solid: '#f59e0b',
		gradient: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
		gradientHover: 'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
		tint: 'rgba(245, 158, 11, 0.14)',
		tintBorder: 'rgba(245, 158, 11, 0.45)',
		shadow: 'rgba(245, 158, 11, 0.45)'
	},
	jobWork: {
		solid: '#8b5cf6',
		gradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
		gradientHover: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)',
		tint: 'rgba(139, 92, 246, 0.12)',
		tintBorder: 'rgba(139, 92, 246, 0.45)',
		shadow: 'rgba(139, 92, 246, 0.45)'
	},
	salesInvoice: {
		solid: '#10b981',
		gradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
		gradientHover: 'linear-gradient(135deg, #059669 0%, #0891b2 100%)',
		tint: 'rgba(16, 185, 129, 0.12)',
		tintBorder: 'rgba(16, 185, 129, 0.45)',
		shadow: 'rgba(16, 185, 129, 0.45)'
	},
	salesPrint: {
		solid: '#8b5cf6',
		gradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
		gradientHover: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)',
		tint: 'rgba(139, 92, 246, 0.12)',
		tintBorder: 'rgba(139, 92, 246, 0.45)',
		shadow: 'rgba(139, 92, 246, 0.45)'
	},
		accounts: {
		solid: '#0891b2',
		gradient: 'linear-gradient(135deg, #0891b2 0%, #6366f1 100%)',
		gradientHover: 'linear-gradient(135deg, #0e7490 0%, #4f46e5 100%)',
		tint: 'rgba(8, 145, 178, 0.12)',
		tintBorder: 'rgba(8, 145, 178, 0.45)',
		shadow: 'rgba(8, 145, 178, 0.45)'
	},
} satisfies Record<string, AdminAccent>;

export const cardSx = {
	borderRadius: 3,
	border: 1,
	borderColor: 'divider',
	bgcolor: 'background.paper',
	boxShadow: 'none'
} as const;

export const inputSx = { '& .MuiOutlinedInput-root': { borderRadius: 2 } } as const;

/* ============================================================
 * FORM SECTION CARD
 * ============================================================ */
export type FormSectionCardProps = {
	accent: AdminAccent;
	icon: string;
	title: string;
	subtitle?: string;
	action?: ReactNode;
	children: ReactNode;
};

export function FormSectionCard({ accent, icon, title, subtitle, action, children }: FormSectionCardProps) {
	return (
		<Box sx={{ ...cardSx, overflow: 'hidden', minWidth: 0 }}>
			<Box
				sx={{
					display: 'flex', alignItems: 'center', flexWrap: 'wrap',
					gap: 1.5, px: { xs: 2, sm: 3 }, py: 2,
					borderBottom: 1, borderColor: 'divider'
				}}
			>
				<Box
					sx={{
						width: 34, height: 34, borderRadius: 2, bgcolor: accent.tint,
						color: accent.solid, display: 'flex', alignItems: 'center',
						justifyContent: 'center', flexShrink: 0
					}}
				>
					<FuseSvgIcon size={17}>{icon}</FuseSvgIcon>
				</Box>
				<Box sx={{ minWidth: 0, flex: '1 1 160px' }}>
					<Typography sx={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{title}</Typography>
					{subtitle && (
						<Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.4 }}>
							{subtitle}
						</Typography>
					)}
				</Box>
				{action}
			</Box>
			<Box sx={{ p: { xs: 2, sm: 3 } }}>{children}</Box>
		</Box>
	);
}

/* ============================================================
 * GRADIENT BUTTON
 * ============================================================ */
export type GradientButtonProps = ButtonProps & { accent: AdminAccent; to?: string };

export function GradientButton({ accent, sx, ...rest }: GradientButtonProps) {
	return (
		<Button
			variant="contained"
			disableElevation
			{...rest}
			sx={[
				{
					borderRadius: 2.5, px: 2.5, height: 40,
					fontWeight: 600, textTransform: 'none', whiteSpace: 'nowrap',
					color: '#fff', background: accent.gradient,
					boxShadow: `0 8px 20px -10px ${accent.shadow}`,
					'&:hover': { background: accent.gradientHover },
					'&.Mui-disabled': { opacity: 0.55, color: '#fff', background: accent.gradient }
				},
				...(Array.isArray(sx) ? sx : [sx])
			]}
		/>
	);
}

/* ============================================================
 * ADMIN PAGE HEADER
 * ============================================================ */
export type AdminPageHeaderProps = {
	accent: AdminAccent;
	icon?: string;
	avatarText?: string;
	title: string;
	subtitle?: string;
	actions?: ReactNode;
	/** smaller side padding (used by Purchases / Inventory pages) */
	dense?: boolean;
};

export function AdminPageHeader({ accent, icon, avatarText, title, subtitle, actions, dense }: AdminPageHeaderProps) {
	return (
		<div className={dense ? 'flex w-full flex-col px-2 pt-3 pb-2 sm:px-3' : 'flex w-full flex-col px-4 pt-4 pb-3 sm:px-6'}>
			<PageBreadcrumb className="mb-3 max-w-full" />
			<div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
				<motion.div
					className="flex min-w-0 items-center gap-3"
					initial={{ opacity: 0, y: 6 }}
					animate={{ opacity: 1, y: 0, transition: { duration: 0.25 } }}
				>
					<Box
						sx={{
							width: 44, height: 44, borderRadius: 2.5, bgcolor: accent.tint,
							color: accent.solid, display: 'flex', alignItems: 'center',
							justifyContent: 'center', flexShrink: 0, fontWeight: 800,
							fontSize: 17, border: '1px solid', borderColor: accent.tintBorder
						}}
					>
						{avatarText ? avatarText : icon ? <FuseSvgIcon size={22}>{icon}</FuseSvgIcon> : null}
					</Box>
					<div className="flex min-w-0 flex-col gap-1">
						<Typography className="truncate text-xl leading-tight font-bold tracking-tight sm:text-2xl">
							{title}
						</Typography>
						{subtitle && (
							<Typography className="truncate text-[13px] leading-snug text-slate-500 dark:text-slate-400">
								{subtitle}
							</Typography>
						)}
					</div>
				</motion.div>
				{actions && (
					<div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end [&>*]:flex-1 sm:[&>*]:flex-none">
						{actions}
					</div>
				)}
			</div>
		</div>
	);
}

/* ============================================================
 * TILE AVATAR
 * ============================================================ */
const PALETTE = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function colorFor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
	return PALETTE[Math.abs(hash) % PALETTE.length];
}

export type TileAvatarProps = { label: string; color?: string; size?: number; icon?: string };

export function TileAvatar({ label, color, size = 36, icon }: TileAvatarProps) {
	const bg = color ?? colorFor(label);
	return (
		<Box
			aria-hidden="true"
			sx={{
				width: size, height: size,
				borderRadius: size > 40 ? 3 : 2,
				background: `linear-gradient(135deg, ${bg} 0%, ${bg}cc 100%)`,
				color: '#fff', fontWeight: 700, fontSize: Math.round(size * 0.4),
				display: 'flex', alignItems: 'center', justifyContent: 'center',
				flexShrink: 0
			}}
		>
			{icon ? <FuseSvgIcon size={Math.round(size * 0.5)}>{icon}</FuseSvgIcon> : (label?.[0]?.toUpperCase() ?? '?')}
		</Box>
	);
}

/* ============================================================
 * STATUS BADGE
 * ============================================================ */
export type StatusBadgeProps = { active: boolean; activeLabel?: string; inactiveLabel?: string };

export function StatusBadge({ active, activeLabel = 'Active', inactiveLabel = 'Inactive' }: StatusBadgeProps) {
	const color = active ? 'success.main' : 'error.main';
	return (
		<Box
			sx={{
				display: 'inline-flex', alignItems: 'center', gap: 0.75,
				px: 1.1, height: 24, borderRadius: 999, fontSize: 12,
				fontWeight: 600, color,
				bgcolor: active ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
				whiteSpace: 'nowrap'
			}}
		>
			<Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: color }} />
			{active ? activeLabel : inactiveLabel}
		</Box>
	);
}

/* ============================================================
 * KPI TILE
 * ============================================================ */
export type KpiTileProps = {
	icon: string;
	label: string;
	value: string | number;
	color: string;
	tint: string;
	hint?: string;
	isLoading?: boolean;
};

export function KpiTile({ icon, label, value, color, tint, hint, isLoading }: KpiTileProps) {
	return (
		<Box sx={{ ...cardSx, display: 'flex', alignItems: 'center', gap: 1.75, p: 2, minWidth: 0 }}>
			<Box
				sx={{
					width: 42, height: 42, borderRadius: 2, bgcolor: tint, color,
					display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
				}}
			>
				<FuseSvgIcon size={20}>{icon}</FuseSvgIcon>
			</Box>
			<Box sx={{ minWidth: 0 }}>
				<Typography sx={{ fontSize: 12.5, fontWeight: 500, color: 'text.secondary', lineHeight: 1.3 }} noWrap>
					{label}
				</Typography>
				{isLoading ? (
					<Skeleton width={44} height={30} />
				) : (
					<Typography sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.01em' }}>
						{value}
					</Typography>
				)}
				{hint && !isLoading && (
					<Typography sx={{ fontSize: 11, color: 'text.disabled', lineHeight: 1.3 }} noWrap>
						{hint}
					</Typography>
				)}
			</Box>
		</Box>
	);
}

/* ============================================================
 * MOBILE LIST ITEM
 * ============================================================ */
export type MobileListItemProps = {
	leading: ReactNode;
	children: ReactNode;
	trailing?: ReactNode;
	onClick?: () => void;
	ariaLabel?: string;
};

export function MobileListItem({ leading, children, trailing, onClick, ariaLabel }: MobileListItemProps) {
	return (
		<Box
			sx={{
				display: 'flex', alignItems: 'stretch',
				borderBottom: 1, borderColor: 'divider',
				'&:last-of-type': { borderBottom: 0 }
			}}
		>
			<ButtonBase
				onClick={onClick}
				disabled={!onClick}
				aria-label={ariaLabel}
				sx={{
					flex: 1, minWidth: 0, display: 'flex',
					alignItems: 'flex-start', justifyContent: 'flex-start',
					textAlign: 'left', gap: 1.5, p: 2,
					'&:hover': { bgcolor: 'action.hover' },
					'&.Mui-disabled': { opacity: 1 }
				}}
			>
				{leading}
				<Box sx={{ minWidth: 0, flex: 1 }}>{children}</Box>
				{onClick && !trailing && (
					<FuseSvgIcon size={16} className="mt-2.5 shrink-0 text-slate-400">
						lucide:chevron-right
					</FuseSvgIcon>
				)}
			</ButtonBase>
			{trailing && <Box sx={{ display: 'flex', alignItems: 'center', pr: 1 }}>{trailing}</Box>}
		</Box>
	);
}

/* ============================================================
 * CONFIRM DIALOG
 * ============================================================ */
export type ConfirmDialogProps = {
	open: boolean;
	title: string;
	message: string;
	confirmLabel?: string;
	loading?: boolean;
	onConfirm: () => void;
	onClose: () => void;
};

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', loading, onConfirm, onClose }: ConfirmDialogProps) {
	return (
		<Dialog
			open={open}
			onClose={loading ? undefined : onClose}
			maxWidth="xs"
			fullWidth
			PaperProps={{ sx: { borderRadius: 3 } }}
		>
			<DialogTitle sx={{ fontWeight: 700, pb: 1 }}>{title}</DialogTitle>
			<DialogContent>
				<Typography color="text.secondary" sx={{ fontSize: 14 }}>
					{message}
				</Typography>
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
				<Button onClick={onClose} disabled={loading} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>
					Cancel
				</Button>
				<Button
					onClick={onConfirm}
					disabled={loading}
					color="error"
					variant="contained"
					disableElevation
					startIcon={loading ? <CircularProgress size={14} color="inherit" /> : undefined}
					sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
				>
					{confirmLabel}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

/* ============================================================
 * PAGINATION
 * ============================================================ */
export type AdminPaginationProps = {
	pageIndex: number;
	pageSize: number;
	totalRows: number;
	onPageChange: (page: number) => void;
	onPageSizeChange: (size: number) => void;
};

const btnSx = {
	width: 32, height: 32, minWidth: 32, borderRadius: 1.5,
	border: 1, borderColor: 'divider', bgcolor: 'transparent',
	color: 'text.secondary', p: 0, cursor: 'pointer',
	display: 'flex', alignItems: 'center', justifyContent: 'center',
	transition: 'background-color 150ms ease, color 150ms ease',
	'&:hover:not(:disabled)': { bgcolor: 'action.hover', color: 'text.primary' },
	'&:disabled': { opacity: 0.4, cursor: 'default' },
	'&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 1 }
} as const;

const pageBtnSx = (active: boolean) => ({
	...btnSx,
	px: 1, fontSize: 12.5, fontWeight: 600,
	borderColor: active ? 'primary.main' : 'divider',
	bgcolor: active ? 'primary.main' : 'transparent',
	color: active ? 'primary.contrastText' : 'text.primary',
	'&:hover:not(:disabled)': {
		bgcolor: active ? 'primary.dark' : 'action.hover',
		color: active ? 'primary.contrastText' : 'text.primary'
	}
}) as const;

function buildPageNumbers(pageIndex: number, pageCount: number): (number | '…')[] {
	if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i);
	const out: (number | '…')[] = [0];
	if (pageIndex > 2) out.push('…');
	const start = Math.max(1, Math.min(pageIndex - 1, pageCount - 4));
	const end = Math.min(pageCount - 2, Math.max(pageIndex + 1, 3));
	for (let i = start; i <= end; i++) out.push(i);
	if (pageIndex < pageCount - 3) out.push('…');
	out.push(pageCount - 1);
	return out;
}

export function AdminTableFooter({ pageIndex, pageSize, totalRows, onPageChange, onPageSizeChange, dense = false }: AdminPaginationProps & { dense?: boolean }) {
	const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
	const firstRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
	const lastRow = Math.min((pageIndex + 1) * pageSize, totalRows);
	const atStart = pageIndex === 0;
	const atEnd = pageIndex >= pageCount - 1;

	return (
		<Box
			sx={{
				display: 'flex', alignItems: 'center', justifyContent: 'space-between',
				flexWrap: 'wrap', gap: { xs: 1.5, md: 2 },
				px: dense ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 2.5 }, py: dense ? 1 : 1.5, flexShrink: 0,
				borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper'
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
				<Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
					<Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Rows per page</Typography>
					<Select
						size="small"
						value={pageSize}
						onChange={(e) => onPageSizeChange(Number(e.target.value))}
						sx={{
							fontSize: 12.5, fontWeight: 600, minWidth: 64, borderRadius: 1.5,
							'& .MuiSelect-select': { py: 0.5, px: 1.25, minHeight: 'auto' }
						}}
					>
						{[10, 25, 50, 100].map((n) => (
							<MenuItem key={n} value={n} sx={{ fontSize: 12.5, minHeight: 32 }}>
								{n}
							</MenuItem>
						))}
					</Select>
				</Box>
				<Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
					{firstRow}–{lastRow} of {totalRows.toLocaleString()}
				</Typography>
			</Box>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
				<Box
					component="button" type="button" onClick={() => onPageChange(0)}
					disabled={atStart} sx={{ ...btnSx, display: { xs: 'none', md: 'flex' } }}
					aria-label="First page"
				>
					<FuseSvgIcon size={14}>lucide:chevrons-left</FuseSvgIcon>
				</Box>
				<Box
					component="button" type="button" onClick={() => onPageChange(pageIndex - 1)}
					disabled={atStart} sx={btnSx} aria-label="Previous page"
				>
					<FuseSvgIcon size={14}>lucide:chevron-left</FuseSvgIcon>
				</Box>
				<Typography sx={{ display: { xs: 'block', md: 'none' }, px: 1, fontSize: 12.5, fontWeight: 600 }}>
					{pageIndex + 1} / {pageCount}
				</Typography>
				<Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.5 }}>
					{buildPageNumbers(pageIndex, pageCount).map((n, i) =>
						n === '…' ? (
							<Typography key={`gap-${i}`} sx={{ px: 0.5, fontSize: 12, color: 'text.disabled' }}>
								…
							</Typography>
						) : (
							<Box
								key={n} component="button" type="button"
								onClick={() => onPageChange(n)}
								aria-current={n === pageIndex ? 'page' : undefined}
								sx={pageBtnSx(n === pageIndex)}
							>
								{n + 1}
							</Box>
						)
					)}
				</Box>
				<Box
					component="button" type="button" onClick={() => onPageChange(pageIndex + 1)}
					disabled={atEnd} sx={btnSx} aria-label="Next page"
				>
					<FuseSvgIcon size={14}>lucide:chevron-right</FuseSvgIcon>
				</Box>
				<Box
					component="button" type="button" onClick={() => onPageChange(pageCount - 1)}
					disabled={atEnd} sx={{ ...btnSx, display: { xs: 'none', md: 'flex' } }}
					aria-label="Last page"
				>
					<FuseSvgIcon size={14}>lucide:chevrons-right</FuseSvgIcon>
				</Box>
			</Box>
		</Box>
	);
}

/* ============================================================
 * ADMIN LIST LAYOUT
 * ============================================================ */
export type AdminListLayoutProps = {
	accent: AdminAccent;
	kpis?: ReactNode;
	title: string;
	totalCount: number;
	searchValue?: string;
	onSearchChange?: (value: string) => void;
	searchPlaceholder?: string;
	isLoading?: boolean;
	isFetching?: boolean;
	onRefresh?: () => void;
	desktop: ReactNode;
	mobile: ReactNode;
	isEmpty?: boolean;
	emptyIcon?: string;
	emptyTitle?: string;
	emptyHint?: string;
	emptyAction?: ReactNode;
	pagination?: AdminPaginationProps;
	/** Optional content rendered between the KPI grid and the main list card
	 * (e.g. filter bars, tabs, bulk-action bars). */
	headerExtra?: ReactNode;
	/** Compact side padding + a single-scroller table area (sticky header, x/y scroll inside the
	 * table, height capped by the viewport). Used by the list pages that share the Purchases look. */
	dense?: boolean;
};

export function AdminListLayout({
	accent, kpis, title, totalCount, searchValue, onSearchChange,
	searchPlaceholder = 'Search…', isLoading, isFetching, onRefresh,
	desktop, mobile, isEmpty, emptyIcon = 'lucide:inbox',
	emptyTitle = 'Nothing here yet', emptyHint, emptyAction, pagination,
	headerExtra, dense = false
}: AdminListLayoutProps) {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const showEmpty = !isLoading && isEmpty;

	return (
		<Box
			sx={{
				...(dense
					? { px: { xs: 1, sm: 1.5 }, py: { xs: 1.5, sm: 2 } }
					: { p: { xs: 2, sm: 3 } }),
				display: 'flex', flexDirection: 'column',
				gap: dense ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 2.5 }, minWidth: 0, minHeight: 0,
				height: { xs: 'auto', md: '100%' },
				overflow: { xs: 'visible', md: 'hidden' }
			}}
		>
					{kpis && (
			<Box
				sx={{
					display: 'grid', flexShrink: 0, gap: 1.5,
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(210px, 1fr))' }
				}}
			>
				{kpis}
			</Box>
		)}
		{headerExtra && (
			<Box sx={{ flexShrink: 0 }}>{headerExtra}</Box>
		)}
		<Paper
				sx={{
					...cardSx, display: 'flex', flexDirection: 'column',
					overflow: 'hidden', minWidth: 0, minHeight: 0,
					flex: dense ? { xs: '0 0 auto', md: '0 1 auto' } : { xs: '0 0 auto', md: '1 1 auto' }
				}}
			>
				<Box
					sx={{
						display: 'flex', alignItems: 'center', flexWrap: 'wrap',
						gap: 1.5, px: dense ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 2.5 }, py: 1.5,
						flexShrink: 0, borderBottom: 1, borderColor: 'divider'
					}}
				>
					<Typography sx={{ fontSize: 14, fontWeight: 700, mr: 0.5, display: { xs: 'none', sm: 'block' } }}>
						{title}
					</Typography>
					{onSearchChange && (
						<TextField
							size="small"
							placeholder={searchPlaceholder}
							value={searchValue ?? ''}
							onChange={(e) => onSearchChange(e.target.value)}
							inputProps={{ 'aria-label': searchPlaceholder }}
							sx={{
								flex: { xs: '1 1 100%', sm: '1 1 260px' },
								maxWidth: { sm: 360 },
								order: { xs: 3, sm: 0 },
								'& .MuiOutlinedInput-root': {
									borderRadius: 2.5, bgcolor: 'action.hover',
									'& fieldset': { borderColor: 'transparent' },
									'&:hover fieldset': { borderColor: 'divider' },
									'&.Mui-focused fieldset': { borderColor: accent.solid, borderWidth: 1.5 }
								}
							}}
							slotProps={{
								input: {
									startAdornment: (
										<InputAdornment position="start">
											<FuseSvgIcon size={16} className="text-slate-400">
												lucide:search
											</FuseSvgIcon>
										</InputAdornment>
									),
									endAdornment: searchValue ? (
										<InputAdornment position="end">
											<IconButton size="small" aria-label="Clear search" onClick={() => onSearchChange('')}>
												<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>
											</IconButton>
										</InputAdornment>
									) : undefined
								}
							}}
						/>
					)}
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
						<Chip
							label={`${totalCount.toLocaleString()} total`}
							size="small"
							sx={{
								height: 26, fontSize: 12, fontWeight: 600,
								bgcolor: accent.tint, color: accent.solid, borderRadius: 1.5
							}}
						/>
						{onRefresh && (
							<Tooltip title="Refresh">
								<IconButton
									size="small" onClick={onRefresh} aria-label="Refresh"
									sx={{ width: 32, height: 32, borderRadius: 1.5, border: 1, borderColor: 'divider' }}
								>
									{isFetching ? <CircularProgress size={14} /> : <FuseSvgIcon size={16}>lucide:refresh-cw</FuseSvgIcon>}
								</IconButton>
							</Tooltip>
						)}
					</Box>
				</Box>

				{showEmpty ? (
					<Box sx={{ py: { xs: 6, sm: 9 }, px: 3, textAlign: 'center', flex: '1 1 auto' }}>
						<Box
							sx={{
								width: 56, height: 56, mx: 'auto', mb: 2, borderRadius: 3,
								bgcolor: accent.tint, color: accent.solid,
								display: 'flex', alignItems: 'center', justifyContent: 'center'
							}}
						>
							<FuseSvgIcon size={26}>{emptyIcon}</FuseSvgIcon>
						</Box>
						<Typography sx={{ fontWeight: 700, fontSize: 16 }}>{emptyTitle}</Typography>
						{emptyHint && (
							<Typography sx={{ color: 'text.secondary', fontSize: 13.5, mt: 0.5, maxWidth: 360, mx: 'auto' }}>
								{emptyHint}
							</Typography>
						)}
						{emptyAction && <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'center' }}>{emptyAction}</Box>}
					</Box>
				) : isPhone ? (
					<Box sx={{ display: 'flex', flexDirection: 'column' }}>
						{isLoading
							? Array.from({ length: 5 }).map((_, i) => (
									<Box key={i} sx={{ display: 'flex', gap: 1.5, p: 2, borderBottom: 1, borderColor: 'divider' }}>
										<Skeleton variant="rounded" width={40} height={40} />
										<Box sx={{ flex: 1 }}>
											<Skeleton width="55%" />
											<Skeleton width="80%" />
										</Box>
									</Box>
								))
							: mobile}
					</Box>
				) : (
					dense ? (
						<Box
							sx={{
								display: 'flex', flexDirection: 'column', flex: '0 1 auto',
								minHeight: 0, minWidth: 0, overflow: 'hidden',
								// anything that is not the table keeps its natural height
								'& > *:not(.admin-table-paper):not(.admin-table-wrap)': { flexShrink: 0 }
							}}
						>
							{desktop}
						</Box>
					) : (
						<Box sx={{ flex: '1 1 0', minHeight: 0, minWidth: 0, overflow: 'auto' }}>{desktop}</Box>
					)
				)}
				{pagination && !showEmpty && <AdminTableFooter {...pagination} dense={dense} />}
			</Paper>
		</Box>
	);
}