import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Box, Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useTransfer, useExecuteTransfer, useCancelTransfer } from '../../api/hooks/useInventory';
import { InventoryShell, InventoryActionButton } from '../ui/InventoryShell';

const STATUS_COLOR: Record<string, 'warning' | 'success' | 'error'> = {
	pending: 'warning',
	completed: 'success',
	cancelled: 'error'
};

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return String(first[0]);
			return JSON.stringify(body);
		} catch {
			/* fall through */
		}
	}
	return e instanceof Error ? e.message : 'An unexpected error occurred.';
}

function Field({ label, value }: { label: string; value?: string | null }) {
	return (
		<Box>
			<Typography variant="caption" color="text.secondary">
				{label}
			</Typography>
			<Typography variant="body2" fontWeight={600}>
				{value || '—'}
			</Typography>
		</Box>
	);
}

export default function StockTransferDetailView() {
	const navigate = useNavigate();
	const { id } = useParams();
	const { data: transfer, isLoading } = useTransfer(Number(id));
	const executeMutation = useExecuteTransfer();
	const cancelMutation = useCancelTransfer();
	const [error, setError] = useState('');

	async function run(action: 'execute' | 'cancel') {
		if (!transfer) return;
		const msg = action === 'execute' ? 'Approve this stock transfer? Stock will move immediately.' : 'Cancel this transfer?';
		if (!confirm(msg)) return;
		setError('');
		try {
			await (action === 'execute' ? executeMutation : cancelMutation).mutateAsync(transfer.id);
		} catch (e) {
			setError(await parseApiError(e));
		}
	}

	const from =
		transfer?.transfer_type === 'DEPT_TO_WH' || transfer?.transfer_type === 'DEPT_TO_DEPT'
			? transfer.from_department_name
			: transfer?.warehouse_name;
	const to =
		transfer?.transfer_type === 'DEPT_TO_WH'
			? transfer.warehouse_name
			: transfer?.transfer_type === 'WH_TO_WH'
				? transfer.to_warehouse_name
				: transfer?.to_department_name;

	return (
		<InventoryShell
			icon="lucide:arrow-left-right"
			title={transfer ? `Transfer ${transfer.transfer_number}` : 'Stock Transfer'}
			subtitle="Stock transfer details"
			actions={
				<Stack direction="row" spacing={1}>
					<InventoryActionButton
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						onClick={() => navigate('/apps/inventory/transfers')}
					>
						Back
					</InventoryActionButton>
					{transfer?.status === 'pending' && (
						<>
							<InventoryActionButton
								startIcon={<FuseSvgIcon size={16}>lucide:play</FuseSvgIcon>}
								onClick={() => run('execute')}
							>
								Approve
							</InventoryActionButton>
							<InventoryActionButton
								startIcon={<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>}
								onClick={() => run('cancel')}
							>
								Cancel
							</InventoryActionButton>
						</>
					)}
				</Stack>
			}
		>
			{error && (
				<Alert severity="error" onClose={() => setError('')}>
					{error}
				</Alert>
			)}
			{isLoading && <Typography>Loading…</Typography>}
			{!isLoading && !transfer && <Alert severity="warning">Transfer not found.</Alert>}
			{transfer && (
				<Stack spacing={3} sx={{ overflow: 'auto' }}>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
						<Field label="Number" value={transfer.transfer_number} />
						<Field label="Date" value={transfer.transfer_date} />
						<Field label="Mode" value={transfer.delivery_mode === 'box' ? 'Box-wise' : 'Loose Stock'} />
						<Box>
							<Typography variant="caption" color="text.secondary">
								Status
							</Typography>
							<Box>
								<Chip
									size="small"
									label={transfer.status}
									color={STATUS_COLOR[transfer.status] ?? 'default'}
								/>
							</Box>
						</Box>
						<Field label="From" value={from} />
						<Field label="To" value={to} />
						<Field label="Remarks" value={transfer.remarks} />
					</Box>
					<Box sx={{ overflowX: 'auto' }}>
						<Table size="small">
							<TableHead>
								<TableRow>
									<TableCell>Product</TableCell>
									<TableCell>Box</TableCell>
									<TableCell align="right">Quantity</TableCell>
									<TableCell>UOM</TableCell>
									<TableCell align="right">Net Wt</TableCell>
									<TableCell>Remarks</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{transfer.items.map((it, i) => (
									<TableRow key={it.id ?? i}>
										<TableCell>
											{it.product_code ? `${it.product_code} — ` : ''}
											{it.product_name ?? it.product}
										</TableCell>
										<TableCell>{it.box_number || '—'}</TableCell>
										<TableCell align="right">{it.quantity}</TableCell>
										<TableCell>{it.uom_code ?? it.uom}</TableCell>
										<TableCell align="right">{it.net_weight ?? '—'}</TableCell>
										<TableCell>{it.remarks || '—'}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</Box>
				</Stack>
			)}
		</InventoryShell>
	);
}
