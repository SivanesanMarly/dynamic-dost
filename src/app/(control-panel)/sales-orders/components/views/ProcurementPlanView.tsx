import { useNavigate, useParams } from 'react-router';
import { useGenerateProcurement, useProcurementPreview } from '../../api/hooks/useSalesOrders';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	Alert,
	Box,
	Button,
	Chip,
	CircularProgress,
	Divider,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Tooltip,
	Typography,
} from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import { ProcurementComponent } from '../../api/types';

const STATUS_COLOR: Record<string, 'success' | 'warning' | 'error'> = {
	available: 'success',
	partial: 'warning',
	shortfall: 'error',
};

const STATUS_LABEL: Record<string, string> = {
	available: 'Available',
	partial: 'Partial',
	shortfall: 'Shortfall',
};

function ComponentRow({ comp }: { comp: ProcurementComponent }) {
	const color = STATUS_COLOR[comp.status];
	return (
		<TableRow
			sx={{
				backgroundColor:
					comp.status === 'shortfall'
						? 'rgba(211,47,47,0.04)'
						: comp.status === 'partial'
							? 'rgba(237,108,2,0.04)'
							: 'inherit',
			}}
		>
			<TableCell sx={{ pl: 5 }}>
				<Typography variant="body2" fontWeight={500}>
					{comp.product_name}
				</Typography>
				{comp.product_code && (
					<Typography variant="caption" color="text.secondary">
						{comp.product_code}
					</Typography>
				)}
				{comp.uom_not_found && (
					<Tooltip title={`UOM code "${comp.uom_code}" not found – component skipped`}>
						<Chip label="UOM missing" size="small" color="error" sx={{ ml: 1, height: 16, fontSize: '0.6rem' }} />
					</Tooltip>
				)}
			</TableCell>
			<TableCell align="right">
				<Typography variant="body2">
					{comp.required_qty} {comp.uom_name}
				</Typography>
			</TableCell>
			<TableCell align="right">
				<Typography variant="body2" color={Number(comp.current_stock) > 0 ? 'text.primary' : 'text.disabled'}>
					{comp.current_stock}
				</Typography>
			</TableCell>
			<TableCell align="right">
				<Typography variant="body2" color={Number(comp.so_reserved_qty) > 0 ? 'warning.main' : 'text.disabled'}>
					{comp.so_reserved_qty}
				</Typography>
			</TableCell>
			<TableCell align="right">
				<Typography variant="body2" color={Number(comp.available_qty) > 0 ? 'success.main' : 'text.disabled'} fontWeight={600}>
					{comp.available_qty}
				</Typography>
			</TableCell>
			<TableCell align="right">
				<Typography variant="body2" color="success.main">
					{comp.to_reserve_qty}
				</Typography>
			</TableCell>
			<TableCell align="right">
				<Typography
					variant="body2"
					color={Number(comp.shortfall_qty) > 0 ? 'error.main' : 'text.disabled'}
					fontWeight={Number(comp.shortfall_qty) > 0 ? 700 : 400}
				>
					{comp.shortfall_qty}
				</Typography>
			</TableCell>
			<TableCell align="center">
				<Chip
					label={STATUS_LABEL[comp.status]}
					size="small"
					color={color}
					sx={{ fontWeight: 600, fontSize: '0.7rem' }}
				/>
			</TableCell>
			<TableCell>
				<Typography variant="body2" color={comp.supplier_name ? 'text.primary' : 'text.disabled'}>
					{comp.supplier_name ?? '—'}
				</Typography>
			</TableCell>
		</TableRow>
	);
}

