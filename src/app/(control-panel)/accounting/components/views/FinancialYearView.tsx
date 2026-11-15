'use client';

import { useMemo, useState } from 'react';
import {
	Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	IconButton, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow,
	TextField, Tooltip, Typography, Divider,
	MenuItem,
	ListItemIcon
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useSnackbar } from 'notistack';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import {
	useFinancialYears, useCreateFinancialYear, useDeleteFinancialYear,
	useActivateFinancialYear, useCloseFinancialYear
} from '../../api/hooks/useFinancialYears';
import { FinancialYear } from '../../api/types';
import { buildFYFromYear } from '../../api/schemas/financialYear';

const accent = ADMIN_ACCENTS.accounts;

function StatusBadge({ fy }: { fy: FinancialYear }) {
	if (fy.is_closed) return <Chip label="Closed" size="small" color="error" sx={{ fontWeight: 600 }} />;
	if (fy.is_current) return <Chip label="Active" size="small" color="success" sx={{ fontWeight: 600 }} />;
	return <Chip label="Open" size="small" color="default" sx={{ fontWeight: 600 }} />;
}

function CreateFYDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
	const [year, setYear] = useState(new Date().getFullYear());
	const [error, setError] = useState('');
	const { mutate: createFY, isPending } = useCreateFinancialYear();
	const { enqueueSnackbar } = useSnackbar();

	const handleCreate = () => {
		setError('');
		if (!year || year < 2000 || year > 2100) {
			setError('Enter a valid year (2000–2100).');
			return;
		}
		const data = buildFYFromYear(year);
		createFY(data, {
			onSuccess: () => {
				enqueueSnackbar(`${data.name} created successfully.`, { variant: 'success' });
				onClose();
			},
			onError: (err: any) => {
				const msg =
					err?.response?.data?.non_field_errors?.[0] ||
					err?.response?.data?.start_date?.[0] ||
					err?.message ||
					'Failed to create financial year.';
				setError(msg);
			}
		});
	};

	return (
		<Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
			<DialogTitle>Create Financial Year</DialogTitle>
			<DialogContent>
				<Stack spacing={2} mt={1}>
					<Typography variant="body2" color="text.secondary">
						Enter the starting year. Dates will be auto-filled (e.g. 2024 → FY 2024-25, Apr 1 2024 – Mar 31 2025).
					</Typography>
					<TextField label="Starting Year" type="number" value={year}
						onChange={(e) => setYear(Number(e.target.value))}
						size="small" inputProps={{ min: 2000, max: 2100 }} autoFocus />
					{year >= 2000 && year <= 2100 && (
						<Typography variant="caption" color="text.secondary">
							Will create: <strong>FY {year}-{String(year + 1).slice(2)}</strong> ({year}-04-01 to {year + 1}-03-31)
						</Typography>
					)}
					{error && <Alert severity="error">{error}</Alert>}
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose} disabled={isPending}>Cancel</Button>
				<Button variant="contained" onClick={handleCreate} disabled={isPending}>
					{isPending ? 'Creating…' : 'Create'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

function ConfirmDialog({
	open, title, message, confirmLabel, confirmColor, onConfirm, onClose, isPending
}: {
	open: boolean; title: string; message: string; confirmLabel: string;
	confirmColor?: 'error' | 'warning' | 'primary';
	onConfirm: () => void; onClose: () => void; isPending?: boolean;
}) {
	return (
		<Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
			<DialogTitle>{title}</DialogTitle>
			<DialogContent>
				<Typography variant="body2">{message}</Typography>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose} disabled={isPending}>Cancel</Button>
				<Button variant="contained" color={confirmColor ?? 'primary'} onClick={onConfirm} disabled={isPending}>
					{isPending ? 'Processing…' : confirmLabel}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

export default function FinancialYearView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const { data: years = [], isLoading, error, refetch, isFetching } = useFinancialYears();
	const { mutate: activate, isPending: activating } = useActivateFinancialYear();
	const { mutate: closeFY, isPending: closing } = useCloseFinancialYear();
	const { mutate: deleteFY, isPending: deleting } = useDeleteFinancialYear();
	const { enqueueSnackbar } = useSnackbar();

	const [createOpen, setCreateOpen] = useState(false);
	const [confirmState, setConfirmState] = useState<{
		type: 'activate' | 'close' | 'delete';
		fy: FinancialYear;
	} | null>(null);

	const handleConfirm = () => {
		if (!confirmState) return;
		const { type, fy } = confirmState;
		const onSuccess = (msg: string) => {
			enqueueSnackbar(msg, { variant: 'success' });
			setConfirmState(null);
		};
		const onError = (err: any) => {
			const msg = err?.response?.data?.detail || err?.message || 'Operation failed.';
			enqueueSnackbar(msg, { variant: 'error' });
			setConfirmState(null);
		};
		if (type === 'activate') activate(fy.id, { onSuccess: () => onSuccess(`${fy.name} activated.`), onError });
		else if (type === 'close') closeFY(fy.id, { onSuccess: () => onSuccess(`${fy.name} closed.`), onError });
		else deleteFY(fy.id, { onSuccess: () => onSuccess(`${fy.name} deleted.`), onError });
	};

	const confirmConfig = confirmState
		? {
			activate: {
				title: 'Set Active Financial Year',
				message: `Set "${confirmState.fy.name}" as the current active financial year? Any existing active FY will be deactivated.`,
				confirmLabel: 'Set Active', confirmColor: 'primary' as const
			},
			close: {
				title: 'Close Financial Year',
				message: `Close "${confirmState.fy.name}"? No new transactions can be created in this period after closing. This action cannot be undone.`,
				confirmLabel: 'Close FY', confirmColor: 'error' as const
			},
			delete: {
				title: 'Delete Financial Year',
				message: `Delete "${confirmState.fy.name}"? Only empty financial years (no transactions assigned) can be deleted.`,
				confirmLabel: 'Delete', confirmColor: 'error' as const
			}
		}[confirmState.type]
		: null;

	const totals = useMemo(() => ({
		total: years.length,
		active: years.filter(y => y.is_current).length,
		closed: years.filter(y => y.is_closed).length,
		open: years.filter(y => !y.is_current && !y.is_closed).length
	}), [years]);

	const columns = useMemo<MRT_ColumnDef<FinancialYear>[]>(() => [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'name', header: 'Financial Year', size: 200,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
					<TileAvatar label={row.original.name} color={accent.solid} icon="lucide:calendar-range" />
					<Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{row.original.name}</Typography>
				</Box>
			) },
		{ accessorKey: 'start_date', header: 'Start date', size: 130 },
		{ accessorKey: 'end_date', header: 'End date', size: 130 },
		{ id: 'status', header: 'Status', size: 110,
			Cell: ({ row }) => <StatusBadge fy={row.original} /> },
		{ id: 'closed_at', header: 'Closed at', size: 130,
			Cell: ({ row }) => row.original.closed_at
				? new Date(row.original.closed_at).toLocaleDateString('en-IN')
				: '—' }
	], []);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:calendar-range"
			title="Financial Years"
			subtitle="Manage accounting periods, activate current year and close finished years"
			actions={
				<GradientButton accent={accent}
					onClick={() => setCreateOpen(true)}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New Financial Year
				</GradientButton>
			}
		/>
	);

	const content = (
		<>
			{error && (
				<Alert severity="error" sx={{ mx: 2, mt: 2 }}>Failed to load financial years.</Alert>
			)}
			<AdminListLayout
			dense
				accent={accent}
				title="All financial years"
				totalCount={totals.total}
				isLoading={isLoading}
				isFetching={isFetching}
				onRefresh={() => refetch()}
				isEmpty={years.length === 0}
				emptyIcon="lucide:calendar-range"
				emptyTitle="No financial years configured"
				emptyHint="Create your first financial year to get started."
				kpis={
					<>
						<KpiTile icon="lucide:calendar-range" label="Total" value={totals.total.toLocaleString()}
							color={accent.solid} tint={accent.tint} isLoading={isLoading} />
						<KpiTile icon="lucide:circle-check" label="Active" value={totals.active.toLocaleString()}
							color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
						<KpiTile icon="lucide:lock" label="Closed" value={totals.closed.toLocaleString()}
							color="#ef4444" tint="rgba(239,68,68,0.12)" isLoading={isLoading} />
						<KpiTile icon="lucide:calendar-clock" label="Open" value={totals.open.toLocaleString()}
							color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					</>
				}
				desktop={
					<AdminDataTable<FinancialYear> minTableWidth={800} enableColumnPinning
						data={years}
						columns={columns}
						muiTableBodyRowProps={{ sx: { '&:hover td': { bgcolor: 'action.hover' } } }}
						displayColumnDefOptions={{ 'mrt-row-actions': {
							header: 'Actions', size: 160,
							muiTableHeadCellProps: { align: 'right' },
							muiTableBodyCellProps: { align: 'right' }
						} }}
						renderRowActionMenuItems={({ closeMenu, row }) => {
							const fy = row.original;
							const items = [];
							if (!fy.is_current && !fy.is_closed) {
								items.push(
									<MenuItem key="activate" onClick={() => { setConfirmState({ type: 'activate', fy }); closeMenu(); }}>
										<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-check-big</FuseSvgIcon></ListItemIcon>
										Set as active
									</MenuItem>
								);
							}
							if (!fy.is_closed) {
								items.push(
									<MenuItem key="close" onClick={() => { setConfirmState({ type: 'close', fy }); closeMenu(); }}>
										<ListItemIcon><FuseSvgIcon size={16}>lucide:lock</FuseSvgIcon></ListItemIcon>
										Close financial year
									</MenuItem>
								);
							}
							items.push(
								<MenuItem key="delete" onClick={() => { setConfirmState({ type: 'delete', fy }); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16} color="error">lucide:trash-2</FuseSvgIcon></ListItemIcon>
									<Typography color="error.main">Delete</Typography>
								</MenuItem>
							);
							return items;
						}}
					/>
				}
				mobile={
					<>
						{years.map((fy) => (
							<MobileListItem key={fy.id}
								leading={<TileAvatar label={fy.name} color={accent.solid} size={40} icon="lucide:calendar-range" />}
								ariaLabel={fy.name}>
								<Typography noWrap sx={{ fontSize: 14, fontWeight: 700 }}>{fy.name}</Typography>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
									{fy.start_date} → {fy.end_date}
								</Typography>
								<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
									{fy.is_closed ? (
										<Chip label="Closed" size="small" color="error" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
									) : fy.is_current ? (
										<Chip label="Active" size="small" color="success" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
									) : (
										<Chip label="Open" size="small" sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
									)}
								</Stack>
							</MobileListItem>
						))}
					</>
				}
			/>

			<CreateFYDialog open={createOpen} onClose={() => setCreateOpen(false)} />
			{confirmState && confirmConfig && (
				<ConfirmDialog
					open
					title={confirmConfig.title}
					message={confirmConfig.message}
					confirmLabel={confirmConfig.confirmLabel}
					confirmColor={confirmConfig.confirmColor}
					onConfirm={handleConfirm}
					onClose={() => setConfirmState(null)}
					isPending={activating || closing || deleting}
				/>
			)}
		</>
	);

	return (
		<AdminPageCarded
			header={pageHeader}
			content={content}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}