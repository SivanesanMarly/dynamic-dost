'use client';

import { useMemo, useState } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import {
	Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	Divider, ListItemIcon, MenuItem, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useNavigate } from 'react-router';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAppPermission } from '@/contexts/PermissionProvider';
import {
	ADMIN_ACCENTS, AdminListLayout, GradientButton, KpiTile, MobileListItem, TileAvatar,
	ConfirmDialog
} from '@/components/admin/AdminUI';
import { ProformaInvoice, ProformaInvoiceStatus } from '../../api/types';
import {
	useProformaInvoices, useDeleteProformaInvoice, useMarkPISent, useCancelPI,
	useMarkPICustomerApproved, useMarkPICustomerRejected
} from '../../api/hooks/useProformaInvoices';
import { useCustomersMinimal } from '@/app/(control-panel)/customers/api/hooks/useCustomers';

const accent = ADMIN_ACCENTS.proformaInvoices;

const STATUS_COLORS: Record<string, 'default' | 'info' | 'success' | 'warning' | 'error'> = {
	draft: 'default', sent: 'info', cancelled: 'error'
};

const APPROVAL_COLORS: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	pending: 'warning', approved: 'success', rejected: 'error'
};

const STATUS_OPTIONS: { label: string; value: ProformaInvoiceStatus }[] = [
	{ label: 'Draft', value: 'draft' },
	{ label: 'Sent', value: 'sent' },
	{ label: 'Cancelled', value: 'cancelled' }
];

const filterFieldSx = {
	'& .MuiOutlinedInput-root': {
		borderRadius: 2, bgcolor: 'background.paper',
		'& fieldset': { borderColor: 'divider' },
		'&:hover fieldset': { borderColor: 'text.disabled' },
		'&.Mui-focused fieldset': { borderColor: accent.solid, borderWidth: 1.5 }
	}
} as const;

