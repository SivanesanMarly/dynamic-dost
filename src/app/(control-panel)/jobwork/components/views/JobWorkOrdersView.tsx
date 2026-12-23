'use client';

import { useMemo, useState } from 'react';
import { Box, Chip, MenuItem, TextField, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { useNavigate } from 'react-router';
import { GradientButton } from '@/components/admin/AdminUI';
import PageShell from '../ui/PageShell';
import MasterTable, { MasterColumn } from '../ui/MasterTable';
import { OrderStatusChip } from '../ui/StatusChips';
import { jobworkAccent } from '../ui/accent';
import { fmtDate, fmtQty } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import { useJobWorkOrders } from '../../api/hooks/useJobWorkOrders';
import { useErrorMessage } from '../../api/hooks/useJobWorkSetup';
import SetupBanner from '../ui/SetupBanner';
import { JobWorkOrder } from '../../api/types';

function JobWorkOrdersView() {
	const navigate = useNavigate();
	const perms = useJobWorkPerms();
	const { data = [], isLoading, error } = useJobWorkOrders();
	const errorMessage = useErrorMessage(error);
	const [status, setStatus] = useState('');

	const rows = useMemo(() => (status ? data.filter((o) => o.status === status) : data), [data, status]);

	const columns: MasterColumn<JobWorkOrder>[] = [
		{
			header: 'Job order',
			render: (r) => (
				<Typography
					component={Link}
					to={`/apps/jobwork/orders/${r.id}`}
					sx={{ fontWeight: 700, fontSize: 13.5, '&:hover': { color: jobworkAccent.solid } }}
				>
					{r.order_number}
				</Typography>
			)
		},
		{
			header: 'Sales order',
			render: (r) => (
				<Box>
					<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{r.sales_order_number}</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{r.customer_po_ref ? `PO: ${r.customer_po_ref}` : '—'}
					</Typography>
				</Box>
			)
		},
		{ header: 'Customer', render: (r) => r.customer_name },
		{
			header: 'Item',
			render: (r) => (
				<Box>
					<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{r.product_name}</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{r.product_code}
					</Typography>
				</Box>
			)
		},
		{
			header: 'Job work qty',
			align: 'right',
			render: (r) => `${fmtQty(r.qty_for_job_work)} ${r.uom_code}`
		},
		{
			header: 'Progress',
			render: (r) => (
				<Box>
					<Typography sx={{ fontSize: 13 }}>
						{r.done_stages} / {r.total_stages} stages
					</Typography>
					{r.current_stage && r.status !== 'cancelled' && (
						<Chip
							size="small"
							variant="outlined"
							label={`Now: ${r.current_stage}`}
							sx={{ mt: 0.5 }}
						/>
					)}
				</Box>
			)
		},
		{ header: 'Due', render: (r) => fmtDate(r.due_date) },
		{ header: 'Status', render: (r) => <OrderStatusChip status={r.status} /> }
	];

	return (
		<PageShell
			title="Job Work Orders"
			subtitle="Customer order lines that are made through job work, stage by stage"
			icon="lucide:clipboard-list"
		>
			<SetupBanner />
			<MasterTable
				errorMessage={errorMessage}
				rows={rows}
				columns={columns}
				isLoading={isLoading}
				searchPlaceholder="Search job order, sales order, PO, customer, item…"
				searchText={(r) =>
					`${r.order_number} ${r.sales_order_number} ${r.customer_po_ref} ${r.customer_name} ${r.product_name} ${r.product_code}`
				}
				addLabel="New job work order"
				canCreate={false}
				canEdit={false}
				canDelete={false}
				onAdd={() => undefined}
				onEdit={() => undefined}
				onDelete={() => undefined}
				toolbarExtra={
					<>
						<TextField
							select
							size="small"
							label="Status"
							value={status}
							onChange={(e) => setStatus(e.target.value)}
							sx={{ minWidth: 170, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
						>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="pending">Not started</MenuItem>
							<MenuItem value="in_progress">In progress</MenuItem>
							<MenuItem value="completed">Completed</MenuItem>
							<MenuItem value="cancelled">Cancelled</MenuItem>
						</TextField>
						{perms.createOrder && (
							<>
								<Box sx={{ flex: 1 }} />
								<GradientButton
									accent={jobworkAccent}
									onClick={() => navigate('/apps/jobwork/orders/new')}
									startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
								>
									New job work order
								</GradientButton>
							</>
						)}
					</>
				}
			/>
		</PageShell>
	);
}

export default JobWorkOrdersView;
