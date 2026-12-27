import { useEffect, useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	MenuItem,
	Stack,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useSnackbar } from 'notistack';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { useUpdateOrderStatus } from '../../api/hooks/useJobWorkOrders';
import type { JobWorkOrder } from '../../api/types';
import { MANAGER_STATUS_OPTIONS, WAREHOUSE_STATUS_OPTIONS } from './StatusChips';

export function UpdateOrderStatusDialog({
	open,
	order,
	initialScope,
	onClose
}: {
	open: boolean;
	order: JobWorkOrder | null;
	initialScope?: 'warehouse' | 'manager';
	onClose: () => void;
}) {
	const { enqueueSnackbar } = useSnackbar();
	const updateStatus = useUpdateOrderStatus();

	const roles = order?.my_allocation_roles ?? [];
	const isAdmin = roles.includes('admin');
	const canWarehouse = isAdmin || roles.includes('warehouse') || (roles.includes('member') && !roles.includes('manager'));
	const canManager = isAdmin || roles.includes('manager') || (roles.includes('member') && !roles.includes('warehouse'));

	const defaultScope: 'warehouse' | 'manager' =
		initialScope && ((initialScope === 'warehouse' && canWarehouse) || (initialScope === 'manager' && canManager))
			? initialScope
			: canWarehouse && !canManager
				? 'warehouse'
				: 'manager';

	const [scope, setScope] = useState<'warehouse' | 'manager'>(defaultScope);
	const [status, setStatus] = useState('');
	const [note, setNote] = useState('');

	useEffect(() => {
		if (!open || !order) return;
		const nextScope: 'warehouse' | 'manager' =
			initialScope && ((initialScope === 'warehouse' && canWarehouse) || (initialScope === 'manager' && canManager))
				? initialScope
				: canWarehouse && !canManager
					? 'warehouse'
					: 'manager';
		setScope(nextScope);
		setStatus(nextScope === 'warehouse' ? (order.warehouse_status ?? 'pending') : (order.manager_status ?? 'not_started'));
		setNote(nextScope === 'warehouse' ? (order.warehouse_status_note ?? '') : (order.manager_status_note ?? ''));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, order?.id, initialScope]);

	if (!order) return null;

	const options = scope === 'warehouse' ? WAREHOUSE_STATUS_OPTIONS : MANAGER_STATUS_OPTIONS;

	const handleScopeChange = (_: unknown, next: 'warehouse' | 'manager' | null) => {
		if (!next) return;
		setScope(next);
		setStatus(next === 'warehouse' ? (order.warehouse_status ?? 'pending') : (order.manager_status ?? 'not_started'));
		setNote(next === 'warehouse' ? (order.warehouse_status_note ?? '') : (order.manager_status_note ?? ''));
	};

	const handleSave = async () => {
		try {
			await updateStatus.mutateAsync({
				id: order.id,
				scope,
				status,
				note
			});
			enqueueSnackbar(
				`${scope === 'warehouse' ? 'Warehouse' : 'Manager'} status updated on ${order.order_number}`,
				{ variant: 'success' }
			);
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<Dialog
			open={open}
			onClose={onClose}
			maxWidth="xs"
			fullWidth
		>
			<DialogTitle>
				<Stack
					direction="row"
					spacing={1}
					alignItems="center"
				>
					<FuseSvgIcon
						size={20}
						color="primary"
					>
						lucide:refresh-cw
					</FuseSvgIcon>
					<Box>
						<Typography
							variant="subtitle1"
							fontWeight={700}
						>
							Update Job Work Status
						</Typography>
						<Typography
							variant="caption"
							color="text.secondary"
						>
							{order.order_number} · {order.product_name}
						</Typography>
					</Box>
				</Stack>
			</DialogTitle>
			<DialogContent dividers>
				<Stack spacing={2}>
					{canWarehouse && canManager && (
						<ToggleButtonGroup
							exclusive
							fullWidth
							size="small"
							value={scope}
							onChange={handleScopeChange}
						>
							<ToggleButton
								value="warehouse"
								sx={{ textTransform: 'none', fontWeight: 600 }}
							>
								Warehouse Status
							</ToggleButton>
							<ToggleButton
								value="manager"
								sx={{ textTransform: 'none', fontWeight: 600 }}
							>
								Manager Status
							</ToggleButton>
						</ToggleButtonGroup>
					)}

					<Alert
						severity="info"
						icon={
							<FuseSvgIcon size={18}>
								{scope === 'warehouse' ? 'lucide:warehouse' : 'lucide:clipboard-check'}
							</FuseSvgIcon>
						}
					>
						{scope === 'warehouse'
							? 'Update material readiness, dispatch, or warehouse receipt progress for this order.'
							: 'Update production floor, worker coordination, QC, or completion status for this order.'}
					</Alert>

					<TextField
						select
						fullWidth
						label={scope === 'warehouse' ? 'Warehouse Status *' : 'Manager Status *'}
						value={status}
						onChange={(e) => setStatus(e.target.value)}
						slotProps={{
							select: {
								MenuProps: {
									sx: { zIndex: 10050 }
								}
							}
						}}
					>
						{options.map((opt) => (
							<MenuItem
								key={opt.value}
								value={opt.value}
							>
								{opt.label}
							</MenuItem>
						))}
					</TextField>

					<TextField
						fullWidth
						multiline
						minRows={2}
						label="Status Note / Remarks"
						placeholder={
							scope === 'warehouse'
								? 'e.g. Tape rolls & sliders packed for dispatch from MAIN...'
								: 'e.g. Sent to Tiruppur weaving unit, expected Friday...'
						}
						value={note}
						onChange={(e) => setNote(e.target.value)}
					/>
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button
					onClick={onClose}
					sx={{ textTransform: 'none' }}
				>
					Cancel
				</Button>
				<Button
					variant="contained"
					onClick={handleSave}
					disabled={!status || updateStatus.isPending}
					sx={{ textTransform: 'none' }}
				>
					{updateStatus.isPending ? 'Updating...' : 'Save Status'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