function CustomerApprovalDialog({ pi, type, onClose }: {
	pi: ProformaInvoice | null; type: 'approved' | 'rejected'; onClose: () => void;
}) {
	const [notes, setNotes] = useState('');
	const { mutate: approve, isPending: isApproving } = useMarkPICustomerApproved();
	const { mutate: reject, isPending: isRejecting } = useMarkPICustomerRejected();
	const isPending = isApproving || isRejecting;

	const handleConfirm = () => {
		if (!pi?.id) return;
		if (type === 'approved') {
			approve({ id: pi.id, notes }, {
				onSuccess: () => { enqueueSnackbar('Marked as customer approved', { variant: 'success' }); onClose(); },
				onError: async (err) => {
					const d = await (err as HTTPError).response.json() as { detail?: string };
					enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
				}
			});
		} else {
			reject({ id: pi.id, notes }, {
				onSuccess: () => { enqueueSnackbar('Marked as customer rejected', { variant: 'success' }); onClose(); },
				onError: async (err) => {
					const d = await (err as HTTPError).response.json() as { detail?: string };
					enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
				}
			});
		}
	};

	return (
		<Dialog open={!!pi} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
			<DialogTitle sx={{ fontWeight: 700 }}>
				{type === 'approved' ? 'Customer approved' : 'Customer rejected'}
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
				{pi && (
					<TextField
						label="Proforma invoice" value={`${pi.pi_number} — ${pi.customer_name}`}
						slotProps={{ input: { readOnly: true } }} size="small" fullWidth
					/>
				)}
				<TextField
					label={type === 'approved' ? 'Notes (optional)' : 'Rejection reason (optional)'}
					value={notes} onChange={(e) => setNotes(e.target.value)}
					size="small" multiline rows={2} fullWidth
				/>
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
				<Button onClick={onClose} disabled={isPending} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
				<Button
					variant="contained" disableElevation onClick={handleConfirm} disabled={isPending}
					color={type === 'approved' ? 'success' : 'error'}
					startIcon={<FuseSvgIcon size={16}>{type === 'approved' ? 'lucide:check' : 'lucide:x'}</FuseSvgIcon>}
					sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
				>
					{isPending ? 'Saving…' : type === 'approved' ? 'Confirm approved' : 'Confirm rejected'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

function ProformaInvoicesTable() {
	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:customers.edit']);

	const navigate = useNavigate();
	const [search, setSearch] = useState('');
	const [statusFilter, setStatus] = useState<ProformaInvoiceStatus | ''>('');
	const [customerFilter, setCustomer] = useState<number | null>(null);
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(25);
	const [approvalDialog, setApprovalDialog] = useState<{ pi: ProformaInvoice; type: 'approved' | 'rejected' } | null>(null);
	const [confirmDelete, setConfirmDelete] = useState<ProformaInvoice | null>(null);

	const { data, isLoading, refetch, isFetching } = useProformaInvoices({
		page: pageIndex + 1, page_size: pageSize,
		search: search || undefined,
		status: statusFilter || undefined,
		customer: customerFilter ?? undefined
	});

	const { mutate: deletePIMutate, isPending: isDeleting } = useDeleteProformaInvoice();
	const { mutate: markSent } = useMarkPISent();
	const { mutate: cancel } = useCancelPI();
	const { data: customers = [] } = useCustomersMinimal();

	const rows = data?.results ?? [];
	const total = data?.count ?? 0;
	const hasFilters = !!search || !!statusFilter || customerFilter !== null;
	const sentCount = rows.filter((r) => r.status === 'sent').length;
	const approvedCount = rows.filter((r) => r.customer_approval_status === 'approved').length;
	const openPI = (id: number) => navigate(`/apps/proforma-invoices/${id}/view`);

	const columns = useMemo<MRT_ColumnDef<ProformaInvoice>[]>(
		() => [
			{
				header: '#', id: 'index',
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
						{pageIndex * pageSize + row.index + 1}
					</Typography>
				),
				enableSorting: false, size: 56,
				muiTableHeadCellProps: { align: 'center' },
				muiTableBodyCellProps: { align: 'center' }
			},
			{
				accessorKey: 'pi_number',
				header: 'PI number',
				size: 220,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.customer_name || 'P'} color={accent.solid} icon="lucide:file-text" />
						<Box sx={{ minWidth: 0 }}>
							<Typography
								noWrap
								sx={{ fontSize: 13.5, fontWeight: 600, color: 'text.primary', cursor: canEdit ? 'pointer' : 'default',
									...(canEdit && { '&:hover': { color: accent.solid, textDecoration: 'underline' } }) }}
								onClick={canEdit ? () => openPI(row.original.id!) : undefined}
							>
								{row.original.pi_number}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{row.original.customer_name} {row.original.sales_order_number ? `· SO ${row.original.sales_order_number}` : ''}
							</Typography>
						</Box>
					</Box>
				)
			},
			{
				accessorKey: 'pi_date',
				header: 'PI date',
				size: 120,
				Cell: ({ row }) => {
					const d = row.original.pi_date;
					if (!d) return <Typography color="text.disabled">—</Typography>;
					const [y, m, day] = d.split('-');
					return <Typography sx={{ fontSize: 13 }}>{`${day}/${m}/${y}`}</Typography>;
				}
			},
			{
				accessorKey: 'valid_until',
				header: 'Valid until',
				size: 120,
				Cell: ({ row }) => {
					const d = row.original.valid_until;
					if (!d) return <Typography color="text.disabled">—</Typography>;
					const [y, m, day] = d.split('-');
					return <Typography sx={{ fontSize: 13 }}>{`${day}/${m}/${y}`}</Typography>;
				}
			},
			{
				accessorKey: 'status',
				header: 'Status',
				size: 120,
				Cell: ({ row }) => (
					<Chip
						label={row.original.status_display || row.original.status}
						color={STATUS_COLORS[row.original.status || 'draft']}
						size="small"
						sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
					/>
				)
			},
			{
				accessorKey: 'customer_approval_status',
				header: 'Customer approval',
				size: 160,
				Cell: ({ row }) => {
					const s = row.original.customer_approval_status;
					if (!s || row.original.status !== 'sent')
						return <Typography variant="body2" color="text.disabled">—</Typography>;
					return (
						<Chip
							label={row.original.customer_approval_status_display || s}
							color={APPROVAL_COLORS[s] || 'default'}
							size="small"
							variant="outlined"
							sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }}
						/>
					);
				}
			},
			{
				accessorKey: 'grand_total',
				header: 'Grand total',
				size: 140,
				muiTableHeadCellProps: { align: 'right' },
				muiTableBodyCellProps: { align: 'right' },
				Cell: ({ row }) => (
					<Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
						₹ {Number(row.original.grand_total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
					</Typography>
				)
			}
		],
		[pageIndex, pageSize, canEdit]
	);

	const renderActions = ({ row, closeMenu }: { row: { original: ProformaInvoice }; closeMenu: () => void }) => {
		const pi = row.original;
		const status = pi.status || 'draft';
		const items: React.ReactElement[] = [];

		items.push(
			<MenuItem key="view" onClick={() => { openPI(pi.id!); closeMenu(); }}>
				<ListItemIcon><FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon></ListItemIcon>
				View
			</MenuItem>,
			<MenuItem key="print" onClick={() => { navigate(`/apps/proforma-invoices/${pi.id}/print`); closeMenu(); }}>
				<ListItemIcon><FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon></ListItemIcon>
				Print / Email
			</MenuItem>
		);

		if (status === 'draft') {
			items.push(
				<MenuItem key="edit" onClick={() => { navigate(`/apps/proforma-invoices/${pi.id}`); closeMenu(); }}>
					<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
					Edit
				</MenuItem>,
				<MenuItem key="mark-sent" onClick={() => {
					markSent(pi.id!, {
						onSuccess: () => enqueueSnackbar('Marked as sent', { variant: 'success' }),
						onError: async (err) => {
							const d = await (err as HTTPError).response.json() as { detail?: string };
							enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
						}
					});
					closeMenu();
				}}>
					<ListItemIcon><FuseSvgIcon size={16}>lucide:send</FuseSvgIcon></ListItemIcon>
					Mark sent
				</MenuItem>
			);
		}

		if (status === 'sent' && (!pi.customer_approval_status || pi.customer_approval_status === 'pending')) {
			items.push(
				<MenuItem key="customer-approved" onClick={() => { setApprovalDialog({ pi, type: 'approved' }); closeMenu(); }} sx={{ color: 'success.main' }}>
					<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:thumbs-up</FuseSvgIcon></ListItemIcon>
					Customer approved
				</MenuItem>,
				<MenuItem key="customer-rejected" onClick={() => { setApprovalDialog({ pi, type: 'rejected' }); closeMenu(); }} sx={{ color: 'error.main' }}>
					<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:thumbs-down</FuseSvgIcon></ListItemIcon>
					Customer rejected
				</MenuItem>
			);
		}

		if (pi.customer_approval_status === 'approved') {
			items.push(
				<MenuItem key="create-po" onClick={() => { navigate(`/apps/proforma-invoices/${pi.id}/create-po`); closeMenu(); }}>
					<ListItemIcon><FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon></ListItemIcon>
					Create PO
				</MenuItem>
			);
		}

		if (status === 'draft' || status === 'sent') {
			items.push(
				<MenuItem key="cancel" onClick={() => {
					cancel(pi.id!, {
						onSuccess: () => enqueueSnackbar('Cancelled', { variant: 'success' }),
						onError: async (err) => {
							const d = await (err as HTTPError).response.json() as { detail?: string };
							enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
						}
					});
					closeMenu();
				}} sx={{ color: 'warning.main' }}>
					<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:ban</FuseSvgIcon></ListItemIcon>
					Cancel
				</MenuItem>
			);
		}

		if (status === 'draft') {
			items.push(
				<MenuItem key="delete" onClick={() => { setConfirmDelete(pi); closeMenu(); }} sx={{ color: 'error.main' }}>
					<ListItemIcon sx={{ color: 'inherit' }}><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
					Delete
				</MenuItem>
			);
		}

		return items;
	};

	return (
		<>
			<AdminListLayout
				dense
				accent={accent}
				title="All proforma invoices"
				totalCount={total}
				searchValue={search}
				onSearchChange={(v) => { setSearch(v); setPageIndex(0); }}
				searchPlaceholder="Search PI number, customer…"
				isLoading={isLoading}
				isFetching={isFetching}
				onRefresh={() => refetch()}
				isEmpty={rows.length === 0}
				emptyIcon="lucide:file-text"
				emptyTitle={hasFilters ? 'No proforma invoices match your filters' : 'No proforma invoices yet'}
				emptyHint={
					hasFilters
						? 'Try a different search, status or customer.'
						: 'Proforma invoices are created from an approved sales order.'
				}
				emptyAction={
					!hasFilters && (
						<GradientButton accent={accent} component={NavLinkAdapter} to="/apps/sales-orders/list">
							Go to sales orders
						</GradientButton>
					)
				}
				kpis={
					<>
						<KpiTile icon="lucide:file-text" label="Total PIs" value={total.toLocaleString()} color={accent.solid} tint={accent.tint} isLoading={isLoading} />
						<KpiTile icon="lucide:send" label="Sent" hint="On this page" value={sentCount.toLocaleString()} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
						<KpiTile icon="lucide:thumbs-up" label="Customer approved" hint="On this page" value={approvedCount.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					</>
				}
				pagination={{
					pageIndex, pageSize, totalRows: total,
					onPageChange: setPageIndex,
					onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); }
				}}
				desktop={
					<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
						<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5, flexShrink: 0 }}>
							<Box
								sx={{
									display: 'grid', gap: 1.5,
									gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(2, minmax(0, 1fr))' }
								}}
							>
								<TextField
									select size="small" label="Status"
									value={statusFilter}
									onChange={(e) => { setStatus(e.target.value as any); setPageIndex(0); }}
									fullWidth sx={filterFieldSx}
								>
									<MenuItem value="">All statuses</MenuItem>
									{STATUS_OPTIONS.map((o) => (
										<MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
									))}
								</TextField>
								<Autocomplete
									options={customers}
									getOptionLabel={(c) => `${c.customer_code} – ${c.name}`}
									isOptionEqualToValue={(o, v) => o.id === v.id}
									value={customers.find((c) => c.id === customerFilter) ?? null}
									onChange={(_, v) => { setCustomer(v?.id ?? null); setPageIndex(0); }}
									size="small" fullWidth
									renderInput={(params) => <TextField {...params} label="Customer" placeholder="All" sx={filterFieldSx} />}
								/>
							</Box>
							{hasFilters && (
								<Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'flex-end' }}>
									<Button
										size="small" variant="outlined" color="inherit"
										onClick={() => { setSearch(''); setStatus(''); setCustomer(null); setPageIndex(0); }}
										startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
										sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}
									>
										Clear filters
									</Button>
								</Box>
							)}
						</Box>

						<Divider />

						<Box className="admin-table-wrap" sx={{ flex: '0 1 auto', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
							<AdminDataTable<ProformaInvoice> minTableWidth={1100} enableColumnPinning
								data={rows}
								columns={columns}
								state={{ isLoading, columnPinning: { left: ['index'], right: ['mrt-row-actions'] } }}
								onRowClick={canEdit ? (p) => openPI(p.id!) : undefined}
								renderRowActionMenuItems={renderActions}
							/>
						</Box>
					</Box>
				}
				mobile={
					<>
						{rows.map((p) => (
							<MobileListItem
								key={p.id}
								leading={<TileAvatar label={p.customer_name || 'P'} color={accent.solid} size={40} icon="lucide:file-text" />}
								onClick={canEdit ? () => openPI(p.id!) : undefined}
								ariaLabel={`Open ${p.pi_number}`}
							>
								<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{p.pi_number}</Typography>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
									{p.customer_name} · {p.pi_date}
								</Typography>
								<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
									<Chip
										label={p.status_display || p.status}
										size="small"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }}
									/>
									<Chip
										label={`₹ ${Number(p.grand_total || 0).toLocaleString()}`}
										size="small"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: 'action.hover', color: 'text.secondary' }}
									/>
								</Stack>
							</MobileListItem>
						))}
					</>
				}
			/>

			<CustomerApprovalDialog
				pi={approvalDialog?.pi ?? null}
				type={approvalDialog?.type ?? 'approved'}
				onClose={() => setApprovalDialog(null)}
			/>

			<ConfirmDialog
				open={!!confirmDelete}
				title="Delete proforma invoice?"
				message={confirmDelete ? `"${confirmDelete.pi_number}" will be removed. This cannot be undone.` : ''}
				loading={isDeleting}
				onClose={() => setConfirmDelete(null)}
				onConfirm={() => {
					if (!confirmDelete?.id) return;
					deletePIMutate(confirmDelete.id, {
						onSuccess: () => { enqueueSnackbar('Deleted', { variant: 'success' }); setConfirmDelete(null); },
						onError: async (err) => {
							const d = await (err as HTTPError).response.json() as { detail?: string };
							enqueueSnackbar(d.detail || 'Failed to delete', { variant: 'error' });
							setConfirmDelete(null);
						}
					});
				}}
			/>
		</>
	);
}

export default ProformaInvoicesTable;