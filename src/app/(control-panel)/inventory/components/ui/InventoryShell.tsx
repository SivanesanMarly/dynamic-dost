// src/app/(control-panel)/inventory/components/ui/InventoryShell.tsx
import { type ReactNode } from 'react';
import {
	Box, InputAdornment, Paper, TextField
} from '@mui/material';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import DataTable from 'src/components/data-table/DataTable';
import { MaterialReactTableProps, MRT_RowData } from 'material-react-table';
import { adminTableLayoutProps, adminContentChildrenSx } from '@/components/admin/adminTableProps';
import {
	ADMIN_ACCENTS,
	AdminPageHeader,
	GradientButton,
	KpiTile,
	type AdminAccent
} from '@/components/admin/AdminUI';

// ─── Shared accent for the whole inventory group ───────────────
export const inventoryAccent: AdminAccent = ADMIN_ACCENTS.inventory;

// ─── Carded root ───────────────────────────────────────────────
export const InventoryRoot = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

// ─── Shell ─────────────────────────────────────────────────────
export type InventoryKpi = {
	label: string;
	value: string | number;
	icon?: string;
	color?: string;   // hex
	tint?: string;    // rgba
	hint?: string;
};

export type InventoryShellProps = {
	icon: string;
	title: string;
	subtitle?: string;
	accent?: AdminAccent;
	actions?: ReactNode;
	kpis?: InventoryKpi[];
	filters?: ReactNode;
	children: ReactNode;
};

/**
 * InventoryShell — admin-style carded page for inventory sub-options.
 * Intentionally does NOT use AdminListLayout (which requires title/totalCount/
 * desktop/mobile/pagination and crashes when those are missing).
 */
export function InventoryShell({
	icon, title, subtitle, accent = inventoryAccent, actions, kpis, filters, children
}: InventoryShellProps) {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	const content = (
		<Box
			sx={{
				px: { xs: 1, sm: 1.5 }, py: { xs: 1.5, sm: 2 },
				display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2 },
				minWidth: 0, minHeight: 0,
				height: { xs: 'auto', md: '100%' },
				overflow: { xs: 'visible', md: 'hidden' }
			}}
		>
			{kpis && kpis.length > 0 && (
				<Box
					sx={{
						display: 'grid', flexShrink: 0, gap: 1.5,
						gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(210px, 1fr))' }
					}}
				>
					{kpis.map((k, i) => (
						<KpiTile
							key={`${k.label}-${i}`}
							icon={k.icon ?? icon}
							label={k.label}
							value={k.value}
							color={k.color ?? accent.solid}
							tint={k.tint ?? accent.tint}
							hint={k.hint}
						/>
					))}
				</Box>
			)}

			{filters && (
				<Paper
					sx={{
						borderRadius: 3, border: 1, borderColor: 'divider',
						bgcolor: 'background.paper', boxShadow: 'none',
						p: { xs: 1.5, sm: 2 }, flexShrink: 0
					}}
				>
					<Box
						sx={{
							display: 'flex', flexWrap: 'wrap',
							gap: 1.5, alignItems: 'center'
						}}
					>
						{filters}
					</Box>
				</Paper>
			)}

			<Paper
				sx={{
					borderRadius: 3, border: 1, borderColor: 'divider',
					bgcolor: 'background.paper', boxShadow: 'none',
					overflow: 'hidden', minWidth: 0, minHeight: 0,
					flex: { xs: '0 0 auto', md: '1 1 auto' },
					display: 'flex', flexDirection: 'column'
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto', minHeight: 0, overflow: { xs: 'visible', md: 'auto' }, ...adminContentChildrenSx }}>
					{children}
				</Box>
			</Paper>
		</Box>
	);

	return (
		<InventoryRoot
			scroll={isPhone ? 'page' : 'content'}
			header={
				<AdminPageHeader
					accent={accent}
					icon={icon}
					dense
					title={title}
					subtitle={subtitle}
					actions={actions}
				/>
			}
			content={content}
		/>
	);
}

// ─── Gradient action button ────────────────────────────────────
export function InventoryActionButton({
	accent = inventoryAccent,
	onClick,
	startIcon,
	children,
	disabled,
	to
}: {
	accent?: AdminAccent;
	onClick?: () => void;
	startIcon?: ReactNode;
	children: ReactNode;
	disabled?: boolean;
	to?: string;
}) {
	if (to) {
		// Import NavLinkAdapter lazily to avoid a hard dependency for non-link usage
		const NavLinkAdapter = require('@fuse/core/NavLinkAdapter').default;
		return (
			<GradientButton
				accent={accent}
				component={NavLinkAdapter as any}
				to={to}
				startIcon={startIcon}
				disabled={disabled}
			>
				{children}
			</GradientButton>
		);
	}
	return (
		<GradientButton
			accent={accent}
			onClick={onClick}
			startIcon={startIcon}
			disabled={disabled}
		>
			{children}
		</GradientButton>
	);
}

// ─── Table wrapper ─────────────────────────────────────────────
export function InventoryDataTable<TData extends MRT_RowData>({
	onRowClick,
	...props
}: MaterialReactTableProps<TData> & { onRowClick?: (row: TData) => void }) {
	return (
		<DataTable<TData>
			enableGlobalFilter={false}
			enableRowSelection={false}
			enableTopToolbar={false}
			enableBottomToolbar={false}
			enableColumnOrdering={false}
			enableGrouping={false}
			enableColumnPinning={false}
			enableColumnActions={false}
			{...(adminTableLayoutProps as any)}
			muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
			muiTableBodyRowProps={({ row }) => ({
				onClick: onRowClick ? () => onRowClick(row.original) : undefined,
				sx: {
					cursor: onRowClick ? 'pointer' : 'default',
					transition: 'background-color 150ms ease',
					'&:hover td': { bgcolor: 'action.hover' }
				}
			})}
			displayColumnDefOptions={{
				'mrt-row-actions': {
					header: '', size: 64,
					muiTableHeadCellProps: { align: 'right' },
					muiTableBodyCellProps: { align: 'right' }
				}
			}}
			{...props}
		/>
	);
}

// ─── Search input ──────────────────────────────────────────────
export function InventorySearchField({
	value, onChange, placeholder = 'Search…', width = 280
}: {
	value: string;
	onChange: (v: string) => void;
	placeholder?: string;
	width?: number;
}) {
	return (
		<TextField
			size="small"
			placeholder={placeholder}
			value={value}
			onChange={(e) => onChange(e.target.value)}
			sx={{
				minWidth: width,
				'& .MuiOutlinedInput-root': {
					borderRadius: 2.5, bgcolor: 'action.hover',
					'& fieldset': { borderColor: 'transparent' },
					'&:hover fieldset': { borderColor: 'divider' },
					'&.Mui-focused fieldset': { borderColor: 'primary.main', borderWidth: 1.5 }
				}
			}}
			slotProps={{
				input: {
					startAdornment: (
						<InputAdornment position="start">
							<FuseSvgIcon size={16} className="text-slate-400">lucide:search</FuseSvgIcon>
						</InputAdornment>
					)
				}
			}}
		/>
	);
}