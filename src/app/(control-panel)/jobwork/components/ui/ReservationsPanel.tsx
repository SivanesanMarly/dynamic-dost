import {
	Alert,
	Box,
	Button,
	Chip,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Typography
} from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import { fmtDateTime, fmtQty } from './format';
import { useOrderReservations, useReleaseReservations } from '../../api/hooks/useJobWorkOrders';
import { getErrorMessage } from '../../api/services/jobworkApi';

type Props = { orderId: number; canManage: boolean; orderClosed: boolean };

/** Raw material reserved for this order line. The user can release it at any time. */
function ReservationsPanel({ orderId, canManage, orderClosed }: Props) {
	const { data: rows = [] } = useOrderReservations(orderId);
	const { mutateAsync, isPending } = useReleaseReservations();

	if (rows.length === 0) return null;

	const active = rows.filter((r) => !r.is_released);

	const release = async (ids?: number[]) => {
		if (!window.confirm(ids ? 'Release this reservation?' : 'Release all active reservations of this order line?'))
			return;

		try {
			const res = await mutateAsync({ id: orderId, ids });
			enqueueSnackbar(`Released ${res.released_count ?? ''} reservation(s)`, { variant: 'success' });
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<Paper
			variant="outlined"
			sx={{ p: 2, borderRadius: 3 }}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1, flexWrap: 'wrap' }}>
				<Typography sx={{ fontWeight: 700, flex: 1 }}>Raw material reserved for this order line</Typography>
				{canManage && !orderClosed && active.length > 0 && (
					<Button
						size="small"
						variant="outlined"
						color="warning"
						disabled={isPending}
						onClick={() => release()}
						sx={{ textTransform: 'none' }}
					>
						Release all
					</Button>
				)}
			</Box>
			<Alert
				severity="info"
				sx={{ mb: 1 }}
			>
				You decide whether this material stays reserved or is released (for example when it goes to the job
				worker). To reserve again later, use “Generate procurement” on the sales order.
			</Alert>
			<Table size="small">
				<TableHead>
					<TableRow>
						<TableCell sx={{ fontWeight: 700 }}>Material</TableCell>
						<TableCell
							sx={{ fontWeight: 700 }}
							align="right"
						>
							Reserved
						</TableCell>
						<TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
						<TableCell />
					</TableRow>
				</TableHead>
				<TableBody>
					{rows.map((r) => (
						<TableRow key={r.id}>
							<TableCell>
								<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{r.product_name}</Typography>
								<Typography
									variant="caption"
									color="text.secondary"
								>
									{r.product_code}
								</Typography>
							</TableCell>
							<TableCell align="right">
								{fmtQty(r.reserved_qty, 4)} {r.uom_code}
							</TableCell>
							<TableCell>
								{r.is_released ? (
									<Chip
										size="small"
										variant="outlined"
										label={`Released ${fmtDateTime(r.released_at)}`}
									/>
								) : (
									<Chip
										size="small"
										color="warning"
										label="Reserved"
									/>
								)}
							</TableCell>
							<TableCell align="right">
								{canManage && !orderClosed && !r.is_released && (
									<Button
										size="small"
										disabled={isPending}
										onClick={() => release([r.id])}
										sx={{ textTransform: 'none' }}
									>
										Release
									</Button>
								)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</Paper>
	);
}

export default ReservationsPanel;
