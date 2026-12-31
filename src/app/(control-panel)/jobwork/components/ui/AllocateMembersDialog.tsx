import { useEffect, useRef, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Avatar,
	Box,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Stack,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useSnackbar } from 'notistack';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { useAllocateOrderMembers, useJobWorkCompanyMembers } from '../../api/hooks/useJobWorkOrders';
import type { JobWorkCompanyMember, JobWorkOrder } from '../../api/types';

function renderMemberOption(props: React.HTMLAttributes<HTMLLIElement>, option: JobWorkCompanyMember, color: string) {
	return (
		<li
			{...props}
			key={option.id}
		>
			<Stack
				direction="row"
				spacing={1.25}
				alignItems="center"
				width="100%"
			>
				<Avatar sx={{ width: 28, height: 28, fontSize: 12, bgcolor: color }}>
					{option.name.charAt(0).toUpperCase()}
				</Avatar>
				<Box sx={{ flex: 1, minWidth: 0 }}>
					<Typography
						variant="body2"
						fontWeight={600}
						noWrap
					>
						{option.name}
					</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
						noWrap
					>
						@{option.username}
						{option.email ? ` · ${option.email}` : ''}
					</Typography>
				</Box>
				{option.roles && option.roles.length > 0 && (
					<Chip
						size="small"
						label={option.roles[0]}
						variant="outlined"
					/>
				)}
			</Stack>
		</li>
	);
}

export function AllocateMembersDialog({
	open,
	order,
	onClose
}: {
	open: boolean;
	order: JobWorkOrder | null;
	onClose: () => void;
}) {
	const { enqueueSnackbar } = useSnackbar();
	const { data: members = [], isLoading } = useJobWorkCompanyMembers(open);
	const allocate = useAllocateOrderMembers();
	const [warehouseSelected, setWarehouseSelected] = useState<JobWorkCompanyMember[]>([]);
	const [managerSelected, setManagerSelected] = useState<JobWorkCompanyMember[]>([]);
	const initializedKeyRef = useRef<string | null>(null);

	useEffect(() => {
		if (!open || !order) {
			initializedKeyRef.current = null;
			return;
		}
		if (isLoading) return;
		const key = `${order.id}`;
		if (initializedKeyRef.current === key) return;
		const whIds = new Set(order.warehouse_members ?? []);
		const mgrIds = new Set(order.manager_members ?? []);
		// Backwards-compatible fallback: if only legacy assigned_members were set, surface them in managers
		if (whIds.size === 0 && mgrIds.size === 0 && (order.assigned_members?.length ?? 0) > 0) {
			for (const id of order.assigned_members) mgrIds.add(id);
		}
		setWarehouseSelected(members.filter((m) => whIds.has(m.id)));
		setManagerSelected(members.filter((m) => mgrIds.has(m.id)));
		initializedKeyRef.current = key;
	}, [open, order, members, isLoading]);

	const handleSave = async () => {
		if (!order) return;
		try {
			const whIds = warehouseSelected.map((m) => m.id);
			const mgrIds = managerSelected.map((m) => m.id);
			await allocate.mutateAsync({
				id: order.id,
				warehouseMemberIds: whIds,
				managerMemberIds: mgrIds
			});
			const total = new Set([...whIds, ...mgrIds]).size;
			enqueueSnackbar(
				total
					? `Allocated ${order.order_number} (${whIds.length} warehouse, ${mgrIds.length} manager).`
					: `Cleared allocation on ${order.order_number} (visible to admins only).`,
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
			maxWidth="sm"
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
						lucide:users
					</FuseSvgIcon>
					<Box>
						<Typography
							variant="subtitle1"
							fontWeight={700}
						>
							Allocate to Warehouse & Managers
						</Typography>
						{order && (
							<Typography
								variant="caption"
								color="text.secondary"
							>
								{order.order_number} · {order.product_name}
								{order.customer_name ? ` (${order.customer_name})` : ''}
							</Typography>
						)}
					</Box>
				</Stack>
			</DialogTitle>
			<DialogContent dividers>
				<Stack spacing={2.5}>
					<Alert
						severity="info"
						icon={<FuseSvgIcon size={18}>lucide:shield-check</FuseSvgIcon>}
					>
						When each allocated <b>Warehouse user</b> or <b>Manager</b> logs in, they will see{' '}
						<b>only the Job Work Orders assigned to them</b> and can directly update their status, issue/receive
						materials, and track stages.
					</Alert>

					<Autocomplete
						multiple
						loading={isLoading}
						noOptionsText="No company users found"
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						options={members}
						value={warehouseSelected}
						onChange={(_, val) => setWarehouseSelected(val)}
						getOptionLabel={(o) => `${o.name} (@${o.username})`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						renderInput={(params) => (
							<TextField
								{...params}
								label="Warehouse Team (Material Dispatch & Receipt)"
								placeholder="Select warehouse staff..."
								helperText="Allocated warehouse users can update Warehouse Status, post Issues, and record Receipts."
							/>
						)}
						renderOption={(props, option) => renderMemberOption(props, option, 'warning.main')}
						renderTags={(tagValue, getTagProps) =>
							tagValue.map((option, index) => (
								<Chip
									{...getTagProps({ index })}
									key={option.id}
									size="small"
									color="warning"
									variant="outlined"
									label={`WH · ${option.name}`}
								/>
							))
						}
					/>

					<Autocomplete
						multiple
						loading={isLoading}
						noOptionsText="No company users found"
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						options={members}
						value={managerSelected}
						onChange={(_, val) => setManagerSelected(val)}
						getOptionLabel={(o) => `${o.name} (@${o.username})`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						renderInput={(params) => (
							<TextField
								{...params}
								label="Managers (Stage Execution & Progress Status)"
								placeholder="Select managers..."
								helperText="Allocated managers can update Manager Status, assign workers, and confirm stage completion."
							/>
						)}
						renderOption={(props, option) => renderMemberOption(props, option, 'primary.main')}
						renderTags={(tagValue, getTagProps) =>
							tagValue.map((option, index) => (
								<Chip
									{...getTagProps({ index })}
									key={option.id}
									size="small"
									color="primary"
									variant="outlined"
									label={`Mgr · ${option.name}`}
								/>
							))
						}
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
					disabled={allocate.isPending}
					sx={{ textTransform: 'none' }}
				>
					{allocate.isPending ? 'Saving...' : 'Save Allocation'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
