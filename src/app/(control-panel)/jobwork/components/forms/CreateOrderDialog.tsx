import { useEffect, useMemo, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Checkbox,
	FormControlLabel,
	MenuItem,
	Radio,
	RadioGroup,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Typography
} from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { fmtQty } from '../ui/format';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useCreateJobWorkOrder } from '../../api/hooks/useJobWorkOrders';
import { useJobWorkCategories } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { DeliveryMode, JobWorkOrder, SkipReasonType, StockCheckLine, StockCheckResult } from '../../api/types';

type Row = {
	category: number;
	name: string;
	skip: boolean;
	skipType: SkipReasonType;
	skipReason: string;
	qty: string;
	uom: number | null;
};

type Props = {
	open: boolean;
	salesOrder: StockCheckResult | null;
	line: StockCheckLine | null;
	onClose: () => void;
	onCreated: (order: JobWorkOrder) => void;
};

function CreateOrderDialog({ open, salesOrder, line, onClose, onCreated }: Props) {
	const { data: categories = [] } = useJobWorkCategories();
	const { data: uoms = [] } = useUoms();
	const { mutateAsync, isPending } = useCreateJobWorkOrder();

	const [fromStock, setFromStock] = useState('0');
	const [forJob, setForJob] = useState('0');
	const [mode, setMode] = useState<DeliveryMode>('partial');
	const [dueDate, setDueDate] = useState('');
	const [remarks, setRemarks] = useState('');
	const [rows, setRows] = useState<Row[]>([]);

	const activeCategories = useMemo(
		() => categories.filter((c) => c.is_active).sort((a, b) => a.sequence - b.sequence),
		[categories]
	);

	useEffect(() => {
		if (!open || !line) return;

		const job = Number(line.suggested_job_work_qty) || Number(line.remaining_qty);
		const stock = Number(line.remaining_qty) - job;
		setFromStock(String(stock > 0 ? stock : 0));
		setForJob(String(job));
		setMode(stock > 0 ? 'partial' : 'full');
		setDueDate(salesOrder?.delivery_date ?? '');
		setRemarks('');
		setRows(
			activeCategories.map((c) => ({
				category: c.id!,
				name: c.name,
				skip: false,
				skipType: 'not_required',
				skipReason: '',
				qty: String(job),
				uom: line.uom
			}))
		);
	}, [open, line, salesOrder, activeCategories]);

	if (!line || !salesOrder) return null;

	const remaining = Number(line.remaining_qty);
	const total = (Number(fromStock) || 0) + (Number(forJob) || 0);
	const patchRow = (i: number, patch: Partial<Row>) =>
		setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

	const submit = async () => {
		if (!(Number(forJob) > 0)) {
			enqueueSnackbar('Job work quantity must be more than zero', { variant: 'warning' });
			return;
		}

		if (total > remaining) {
			enqueueSnackbar(`Stock part + job work part is more than the remaining ${fmtQty(remaining)}`, {
				variant: 'warning'
			});
			return;
		}

		if (rows.length === 0 || rows.every((r) => r.skip)) {
			enqueueSnackbar('At least one stage must be done (not skipped)', { variant: 'warning' });
			return;
		}

		const badSkip = rows.find((r) => r.skip && r.skipType === 'other' && !r.skipReason.trim());

		if (badSkip) {
			enqueueSnackbar(`Write the reason for skipping ${badSkip.name}`, { variant: 'warning' });
			return;
		}

		try {
			const order = await mutateAsync({
				sales_order_item: line.sales_order_item,
				qty_from_stock: fromStock || 0,
				qty_for_job_work: forJob,
				delivery_mode: mode,
				due_date: dueDate || null,
				remarks,
				stages: rows.map((r) => ({
					category: r.category,
					planned_qty: r.skip || r.qty === '' ? null : r.qty,
					uom: r.uom,
					skip: r.skip,
					skip_reason_type: r.skip ? r.skipType : '',
					skip_reason: r.skip ? r.skipReason : ''
				}))
			});
			enqueueSnackbar(`Job work order ${order.order_number} created`, { variant: 'success' });
			onCreated(order);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Create job work – ${line.product_name}`}
			submitLabel="Create job work order"
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="lg"
		>
			<Alert
				severity="info"
				sx={{ alignItems: 'center' }}
			>
				Order {salesOrder.sales_order_number} · {salesOrder.customer_name} · Remaining to plan:{' '}
				<b>
					{fmtQty(remaining)} {line.uom_code}
				</b>{' '}
				· Available stock: <b>{fmtQty(line.available_qty)}</b>
			</Alert>

			<Typography variant="subtitle2">1. How much from stock and how much by job work?</Typography>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<TextField
					label={`From stock (${line.uom_code})`}
					type="number"
					value={fromStock}
					onChange={(e) => setFromStock(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					label={`By job work (${line.uom_code})`}
					type="number"
					required
					value={forJob}
					onChange={(e) => setForJob(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					label="Due date"
					type="date"
					value={dueDate}
					onChange={(e) => setDueDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>
			{total > remaining && (
				<Alert severity="error">
					Total {fmtQty(total)} is more than the remaining {fmtQty(remaining)}.
				</Alert>
			)}

			{Number(fromStock) > 0 && (
				<Box>
					<Typography
						variant="body2"
						sx={{ mb: 0.5 }}
					>
						When should the stock part be delivered?
					</Typography>
					<RadioGroup
						value={mode}
						onChange={(e) => setMode(e.target.value as DeliveryMode)}
					>
						<FormControlLabel
							value="partial"
							control={<Radio size="small" />}
							label="Deliver the stock part now, balance after job work (partial delivery)"
						/>
						<FormControlLabel
							value="full"
							control={<Radio size="small" />}
							label="Wait and deliver everything together after job work"
						/>
					</RadioGroup>
				</Box>
			)}

			<Typography variant="subtitle2">2. Stages (set quantity and unit for each stage)</Typography>
			<Box sx={{ overflowX: 'auto' }}>
				<Table size="small">
					<TableHead>
						<TableRow>
							<TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Skip?</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Quantity</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Unit</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.map((r, i) => (
							<TableRow
								key={r.category}
								sx={{ opacity: r.skip ? 0.7 : 1 }}
							>
								<TableCell sx={{ minWidth: 150 }}>
									<Typography fontWeight={600}>
										{i + 1}. {r.name}
									</Typography>
								</TableCell>
								<TableCell sx={{ minWidth: 260 }}>
									<Checkbox
										size="small"
										checked={r.skip}
										onChange={(e) => patchRow(i, { skip: e.target.checked })}
									/>
									{r.skip && (
										<Box sx={{ display: 'inline-flex', gap: 1, verticalAlign: 'middle' }}>
											<TextField
												select
												size="small"
												value={r.skipType}
												onChange={(e) =>
													patchRow(i, { skipType: e.target.value as SkipReasonType })
												}
												sx={{ minWidth: 170 }}
											>
												<MenuItem value="not_required">Not needed</MenuItem>
												<MenuItem value="already_finished">Already finished</MenuItem>
												<MenuItem value="other">Other</MenuItem>
											</TextField>
											{r.skipType === 'other' && (
												<TextField
													size="small"
													placeholder="Reason"
													value={r.skipReason}
													onChange={(e) => patchRow(i, { skipReason: e.target.value })}
												/>
											)}
										</Box>
									)}
								</TableCell>
								<TableCell sx={{ minWidth: 130 }}>
									<TextField
										size="small"
										type="number"
										disabled={r.skip}
										value={r.qty}
										onChange={(e) => patchRow(i, { qty: e.target.value })}
										slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
									/>
								</TableCell>
								<TableCell sx={{ minWidth: 190 }}>
									<Autocomplete
										size="small"
										disabled={r.skip}
										options={uoms}
										getOptionLabel={(o) => `${o.name} (${o.code})`}
										value={uoms.find((u) => u.id === r.uom) ?? null}
										onChange={(_, v) => patchRow(i, { uom: v?.id ?? null })}
										renderInput={(p) => <TextField {...p} />}
										disableClearable={false}
									/>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Box>
			{rows.length === 0 && (
				<Alert severity="warning">No job work categories found. Add them in Job Work Masters first.</Alert>
			)}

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

export default CreateOrderDialog;
