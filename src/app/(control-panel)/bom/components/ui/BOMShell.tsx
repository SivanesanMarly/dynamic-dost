// src/app/(control-panel)/bom/components/ui/BOMShell.tsx
import { type ReactNode } from 'react';
import { Box, InputAdornment, Paper, TextField } from '@mui/material';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import DataTable from 'src/components/data-table/DataTable';
import { MaterialReactTableProps, MRT_RowData } from 'material-react-table';
import {
	ADMIN_ACCENTS,
	AdminPageHeader,
	GradientButton,
	KpiTile,
	type AdminAccent
} from '@/components/admin/AdminUI';

/**
 * Accent used across the whole BOM module.
 * ADMIN_ACCENTS has no "bom" key, so we reuse `roles` (purple) which reads well
 * for structural data like BOMs / variants / attributes.
 */
export const bomAccent: AdminAccent = ADMIN_ACCENTS.roles;

export const BOMRoot = styled(FusePageCarded)(({ theme }) => ({
	'& .container': { maxWidth: '100%!important' },
	/* smaller side padding for the page header so it lines up with the content below */
	'& .FusePageCarded-header > div': {
		paddingLeft: theme.spacing(1),
		paddingRight: theme.spacing(1),
		[theme.breakpoints.up('sm')]: { paddingLeft: theme.spacing(1.5), paddingRight: theme.spacing(1.5) }
	},
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

export type BOMKpi = {
	label: string;
	value: string | number;
	icon?: string;
	color?: string;
	tint?: string;
	hint?: string;
};

export function BOMShell({
	icon, title, subtitle, accent = bomAccent, actions, kpis, filters, children
}: {
	icon: string;
	title: string;
	subtitle?: string;
	accent?: AdminAccent;
	actions?: ReactNode;
	kpis?: BOMKpi[];
	filters?: ReactNode;
	children: ReactNode;
}) {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	const content = (
		<Box
			sx={{
				px: { xs: 1, sm: 1.5 }, py: { xs: 2, sm: 3 },
				display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 2.5 },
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
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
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
				<Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto', minHeight: 0, overflow: { xs: 'visible', md: 'auto' } }}>
					{children}
				</Box>
			</Paper>
		</Box>
	);

	return (
		<BOMRoot
			scroll={isPhone ? 'page' : 'content'}
			header={
				<AdminPageHeader
					accent={accent}
					icon={icon}
					title={title}
					subtitle={subtitle}
					actions={actions}
				/>
			}
			content={content}
		/>
	);
}

export function BOMActionButton({
	accent = bomAccent, onClick, startIcon, children, disabled, to
}: {
	accent?: AdminAccent;
	onClick?: () => void;
	startIcon?: ReactNode;
	children: ReactNode;
	disabled?: boolean;
	to?: string;
}) {
	if (to) {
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
		<GradientButton accent={accent} onClick={onClick} startIcon={startIcon} disabled={disabled}>
			{children}
		</GradientButton>
	);
}

export function BOMDataTable<TData extends MRT_RowData>({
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
			muiTableContainerProps={{
				sx: {
					flex: '0 1 auto', minHeight: 0, overflow: 'auto',
					maxHeight: { xs: '70vh', md: 'none' }
				}
			}}
			muiTablePaperProps={{
				elevation: 0, square: true,
				sx: {
					boxShadow: 'none', bgcolor: 'transparent',
					display: 'flex', flexDirection: 'column', flex: '0 1 auto',
					minWidth: 0, maxWidth: '100%', minHeight: { xs: 0, md: 240 }
				}
			}}
			muiTableHeadCellProps={{
				sx: {
					fontSize: 12, fontWeight: 700, color: 'text.secondary',
					backgroundColor: 'background.paper',
					backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
					position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
				}
			}}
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

export function BOMSearchField({
	value, onChange, placeholder = 'Search…', width = 260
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