export default function ProcurementPlanView() {
	const { orderId } = useParams<{ orderId: string }>();
	const navigate = useNavigate();
	const id = Number(orderId);

	const { data: preview, isLoading } = useProcurementPreview(id);
	const { mutate: generate, isPending: generating } = useGenerateProcurement();

	if (isLoading) return <FuseLoading />;
	if (!preview) return null;

	const { sales_order, items, items_without_bom, already_generated, can_generate } = preview;

	const totalComponents = items.reduce((sum, it) => sum + it.components.length, 0);
	const shortfallCount  = items.reduce((sum, it) => sum + it.components.filter((c) => c.status !== 'available').length, 0);
	const availableCount  = totalComponents - shortfallCount;

	const handleGenerate = () => {
		generate(id, {
			onSuccess: (result) => {
				const msgs: string[] = [];
				if (result.reservations_created > 0)
					msgs.push(`${result.reservations_created} reservation(s) created`);
				if (result.purchase_orders_created.length > 0)
					msgs.push(`POs: ${result.purchase_orders_created.map((p) => p.order_number).join(', ')}`);
				enqueueSnackbar(msgs.join(' · ') || 'Procurement generated', { variant: 'success' });
				if (result.purchase_orders_created.length > 0) {
					navigate(`/apps/purchases/orders/${result.purchase_orders_created[0].id}`);
				} else {
					navigate(-1);
				}
			},
			onError: async (err: any) => {
				const d = await err.response?.json?.() as { detail?: string } | undefined;
				enqueueSnackbar(d?.detail || 'Failed to generate procurement', { variant: 'error' });
			},
		});
	};

	return (
		<Box sx={{ p: 3, maxWidth: 1400, mx: 'auto' }}>
			{/* Header */}
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
				<Button
					variant="outlined"
					size="small"
					startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
					onClick={() => navigate(-1)}
				>
					Back
				</Button>
				<Box>
					<Typography variant="h5" fontWeight={700}>
						Procurement Plan
					</Typography>
					<Typography variant="body2" color="text.secondary">
						Sales Order: <strong>{sales_order.order_number}</strong>
					</Typography>
				</Box>
			</Box>

			{/* Status banners */}
			{already_generated && (
				<Alert severity="info" sx={{ mb: 2 }}>
					Procurement has already been generated for this order. Cancel the order to release existing
					reservations before re-generating.
				</Alert>
			)}

			{items_without_bom.length > 0 && (
				<Alert severity="warning" sx={{ mb: 2 }}>
					No active BOM found for: <strong>{items_without_bom.join(', ')}</strong>
				</Alert>
			)}

			{/* Summary chips */}
			<Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
				<Paper variant="outlined" sx={{ px: 2, py: 1.5, textAlign: 'center', minWidth: 130 }}>
					<Typography variant="h6" fontWeight={700}>
						{totalComponents}
					</Typography>
					<Typography variant="caption" color="text.secondary">
						Total Components
					</Typography>
				</Paper>
				<Paper variant="outlined" sx={{ px: 2, py: 1.5, textAlign: 'center', minWidth: 130 }}>
					<Typography variant="h6" fontWeight={700} color="success.main">
						{availableCount}
					</Typography>
					<Typography variant="caption" color="text.secondary">
						In Stock
					</Typography>
				</Paper>
				<Paper variant="outlined" sx={{ px: 2, py: 1.5, textAlign: 'center', minWidth: 130 }}>
					<Typography variant="h6" fontWeight={700} color="error.main">
						{shortfallCount}
					</Typography>
					<Typography variant="caption" color="text.secondary">
						Need PO
					</Typography>
				</Paper>
			</Box>

			{/* Per-SO-item breakdown */}
			{items.map((soItem) => (
				<Paper key={soItem.so_item_id} variant="outlined" sx={{ mb: 3 }}>
					{/* SO Item header */}
					<Box
						sx={{
							px: 2,
							py: 1.5,
							backgroundColor: 'grey.50',
							display: 'flex',
							alignItems: 'center',
							gap: 2,
							borderBottom: '1px solid',
							borderColor: 'divider',
						}}
					>
						<FuseSvgIcon size={18} color="action">lucide:package</FuseSvgIcon>
						<Typography fontWeight={600}>{soItem.product_name}</Typography>
						<Typography variant="body2" color="text.secondary">
							{soItem.quantity} {soItem.uom_name}
						</Typography>
						<Chip label={`BOM: ${soItem.bom_code}`} size="small" variant="outlined" sx={{ ml: 'auto' }} />
					</Box>

					{soItem.components.length === 0 ? (
						<Box sx={{ p: 2 }}>
							<Typography variant="body2" color="text.secondary">
								No components found in BOM.
							</Typography>
						</Box>
					) : (
						<Table size="small">
							<TableHead>
								<TableRow sx={{ backgroundColor: 'grey.100' }}>
									<TableCell>Raw Material</TableCell>
									<TableCell align="right">Required</TableCell>
									<TableCell align="right">Current Stock</TableCell>
									<TableCell align="right">SO Reserved</TableCell>
									<TableCell align="right">Available</TableCell>
									<TableCell align="right">To Reserve</TableCell>
									<TableCell align="right">Shortfall (→ PO)</TableCell>
									<TableCell align="center">Status</TableCell>
									<TableCell>Supplier</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{soItem.components.map((comp) => (
									<ComponentRow key={`${comp.product_id}-${comp.uom_id}`} comp={comp} />
								))}
							</TableBody>
						</Table>
					)}
				</Paper>
			))}

			<Divider sx={{ my: 3 }} />

			{/* Action */}
			<Box sx={{ display: 'flex', gap: 2 }}>
				<Button variant="outlined" onClick={() => navigate(-1)}>
					Cancel
				</Button>
				<Button
					variant="contained"
					color="primary"
					disabled={!can_generate || generating}
					startIcon={
						generating ? (
							<CircularProgress size={16} color="inherit" />
						) : (
							<FuseSvgIcon size={16}>lucide:package-search</FuseSvgIcon>
						)
					}
					onClick={handleGenerate}
				>
					{generating
						? 'Generating...'
						: already_generated
							? 'Already Generated'
							: 'Confirm & Generate Procurement'}
				</Button>
			</Box>
		</Box>
	);
}
