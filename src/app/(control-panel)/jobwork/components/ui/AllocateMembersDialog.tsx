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
	const [selected, setSelected] = useState<JobWorkCompanyMember[]>([]);
	const initializedKeyRef = useRef<string | null>(null);

	useEffect(() => {
		if (!open || !order) {
			initializedKeyRef.current = null;
			return;
		}
		if (isLoading) return;
		const key = `${order.id}`;
		if (initializedKeyRef.current === key) return;
		const ids = new Set(order.assigned_members ?? []);
		setSelected(members.filter((m) => ids.has(m.id)));
		initializedKeyRef.current = key;
	}, [open, order, members, isLoading]);

	const handleSave = async () => {
		if (!order) return;
		try {
			await allocate.mutateAsync({ id: order.id, memberIds: selected.map((m) => m.id) });
			enqueueSnackbar(
				selected.length
					? `Allocated ${order.order_number} to ${selected.length} member(s).`
					: `Cleared member allocation on ${order.order_number} (visible to admins only).`,
				{ variant: 'success' }
			);
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
			<DialogTitle>
				<Stack direction="row" spacing={1} alignItems="center">
					<FuseSvgIcon size={20} color="primary">
						lucide:users
					</FuseSvgIcon>
					<Box>
						<Typography variant="subtitle1" fontWeight={700}>
							Allocate Team Members
						</Typography>
						{order && (
							<Typography variant="caption" color="text.secondary">
								{order.order_number} · {order.product_name} ({order.customer_name})
							</Typography>
						)}
					</Box>
				</Stack>
			</DialogTitle>
			<DialogContent dividers>
				<Stack spacing={2}>
					<Alert severity="info" icon={<FuseSvgIcon size={18}>lucide:shield-check</FuseSvgIcon>}>
						Only the allocated team members (and Super Admins / Company Admins) will see and operate on
						this Job Work Order, its stages, assignments, issues, receipts, and bills.
					</Alert>

					<Autocomplete
						multiple
						loading={isLoading}
						noOptionsText="No team members found"
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						options={members}
						value={selected}
						onChange={(_, val) => setSelected(val)}
						getOptionLabel={(o) => `${o.name} (@${o.username})`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						renderInput={(params) => (
							<TextField
								{...params}
								label="Select Members"
								placeholder="Choose team members..."
								helperText="Leave empty to keep this job work visible only to Admins."
							/>
						)}
						renderOption={(props, option) => (
							<li {...props} key={option.id}>
								<Stack direction="row" spacing={1.25} alignItems="center" width="100%">
									<Avatar sx={{ width: 28, height: 28, fontSize: 12, bgcolor: 'primary.main' }}>
										{option.name.charAt(0).toUpperCase()}
									</Avatar>
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<Typography variant="body2" fontWeight={600} noWrap>
											{option.name}
										</Typography>
										<Typography variant="caption" color="text.secondary" noWrap>
											@{option.username}
											{option.email ? ` · ${option.email}` : ''}
										</Typography>
									</Box>
									{option.roles && option.roles.length > 0 && (
										<Chip size="small" label={option.roles[0]} variant="outlined" />
									)}
								</Stack>
							</li>
						)}
						renderTags={(tagValue, getTagProps) =>
							tagValue.map((option, index) => (
								<Chip
									{...getTagProps({ index })}
									key={option.id}
									size="small"
									color="primary"
									variant="outlined"
									label={option.name}
								/>
							))
						}
					/>
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>Cancel</Button>
				<Button variant="contained" onClick={handleSave} disabled={allocate.isPending}>
					{allocate.isPending ? 'Saving...' : 'Save Allocation'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
