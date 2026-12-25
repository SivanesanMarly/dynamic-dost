import { useEffect, useState } from 'react';
import { Alert, FormControlLabel, Radio, RadioGroup, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useUpdateJobWorkOrder } from '../../api/hooks/useJobWorkOrders';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { DeliveryMode, JobWorkOrder } from '../../api/types';

type Props = { open: boolean; order: JobWorkOrder; onClose: () => void };

function EditOrderDialog({ open, order, onClose }: Props) {
	const [fromStock, setFromStock] = useState('');
	const [forJob, setForJob] = useState('');
	const [mode, setMode] = useState<DeliveryMode>('partial');
	const [orderDate, setOrderDate] = useState('');
	const [dueDate, setDueDate] = useState('');
	const [remarks, setRemarks] = useState('');
	const { mutateAsync, isPending } = useUpdateJobWorkOrder();

	const started = order.stages.some((s) => s.status === 'completed' || s.status === 'in_progress');

	useEffect(() => {
		if (open) {
			setFromStock(String(Number(order.qty_from_stock)));
			setForJob(String(Number(order.qty_for_job_work)));
			setMode(order.delivery_mode);
			setOrderDate(order.order_date ?? '');
			setDueDate(order.due_date ?? '');
			setRemarks(order.remarks ?? '');
		}
	}, [open, order]);

	const submit = async () => {
		try {
			await mutateAsync({
				id: order.id,
				data: {
					...(started ? {} : { qty_from_stock: fromStock || 0, qty_for_job_work: forJob }),
					delivery_mode: mode,
					...(orderDate ? { order_date: orderDate } : {}),
					due_date: dueDate || null,
					remarks
				}
			});
			enqueueSnackbar('Order updated', { variant: 'success' });
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Edit ${order.order_number}`}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
		>
			{started && <Alert severity="info">Quantities cannot be changed after a stage has started.</Alert>}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextField
					label={`From stock (${order.uom_code})`}
					type="number"
					disabled={started}
					value={fromStock}
					onChange={(e) => setFromStock(e.target.value)}
				/>
				<TextField
					label={`By job work (${order.uom_code})`}
					type="number"
					disabled={started}
					value={forJob}
					onChange={(e) => setForJob(e.target.value)}
				/>
			</div>
			<RadioGroup
				value={mode}
				onChange={(e) => setMode(e.target.value as DeliveryMode)}
			>
				<FormControlLabel
					value="partial"
					control={<Radio size="small" />}
					label="Deliver stock part now, balance after job work"
				/>
				<FormControlLabel
					value="full"
					control={<Radio size="small" />}
					label="Deliver everything together after job work"
				/>
			</RadioGroup>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextField
					label="Order date"
					type="date"
					value={orderDate}
					onChange={(e) => setOrderDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Due date"
					type="date"
					value={dueDate}
					onChange={(e) => setDueDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>
			<TextField
				label="Remarks"
				multiline
				minRows={2}
				value={remarks}
				onChange={(e) => setRemarks(e.target.value)}
			/>
		</FormDialog>
	);
}

export default EditOrderDialog;
