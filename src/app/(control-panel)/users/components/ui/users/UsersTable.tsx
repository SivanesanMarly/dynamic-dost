import { useMemo, ReactNode } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	Box,
	Chip,
	ListItemIcon,
	MenuItem,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import { usePermission } from '@/hooks/usePermission';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useUsersPage } from '../../../api/hooks/useUsers';
import { User } from '../../../api/types';
import Skeleton from '@mui/material/Skeleton';
import ButtonBase from '@mui/material/ButtonBase';
import Button, { ButtonProps } from '@mui/material/Button';
import Select from '@mui/material/Select';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';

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

type KpiTileProps = {
	icon: string;
	label: string;
	value: string | number;
	/** Colour of the icon, e.g. "#6366f1" */
	color: string;
	/** Soft background behind the icon */
	tint: string;
	hint?: string;
	isLoading?: boolean;
};

function KpiTile({ icon, label, value, color, tint, hint, isLoading }: KpiTileProps) {
	return (
		<Box sx={{ ...cardSx, display: 'flex', alignItems: 'center', gap: 1.75, p: 2, minWidth: 0 }}>
			<Box
				sx={{
					width: 42,
					height: 42,
					borderRadius: 2,
					bgcolor: tint,
					color,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					flexShrink: 0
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

type MobileListItemProps = {
	leading: ReactNode;
	children: ReactNode;
	/** Extra controls on the right (status badge, menu…) */
	trailing?: ReactNode;
	onClick?: () => void;
	ariaLabel?: string;
};

/** One row of the phone list: avatar, content, optional trailing control. Whole row is tappable. */
function MobileListItem({ leading, children, trailing, onClick, ariaLabel }: MobileListItemProps) {
	return (
		<Box sx={{ display: 'flex', alignItems: 'stretch', borderBottom: 1, borderColor: 'divider', '&:last-of-type': { borderBottom: 0 } }}>
			<ButtonBase
				onClick={onClick}
				disabled={!onClick}
				aria-label={ariaLabel}
				sx={{
					flex: 1,
					minWidth: 0,
					display: 'flex',
					alignItems: 'flex-start',
					justifyContent: 'flex-start',
					textAlign: 'left',
					gap: 1.5,
					p: 2,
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

type GradientButtonProps = ButtonProps & { accent: AdminAccent; to?: string };

/** Primary call-to-action, tinted with the module accent. */
function GradientButton({ accent, sx, ...rest }: GradientButtonProps) {
	return (
		<Button
			variant="contained"
			disableElevation
			{...rest}
			sx={[
				{
					borderRadius: 2.5,
					px: 2.5,
					height: 40,
					fontWeight: 600,
					textTransform: 'none',
					whiteSpace: 'nowrap',
					color: '#fff',
					background: accent.gradient,
					boxShadow: `0 8px 20px -10px ${accent.shadow}`,
					'&:hover': { background: accent.gradientHover },
					'&.Mui-disabled': { opacity: 0.55, color: '#fff', background: accent.gradient }
				},
				...(Array.isArray(sx) ? sx : [sx])
			]}
		/>
	);
}

type AdminPaginationProps = {
	pageIndex: number;
	pageSize: number;
	totalRows: number;
	onPageChange: (page: number) => void;
	onPageSizeChange: (size: number) => void;
};

const btnSx = {
	width: 32,
	height: 32,
	minWidth: 32,
	borderRadius: 1.5,
	border: 1,
	borderColor: 'divider',
	bgcolor: 'transparent',
	color: 'text.secondary',
	p: 0,
	cursor: 'pointer',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	transition: 'background-color 150ms ease, color 150ms ease',
	'&:hover:not(:disabled)': { bgcolor: 'action.hover', color: 'text.primary' },
	'&:disabled': { opacity: 0.4, cursor: 'default' },
	'&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 1 }
} as const;

const pageBtnSx = (active: boolean) =>
	({
		...btnSx,
		px: 1,
		fontSize: 12.5,
		fontWeight: 600,
		borderColor: active ? 'primary.main' : 'divider',
		bgcolor: active ? 'primary.main' : 'transparent',
		color: active ? 'primary.contrastText' : 'text.primary',
		'&:hover:not(:disabled)': { bgcolor: active ? 'primary.dark' : 'action.hover', color: active ? 'primary.contrastText' : 'text.primary' }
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

/**
 * Footer pinned to the bottom of the list card.
 * Desktop: rows-per-page, range text, full pager. Phone: range text + prev/next only.
 */
function AdminTableFooter({ pageIndex, pageSize, totalRows, onPageChange, onPageSizeChange }: AdminPaginationProps) {
	const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
	const firstRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
	const lastRow = Math.min((pageIndex + 1) * pageSize, totalRows);
	const atStart = pageIndex === 0;
	const atEnd = pageIndex >= pageCount - 1;

	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				flexWrap: 'wrap',
				gap: { xs: 1.5, md: 2 },
				px: { xs: 1.5, sm: 2 },
				py: 1.5,
				flexShrink: 0,
				borderTop: 1,
				borderColor: 'divider',
				bgcolor: 'background.paper'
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
							fontSize: 12.5,
							fontWeight: 600,
							minWidth: 64,
							borderRadius: 1.5,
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
				<Box component="button" type="button" onClick={() => onPageChange(0)} disabled={atStart} sx={{ ...btnSx, display: { xs: 'none', md: 'flex' } }} aria-label="First page">
					<FuseSvgIcon size={14}>lucide:chevrons-left</FuseSvgIcon>
				</Box>
				<Box component="button" type="button" onClick={() => onPageChange(pageIndex - 1)} disabled={atStart} sx={btnSx} aria-label="Previous page">
					<FuseSvgIcon size={14}>lucide:chevron-left</FuseSvgIcon>
				</Box>

				{/* Phone: simple "page x of y" */}
				<Typography sx={{ display: { xs: 'block', md: 'none' }, px: 1, fontSize: 12.5, fontWeight: 600 }}>
					{pageIndex + 1} / {pageCount}
				</Typography>

				{/* Desktop: numbered pager */}
				<Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.5 }}>
					{buildPageNumbers(pageIndex, pageCount).map((n, i) =>
						n === '…' ? (
							<Typography key={`gap-${i}`} sx={{ px: 0.5, fontSize: 12, color: 'text.disabled' }}>
								…
							</Typography>
						) : (
							<Box
								key={n}
								component="button"
								type="button"
								onClick={() => onPageChange(n)}
								aria-current={n === pageIndex ? 'page' : undefined}
								sx={pageBtnSx(n === pageIndex)}
							>
								{n + 1}
							</Box>
						)
					)}
				</Box>

				<Box component="button" type="button" onClick={() => onPageChange(pageIndex + 1)} disabled={atEnd} sx={btnSx} aria-label="Next page">
					<FuseSvgIcon size={14}>lucide:chevron-right</FuseSvgIcon>
				</Box>
				<Box component="button" type="button" onClick={() => onPageChange(pageCount - 1)} disabled={atEnd} sx={{ ...btnSx, display: { xs: 'none', md: 'flex' } }} aria-label="Last page">
					<FuseSvgIcon size={14}>lucide:chevrons-right</FuseSvgIcon>
				</Box>
			</Box>
		</Box>
	);
}

type AdminListLayoutProps = {
	accent: AdminAccent;
	/** KPI tiles, rendered in a responsive grid */
	kpis?: ReactNode;
	/** Card title, e.g. "All users" */
	title: string;
	totalCount: number;
	searchValue?: string;
	onSearchChange?: (value: string) => void;
	searchPlaceholder?: string;
	isLoading?: boolean;
	isFetching?: boolean;
	onRefresh?: () => void;
	/** Table for tablets and desktops */
	desktop: ReactNode;
	/** Card list for phones */
	mobile: ReactNode;
	isEmpty?: boolean;
	emptyIcon?: string;
	emptyTitle?: string;
	emptyHint?: string;
	emptyAction?: ReactNode;
	pagination?: AdminPaginationProps;
};

/**
 * Page body shared by the Users / Roles / Companies lists:
 *   KPI strip → card (toolbar, table or mobile cards, footer).
 * The page itself scrolls; the table scrolls sideways inside the card when it is wider than the screen.
 */
function AdminListLayout({
	accent,
	kpis,
	title,
	totalCount,
	searchValue,
	onSearchChange,
	searchPlaceholder = 'Search…',
	isLoading,
	isFetching,
	onRefresh,
	desktop,
	mobile,
	isEmpty,
	emptyIcon = 'lucide:inbox',
	emptyTitle = 'Nothing here yet',
	emptyHint,
	emptyAction,
	pagination
}: AdminListLayoutProps) {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const showEmpty = !isLoading && isEmpty;

	return (
		<Box
			sx={{
				px: { xs: 1, sm: 1.5 },
				py: { xs: 1.5, sm: 2 },
				display: 'flex',
				flexDirection: 'column',
				gap: { xs: 1.5, sm: 2 },
				minWidth: 0,
				minHeight: 0,
				/* Desktop/tablet: fill the page and let only the table area scroll. Phones: normal page scroll. */
				height: { xs: 'auto', md: '100%' },
				overflow: { xs: 'visible', md: 'hidden' }
			}}
		>
			{kpis && (
				<Box
					sx={{
						display: 'grid',
						flexShrink: 0,
						gap: 1.5,
						gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(210px, 1fr))' }
					}}
				>
					{kpis}
				</Box>
			)}

			<Paper
				sx={{
					...cardSx,
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
					minWidth: 0,
					minHeight: 0,
					flex: { xs: '0 0 auto', md: '0 1 auto' }
				}}
			>
				{/* Toolbar */}
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						flexWrap: 'wrap',
						gap: 1.5,
						px: { xs: 1.5, sm: 2 },
						py: 1.5,
						flexShrink: 0,
						borderBottom: 1,
						borderColor: 'divider'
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
									borderRadius: 2.5,
									bgcolor: 'action.hover',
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
							sx={{ height: 26, fontSize: 12, fontWeight: 600, bgcolor: accent.tint, color: accent.solid, borderRadius: 1.5 }}
						/>
						{onRefresh && (
							<Tooltip title="Refresh">
								<IconButton
									size="small"
									onClick={onRefresh}
									aria-label="Refresh"
									sx={{ width: 32, height: 32, borderRadius: 1.5, border: 1, borderColor: 'divider' }}
								>
									{isFetching ? <CircularProgress size={14} /> : <FuseSvgIcon size={16}>lucide:refresh-cw</FuseSvgIcon>}
								</IconButton>
							</Tooltip>
						)}
					</Box>
				</Box>

				{/* Body */}
				{showEmpty ? (
					<Box sx={{ py: { xs: 6, sm: 9 }, px: 3, textAlign: 'center', flex: '1 1 auto' }}>
						<Box
							sx={{
								width: 56,
								height: 56,
								mx: 'auto',
								mb: 2,
								borderRadius: 3,
								bgcolor: accent.tint,
								color: accent.solid,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center'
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
					/* The table container is the only scroller (x + y); header stays sticky inside it */
					<Box
						sx={{
							display: 'flex', flexDirection: 'column', flex: '0 1 auto',
							minHeight: 0, minWidth: 0, overflow: 'hidden',
							'& > *:not(.admin-table-paper)': { flexShrink: 0 }
						}}
					>
						{desktop}
					</Box>
				)}

				{pagination && !showEmpty && <AdminTableFooter {...pagination} />}
			</Paper>
		</Box>
	);
}

/* ===== Page ===== */

const accent = ADMIN_ACCENTS.users;

type RoleLike = NonNullable<User['roles']>[number];

const roleLabel = (r: RoleLike) => `${r.display_name || r.name}${r.company_name ? ` · ${r.company_name}` : ''}`;

/** Shows the first roles as chips and the rest as "+n" with the full list in a tooltip. */
function RoleChips({ roles, max = 2 }: { roles?: User['roles']; max?: number }) {
	if (!roles?.length) {
		return (
			<Typography variant="caption" color="text.disabled">
				No role assigned
			</Typography>
		);
	}
	const shown = roles.slice(0, max);
	const rest = roles.slice(max);
	const chipSx = { height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, '& .MuiChip-label': { px: 1 } } as const;

	return (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
			{shown.map((r) => (
				<Chip key={`${r.id}-${r.company_id ?? ''}`} label={roleLabel(r)} size="small" sx={{ ...chipSx, bgcolor: accent.tint, color: accent.solid, maxWidth: 220 }} />
			))}
			{rest.length > 0 && (
				<Tooltip title={rest.map(roleLabel).join(', ')}>
					<Chip label={`+${rest.length}`} size="small" sx={{ ...chipSx, bgcolor: 'action.hover', color: 'text.secondary' }} />
				</Tooltip>
			)}
		</Box>
	);
}

function UsersTable() {
	const navigate = useNavigate();
	const { hasPermission } = usePermission();
	const canEdit = hasPermission(['perm:users.edit']);
	const canCreate = hasPermission(['perm:users.create']);

	const {
		filters: f,
		debounced,
		setFilter,
		pageIndex,
		pageSize,
		setPageIndex,
		setPageSize
	} = useTableFilters({ search: '' });

	const { data, isLoading, refetch, isFetching } = useUsersPage(pageIndex, pageSize, debounced.search || undefined);

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const activeCount = rows.filter((u) => u.is_active).length;
	const rolesAssigned = rows.reduce((acc, u) => acc + (u.roles?.length ?? 0), 0);

	const openUser = (id: string) => navigate(`/apps/users/list/${id}`);

	const columns = useMemo<MRT_ColumnDef<User>[]>(
		() => [
			{
				header: '#',
				id: 'index',
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
						{pageIndex * pageSize + row.index + 1}
					</Typography>
				),
				enableSorting: false,
				size: 56,
				muiTableHeadCellProps: { align: 'center' },
				muiTableBodyCellProps: { align: 'center' }
			},
			{
				accessorKey: 'full_name',
				header: 'User',
				size: 320,
				Cell: ({ row }) => {
					const name = row.original.full_name || row.original.username;
					return (
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
							<TileAvatar label={name} />
							<Box sx={{ minWidth: 0 }}>
								<Typography
									{...(canEdit ? { component: Link, to: `/apps/users/list/${row.original.id}` } : {})}
									noWrap
									sx={{
										fontSize: 13.5,
										fontWeight: 600,
										color: 'text.primary',
										textDecoration: 'none',
										display: 'block',
										...(canEdit && { '&:hover': { color: accent.solid, textDecoration: 'underline' } })
									}}
								>
									{name}
								</Typography>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
									{row.original.email || row.original.username}
								</Typography>
							</Box>
						</Box>
					);
				}
			},
			{
				id: 'roles',
				header: 'Roles',
				size: 300,
				enableSorting: false,
				Cell: ({ row }) => <RoleChips roles={row.original.roles} />
			},
			{
				id: 'status',
				header: 'Status',
				size: 120,
				Cell: ({ row }) => <StatusBadge active={row.original.is_active} />
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	return (
		<AdminListLayout
			accent={accent}
			title="All users"
			totalCount={totalCount}
			searchValue={f.search}
			onSearchChange={(v) => {
				setFilter('search', v);
				setPageIndex(0);
			}}
			searchPlaceholder="Search by name or email"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:users"
			emptyTitle={f.search ? 'No users match your search' : 'No users yet'}
			emptyHint={f.search ? 'Try a different name or email.' : 'Add your first team member to give them access.'}
			emptyAction={
				!f.search && canCreate ? (
					<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/users/list/new">
						Add user
					</GradientButton>
				) : undefined
			}
			kpis={
				<>
					<KpiTile icon="lucide:users" label="Total users" value={totalCount.toLocaleString()} color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:user-check" label="Active" hint="On this page" value={activeCount.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:shield-check" label="Roles assigned" hint="On this page" value={rolesAssigned.toLocaleString()} color="#8b5cf6" tint="rgba(139,92,246,0.12)" isLoading={isLoading} />
				</>
			}
			pagination={{
				pageIndex,
				pageSize,
				totalRows: totalCount,
				onPageChange: setPageIndex,
				onPageSizeChange: (s) => {
					setPageSize(s);
					setPageIndex(0);
				}
			}}
			desktop={
				<AdminDataTable<User> minTableWidth={1000}
					data={rows}
					columns={columns}
					state={{ isLoading }}
					onRowClick={canEdit ? (u) => openUser(u.id) : undefined}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem
							key="edit"
							disabled={!canEdit}
							onClick={() => {
								openUser(row.original.id);
								closeMenu();
							}}
						>
							<ListItemIcon>
								<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
							</ListItemIcon>
							Edit user
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{rows.map((u) => {
						const name = u.full_name || u.username;
						return (
							<MobileListItem
								key={u.id}
								leading={<TileAvatar label={name} size={40} />}
								onClick={canEdit ? () => openUser(u.id) : undefined}
								ariaLabel={`Edit ${name}`}
							>
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
									<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
										{name}
									</Typography>
									<StatusBadge active={u.is_active} />
								</Box>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.75 }}>
									{u.email || u.username}
								</Typography>
								<RoleChips roles={u.roles} max={1} />
							</MobileListItem>
						);
					})}
				</>
			}
		/>
	);
}

export default UsersTable;
