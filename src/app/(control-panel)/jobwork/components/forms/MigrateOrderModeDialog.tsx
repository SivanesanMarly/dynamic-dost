'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { enqueueSnackbar } from 'notistack';
import { useDepartmentsMinimal, useWarehousesMinimal } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import FormDialog from '../ui/FormDialog';
import { JobWorkModeChip } from '../ui/StatusChips';
import { fmtQty } from '../ui/format';
import { useMigrateJobWorkMode } from '../../api/hooks/useJobWorkOrders';
import { getErrorMessage } from '../../api/services/jobworkApi';
import type { JobWorkMode, JobWorkOrder, MigrateJobWorkModeResult } from '../../api/types';

type DeptOption = { id: number; name: string; code: string };
type WhOption = {
	id: number;
	name: string;
	code: string;
	warehouse_type?: 'internal' | 'external' | 'both';
};

interface MigrateOrderModeDialogProps {
	open: boolean;
	order: JobWorkOrder | null;
	onClose: () => void;
	onMigrated?: (result: MigrateJobWorkModeResult) => void;
}

export function MigrateOrderModeDialog({ open, order, onClose, onMigrated }: MigrateOrderModeDialogProps) {
	const migrate = useMigrateJobWorkMode();
	const totalQty = order ? Number(order.qty_for_job_work || 0) : 0;
	const canSplit = totalQty > 1;
	const targetMode: JobWorkMode = order?.job_work_mode === 'internal' ? 'external' : 'internal';
	const currentLabel = order?.job_work_mode === 'internal' ? 'Internal Job Work' : 'External Job Work';
	const targetLabel = targetMode === 'internal' ? 'Internal Job Work' : 'External Job Work';

	const { data: rawWarehouses = [], isLoading: warehousesLoading } = useWarehousesMinimal(targetMode);
	const targetWarehouses = useMemo(
		() => (Array.isArray(rawWarehouses) ? (rawWarehouses as WhOption[]) : []),
		[rawWarehouses]
	);
	const { data: rawDepts = [] } = useDepartmentsMinimal();
	const departments = useMemo(
		() => (Array.isArray(rawDepts) ? (rawDepts as DeptOption[]) : []),
		[rawDepts]
	);

	const [migrationType, setMigrationType] = useState<'split' | 'switch'>('split');
	const [migrateQty, setMigrateQty] = useState('');
	const [targetWarehouse, setTargetWarehouse] = useState<WhOption | null>(null);
	const [department, setDepartment] = useState<DeptOption | null>(null);
	const [reason, setReason] = useState('');
	const [error, setError] = useState('');

	useEffect(() => {
		if (!open || !order) return;
		const qty = Number(order.qty_for_job_work || 0);
		const defaultType = qty > 1 ? 'split' : 'switch';
		setMigrationType(defaultType);
		const half = qty > 1 ? Number((qty / 2).toFixed(2)) : 0;
		setMigrateQty(half ? String(half) : '');
		setTargetWarehouse(null);
		setDepartment(null);
		setReason('');
		setError('');
	}, [open, order]);

	// Auto-select the primary target Internal/External warehouse as soon as options load
	useEffect(() => {
		if (!open || !order || targetWarehouses.length === 0) return;
		if (!targetWarehouse || !targetWarehouses.some((w) => w.id === targetWarehouse.id)) {
			const preferred =
				targetWarehouses.find((w) => w.warehouse_type === targetMode) ?? targetWarehouses[0] ?? null;
			setTargetWarehouse(preferred);
		}
	}, [open, order, targetMode, targetWarehouses, targetWarehouse]);

	const numericMove = Number(migrateQty || 0);
	const remainingQty = Math.max(0, Number((totalQty - numericMove).toFixed(4)));
	const completedStages = order ? order.stages.filter((s) => s.status === 'completed').length : 0;

	const setPreset = (pct: number) => {
		if (!totalQty) return;
		const raw = (totalQty * pct) / 100;
		const rounded = Number.isInteger(totalQty) ? Math.max(1, Math.min(totalQty - 1, Math.round(raw))) : Number(raw.toFixed(2));
		setMigrateQty(String(rounded));
		setError('');
	};

	const submit = async () => {
		if (!order) return;
		setError('');
		if (migrationType === 'split') {
			if (!numericMove || numericMove <= 0) {
				setError('Enter the quantity to migrate.');
				return;
			}
			if (numericMove >= totalQty) {
				setError(
					`Split quantity must be less than ${fmtQty(totalQty)}. To move everything, pick "Switch Entire Remaining Order".`
				);
				return;
			}
		}

		try {
			const res = await migrate.mutateAsync({
				id: order.id,
				data: {
					target_mode: targetMode,
					migration_type: migrationType,
					migrate_qty: migrationType === 'split' ? numericMove : undefined,
					warehouse: targetWarehouse?.id ?? null,
					department: targetMode === 'internal' ? (department?.id ?? null) : null,
					reason: reason.trim()
				}
			});
			if (res.migration_type === 'split' && res.migrated_order) {
				enqueueSnackbar(
					`Migrated ${fmtQty(res.migrated_order.qty_for_job_work)} ${order.uom_code} to ${res.migrated_order.order_number} (${targetLabel})`,
					{ variant: 'success' }
				);
			} else {
				enqueueSnackbar(`Switched ${order.order_number} to ${targetLabel}`, { variant: 'success' });
			}
			onClose();
			onMigrated?.(res);
		} catch (e) {
			setError(await getErrorMessage(e));
		}
	};

	if (!order) return null;

	return (
		<FormDialog
			open={open}
			onClose={onClose}
			title={`Migrate to ${targetLabel}`}
			onSubmit={submit}
			saving={migrate.isPending}
			submitLabel={
				migrationType === 'split'
					? `Split & Migrate to ${targetMode === 'external' ? 'External' : 'Internal'}`
					: `Switch Order to ${targetMode === 'external' ? 'External' : 'Internal'}`
			}
			maxWidth="sm"
		>
			<Stack spacing={2}>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					<b>{order.order_number}</b> · {order.product_name} ({fmtQty(order.qty_for_job_work)} {order.uom_code})
				</Typography>
				{error && <Alert severity="error">{error}</Alert>}

				{/* Direction banner */}
				<Paper
					variant="outlined"
					sx={{
						p: 1.5,
						borderRadius: 2.5,
						bgcolor: 'action.hover',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						flexWrap: 'wrap',
						gap: 1
					}}
				>
					<Stack
						direction="row"
						alignItems="center"
						spacing={1}
					>
						<JobWorkModeChip mode={order.job_work_mode} />
						<FuseSvgIcon size={16}>lucide:arrow-right</FuseSvgIcon>
						<JobWorkModeChip mode={targetMode} />
					</Stack>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{completedStages > 0
							? `${completedStages} completed stage(s) will stay preserved`
							: 'Ready to continue immediately'}
					</Typography>
				</Paper>

				{/* Choose Split (Half / Partial) vs Switch Entire Remaining Order */}
				<Stack spacing={1.25}>
					<Typography
						variant="subtitle2"
						sx={{ fontWeight: 700, fontSize: 13 }}
					>
						How would you like to migrate?
					</Typography>
					<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
						<Paper
							variant="outlined"
							onClick={() => canSplit && setMigrationType('split')}
							sx={{
								p: 1.5,
								borderRadius: 2.5,
								cursor: canSplit ? 'pointer' : 'not-allowed',
								opacity: canSplit ? 1 : 0.55,
								borderWidth: migrationType === 'split' ? 2 : 1,
								borderColor: migrationType === 'split' ? 'primary.main' : 'divider',
								bgcolor: migrationType === 'split' ? 'rgba(37, 99, 235, 0.06)' : 'background.paper'
							}}
						>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								sx={{ mb: 0.5 }}
							>
								<Typography
									variant="subtitle2"
									sx={{ fontWeight: 700, fontSize: 13 }}
								>
									1. Migrate Half / Partial Qty
								</Typography>
								{migrationType === 'split' && (
									<Chip
										label="Selected"
										size="small"
										color="primary"
										sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
									/>
								)}
							</Stack>
							<Typography
								variant="caption"
								color="text.secondary"
								sx={{ display: 'block', lineHeight: 1.35 }}
							>
								Keep part of the work in {currentLabel} and split the rest into a linked {targetLabel}{' '}
								order.
							</Typography>
						</Paper>

						<Paper
							variant="outlined"
							onClick={() => setMigrationType('switch')}
							sx={{
								p: 1.5,
								borderRadius: 2.5,
								cursor: 'pointer',
								borderWidth: migrationType === 'switch' ? 2 : 1,
								borderColor: migrationType === 'switch' ? 'primary.main' : 'divider',
								bgcolor: migrationType === 'switch' ? 'rgba(37, 99, 235, 0.06)' : 'background.paper'
							}}
						>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								sx={{ mb: 0.5 }}
							>
								<Typography
									variant="subtitle2"
									sx={{ fontWeight: 700, fontSize: 13 }}
								>
									2. Switch Entire Remaining Order
								</Typography>
								{migrationType === 'switch' && (
									<Chip
										label="Selected"
										size="small"
										color="primary"
										sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
									/>
								)}
							</Stack>
							<Typography
								variant="caption"
								color="text.secondary"
								sx={{ display: 'block', lineHeight: 1.35 }}
							>
								Convert this order ({order.order_number}) directly from {currentLabel} to {targetLabel}.
							</Typography>
						</Paper>
					</div>
				</Stack>

				{migrationType === 'split' && (
					<Paper
						variant="outlined"
						sx={{ p: 1.75, borderRadius: 2.5, bgcolor: 'background.default' }}
					>
						<Stack spacing={1.5}>
							<Stack
								direction="row"
								alignItems="center"
								justifyContent="space-between"
								flexWrap="wrap"
								gap={1}
							>
								<Typography
									variant="caption"
									sx={{ fontWeight: 700 }}
								>
									Quantity to migrate to {targetLabel} ({order.uom_code})
								</Typography>
								<Stack
									direction="row"
									spacing={0.5}
								>
									{[25, 50, 75].map((pct) => (
										<Button
											key={pct}
											size="small"
											variant="outlined"
											onClick={() => setPreset(pct)}
											sx={{
												minWidth: 0,
												px: 1,
												py: 0.25,
												fontSize: 11,
												textTransform: 'none',
												fontWeight: 700
											}}
										>
											{pct === 50 ? '50% (Half)' : `${pct}%`}
										</Button>
									))}
								</Stack>
							</Stack>
							<TextField
								size="small"
								fullWidth
								type="number"
								label={`Migrate Qty (${order.uom_code})`}
								value={migrateQty}
								onChange={(e) => setMigrateQty(e.target.value)}
								inputProps={{ min: 0.0001, max: totalQty, step: 'any' }}
								helperText={`Current order qty: ${fmtQty(totalQty)} ${order.uom_code}`}
							/>
							{numericMove > 0 && numericMove < totalQty && (
								<Box
									sx={{
										display: 'grid',
										gridTemplateColumns: '1fr 1fr',
										gap: 1,
										p: 1,
										borderRadius: 1.5,
										bgcolor: 'action.hover'
									}}
								>
									<Box>
										<Typography
											variant="caption"
											color="text.secondary"
										>
											Stays in {currentLabel}
										</Typography>
										<Typography
											variant="body2"
											sx={{ fontWeight: 700 }}
										>
											{fmtQty(remainingQty)} {order.uom_code}
										</Typography>
									</Box>
									<Box>
										<Typography
											variant="caption"
											color="text.secondary"
										>
											New {targetLabel} Order
										</Typography>
										<Typography
											variant="body2"
											color="primary.main"
											sx={{ fontWeight: 700 }}
										>
											{fmtQty(numericMove)} {order.uom_code}
										</Typography>
									</Box>
								</Box>
							)}
						</Stack>
					</Paper>
				)}

				<Autocomplete
					options={targetWarehouses}
					loading={warehousesLoading}
					value={targetWarehouse}
					onChange={(_, v) => setTargetWarehouse(v)}
					getOptionLabel={(w) =>
						`${w.code} · ${w.name} [${w.warehouse_type === 'internal' ? 'Internal' : w.warehouse_type === 'external' ? 'External' : 'General'}]`
					}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					renderInput={(params) => (
						<TextField
							{...params}
							size="small"
							label={
								targetMode === 'internal'
									? 'Target Internal Warehouse (Auto-switched)'
									: 'Target External Warehouse (Auto-switched)'
							}
							placeholder={`Choose ${targetMode} warehouse...`}
							helperText={
								order.warehouse_code
									? `Switching from ${order.warehouse_code} (${order.warehouse_name}) to a ${targetMode === 'internal' ? 'Internal' : 'External'} warehouse`
									: `Automatically selects the matching ${targetMode === 'internal' ? 'Internal' : 'External'} warehouse`
							}
						/>
					)}
				/>

				{targetMode === 'internal' && (
					<Autocomplete
						options={departments}
						value={department}
						onChange={(_, v) => setDepartment(v)}
						getOptionLabel={(d) => `${d.name}${d.code ? ` (${d.code})` : ''}`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						renderInput={(params) => (
							<TextField
								{...params}
								size="small"
								label="Internal Department / Floor (optional)"
								placeholder="Select factory floor or department"
							/>
						)}
					/>
				)}

				<TextField
					size="small"
					fullWidth
					multiline
					minRows={2}
					label="Migration Reason (optional)"
					placeholder={
						targetMode === 'external'
							? 'e.g., Machine busy / outsourcing remaining 50% to job worker'
							: 'e.g., External vendor delayed / completing balance in-house'
					}
					value={reason}
					onChange={(e) => setReason(e.target.value)}
				/>
			</Stack>
		</FormDialog>
	);
}

export default MigrateOrderModeDialog;
