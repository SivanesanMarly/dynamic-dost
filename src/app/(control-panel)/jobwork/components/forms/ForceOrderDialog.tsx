import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Checkbox,
	Chip,
	MenuItem,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { enqueueSnackbar } from 'notistack';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useDepartmentsMinimal, useWarehousesMinimal } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import type { Product, UnitOfMeasure } from '@/app/(control-panel)/products/api/types';
import FormDialog from '../ui/FormDialog';
import { getTodayIso } from '../ui/DateRangeFilterBar';
import { JobWorkModeSelector } from '../ui/JobWorkModeSelector';
import { useJobWorkCategories } from '../../api/hooks/useJobWork';
import { useCreateJobWorkOrder, useJobWorkCompanyMembers } from '../../api/hooks/useJobWorkOrders';
import { getErrorMessage } from '../../api/services/jobworkApi';
import type { JobWorkCompanyMember, JobWorkMode, JobWorkOrder, SkipReasonType } from '../../api/types';

type DeptOption = { id: number; name: string; code?: string };
type WhOption = {
	id: number;
	name: string;
	code: string;
	warehouse_type?: 'internal' | 'external' | 'both';
};

type StageRow = {
	category: number;
	name: string;
	skip: boolean;
	skipType: SkipReasonType;
	skipReason: string;
	qty: string;
	uom: number | null;
	startDate: string;
	dueDate: string;
};

export function ForceOrderDialog({
	open,
	defaultMode = 'external',
	onClose,
	onCreated
}: {
	open: boolean;
	defaultMode?: JobWorkMode;
	onClose: () => void;
	onCreated: (order: JobWorkOrder) => void;
}) {
	const [jobWorkMode, setJobWorkMode] = useState<JobWorkMode>(defaultMode);
	const [warehouseId, setWarehouseId] = useState<number | null>(null);
	const [departmentId, setDepartmentId] = useState<number | null>(null);

	const { data: rawProducts = [], isLoading: productsLoading } = useProducts();
	const { data: rawUoms = [], isLoading: uomsLoading } = useUoms();
	const { data: rawWarehouses = [], isLoading: warehousesLoading } = useWarehousesMinimal(jobWorkMode);
	const { data: rawDepartments = [], isLoading: departmentsLoading } = useDepartmentsMinimal();
	const { data: categories = [] } = useJobWorkCategories();
	const { data: members = [], isLoading: membersLoading } = useJobWorkCompanyMembers(open);
	const create = useCreateJobWorkOrder();

	const products = useMemo(() => (Array.isArray(rawProducts) ? (rawProducts as Product[]) : []), [rawProducts]);
	const uoms = useMemo(() => (Array.isArray(rawUoms) ? (rawUoms as UnitOfMeasure[]) : []), [rawUoms]);
	const warehouses = useMemo(
		() => (Array.isArray(rawWarehouses) ? (rawWarehouses as WhOption[]) : []),
		[rawWarehouses]
	);
	const departments = useMemo(
		() => (Array.isArray(rawDepartments) ? (rawDepartments as DeptOption[]) : []),
		[rawDepartments]
	);
	const activeCategories = useMemo(
		() => categories.filter((c) => c.is_active).sort((a, b) => a.sequence - b.sequence),
		[categories]
	);

	const [product, setProduct] = useState<Product | null>(null);
	const [uomId, setUomId] = useState<number | null>(null);
	const [qty, setQty] = useState('100');
	const [orderDate, setOrderDate] = useState(getTodayIso());
	const [dueDate, setDueDate] = useState('');
	const [forceReason, setForceReason] = useState('');
	const [remarks, setRemarks] = useState('');
	const [warehouseMembers, setWarehouseMembers] = useState<JobWorkCompanyMember[]>([]);
	const [managerMembers, setManagerMembers] = useState<JobWorkCompanyMember[]>([]);
	const [rows, setRows] = useState<StageRow[]>([]);
	const initRef = useRef(false);

	useEffect(() => {
		if (!open) {
			initRef.current = false;
			return;
		}
		if (!initRef.current) {
			const today = getTodayIso();
			setJobWorkMode(defaultMode);
			setWarehouseId(null);
			setDepartmentId(null);
			setProduct(null);
			setUomId(null);
			setQty('100');
			setOrderDate(today);
			setDueDate('');
			setForceReason('');
			setRemarks('');
			setWarehouseMembers([]);
			setManagerMembers([]);
			setRows(
				activeCategories.map((c) => ({
					category: c.id!,
					name: c.name,
					skip: false,
					skipType: 'not_required',
					skipReason: '',
					qty: '100',
					uom: null,
					startDate: today,
					dueDate: ''
				}))
			);
			initRef.current = true;
		}
	}, [open, activeCategories, defaultMode]);

	// Auto-select matching Internal or External warehouse whenever mode switches
	useEffect(() => {
		if (!open || warehouses.length === 0) return;
		const valid = warehouses.some((w) => w.id === warehouseId);
		if (!valid) {
			const preferred =
				warehouses.find((w) => w.warehouse_type === jobWorkMode) ?? warehouses[0] ?? null;
			setWarehouseId(preferred?.id ?? null);
		}
	}, [open, jobWorkMode, warehouses, warehouseId]);

	useEffect(() => {
		if (open && rows.length === 0 && activeCategories.length > 0) {
			const today = orderDate || getTodayIso();
			setRows(
				activeCategories.map((c) => ({
					category: c.id!,
					name: c.name,
					skip: false,
					skipType: 'not_required',
					skipReason: '',
					qty: qty || '100',
					uom: uomId,
					startDate: today,
					dueDate: dueDate || ''
				}))
			);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, activeCategories.length]);

	const handleProductChange = (p: Product | null) => {
		setProduct(p);
		const baseUomId = p?.base_uom ?? uoms[0]?.id ?? null;
		setUomId(baseUomId);
		setRows((prev) => prev.map((r) => ({ ...r, uom: r.uom ?? baseUomId })));
	};

	const handleQtyChange = (val: string) => {
		setQty(val);
		setRows((prev) => prev.map((r) => ({ ...r, qty: val })));
	};

	const patchRow = (i: number, patch: Partial<StageRow>) =>
		setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

	const canSubmit = Boolean(
		product &&
			uomId &&
			Number(qty) > 0 &&
			forceReason.trim().length > 0 &&
			rows.length > 0 &&
			rows.some((r) => !r.skip)
	);

	const submit = async () => {
		if (!canSubmit || !product || !uomId) return;
		try {
			const order = await create.mutateAsync({
				job_work_mode: jobWorkMode,
				warehouse: warehouseId,
				department: jobWorkMode === 'internal' ? departmentId : null,
				sales_order_item: null,
				product: product.id,
				uom: uomId,
				qty_from_stock: 0,
				qty_for_job_work: qty,
				delivery_mode: 'full',
				order_date: orderDate || getTodayIso(),
				due_date: dueDate || null,
				warehouse_members: warehouseMembers.map((m) => m.id),
				manager_members: managerMembers.map((m) => m.id),
				force_order: true,
				force_reason: forceReason.trim(),
				remarks,
				stages: rows.map((r) => ({
					category: r.category,
					planned_qty: r.skip || r.qty === '' ? null : r.qty,
					uom: r.uom ?? uomId,
					start_date: r.skip ? null : r.startDate || null,
					due_date: r.skip ? null : r.dueDate || null,
					skip: r.skip,
					skip_reason_type: r.skip ? r.skipType : '',
					skip_reason: r.skip ? r.skipReason : ''
				}))
			});
			enqueueSnackbar(`Force Job Work Order ${order.order_number} placed`, { variant: 'success' });
			onCreated(order);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title="Admin Force Place Job Work Order"
			submitLabel="Force Place Order"
			saving={create.isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="lg"
		>
			<Alert
				severity="warning"
				icon={<FuseSvgIcon size={18}>lucide:shield-alert</FuseSvgIcon>}
			>
				<b>Admin Override:</b> Place a Job Work Order immediately even when product stock is 0 or no Sales Order
				exists yet. The order is flagged as <b>Forced Order</b> and routed directly to your selected Warehouse
				and Manager logins.
			</Alert>

			<JobWorkModeSelector
				compact
				value={jobWorkMode}
				onChange={(next) => {
					if (next === 'external' || next === 'internal') {
						setJobWorkMode(next);
						setWarehouseId(null);
						if (next === 'external') setDepartmentId(null);
					}
				}}
			/>

			<div className={jobWorkMode === 'internal' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : ''}>
				<Autocomplete
					options={warehouses}
					loading={warehousesLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					getOptionLabel={(o) =>
						`${o.code} · ${o.name} [${o.warehouse_type === 'internal' ? 'Internal' : o.warehouse_type === 'external' ? 'External' : 'General'}]`
					}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					value={warehouses.find((w) => w.id === warehouseId) ?? null}
					onChange={(_, v) => setWarehouseId(v?.id ?? null)}
					renderInput={(p) => (
						<TextField
							{...p}
							size="small"
							label={
								jobWorkMode === 'internal'
									? 'Internal Warehouse (Auto-matched)'
									: 'External Warehouse (Auto-matched)'
							}
							placeholder={`Choose ${jobWorkMode} warehouse...`}
						/>
					)}
				/>
				{jobWorkMode === 'internal' && (
					<Autocomplete
						options={departments}
						loading={departmentsLoading}
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						getOptionLabel={(o) => (o.code ? `${o.code} · ${o.name}` : o.name)}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={departments.find((d) => d.id === departmentId) ?? null}
						onChange={(_, v) => setDepartmentId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								size="small"
								label="Internal Department / Floor (Optional)"
								placeholder="Choose in-house department..."
							/>
						)}
					/>
				)}
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
				<div className="sm:col-span-5">
					<Autocomplete
						options={products}
						loading={productsLoading}
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						getOptionLabel={(o) => `${o.product_code ?? ''} · ${o.name}`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={product}
						onChange={(_, v) => handleProductChange(v)}
						renderInput={(p) => (
							<TextField
								{...p}
								label="Product (even if out of stock) *"
								placeholder="Search product..."
							/>
						)}
					/>
				</div>
				<div className="sm:col-span-2">
					<TextField
						label="Order Qty *"
						type="number"
						fullWidth
						value={qty}
						onChange={(e) => handleQtyChange(e.target.value)}
						slotProps={{ htmlInput: { min: 0.0001, step: '0.0001' } }}
					/>
				</div>
				<div className="sm:col-span-2">
					<Autocomplete
						options={uoms}
						loading={uomsLoading}
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						getOptionLabel={(o) => o.code}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={uoms.find((u) => u.id === uomId) ?? null}
						onChange={(_, v) => setUomId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								label="UOM *"
							/>
						)}
					/>
				</div>
				<div className="sm:col-span-3">
					<TextField
						label="Due Date"
						type="date"
						fullWidth
						value={dueDate}
						onChange={(e) => setDueDate(e.target.value)}
						slotProps={{ inputLabel: { shrink: true } }}
					/>
				</div>
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
				<div className="sm:col-span-3">
					<TextField
						label="Order Date *"
						type="date"
						fullWidth
						value={orderDate}
						onChange={(e) => setOrderDate(e.target.value)}
						slotProps={{ inputLabel: { shrink: true } }}
					/>
				</div>
				<div className="sm:col-span-9">
					<TextField
						label="Force Order Reason (Required) *"
						fullWidth
						placeholder="e.g. Stock not available — urgent client commitment, procure raw material in parallel"
						value={forceReason}
						onChange={(e) => setForceReason(e.target.value)}
					/>
				</div>
			</div>

			<Typography
				variant="subtitle2"
				sx={{ fontWeight: 700 }}
			>
				Allocate to Individual Logins (Warehouse & Managers)
			</Typography>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<Autocomplete
					multiple
					options={members}
					loading={membersLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					value={warehouseMembers}
					onChange={(_, val) => setWarehouseMembers(val)}
					getOptionLabel={(o) => `${o.name} (@${o.username})`}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					renderTags={(val, getTagProps) =>
						val.map((o, idx) => (
							<Chip
								{...getTagProps({ index: idx })}
								key={o.id}
								size="small"
								color="warning"
								variant="outlined"
								label={`WH · ${o.name}`}
							/>
						))
					}
					renderInput={(p) => (
						<TextField
							{...p}
							label="Warehouse Team (shows on their login)"
							placeholder="Select warehouse staff..."
						/>
					)}
				/>
				<Autocomplete
					multiple
					options={members}
					loading={membersLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					value={managerMembers}
					onChange={(_, val) => setManagerMembers(val)}
					getOptionLabel={(o) => `${o.name} (@${o.username})`}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					renderTags={(val, getTagProps) =>
						val.map((o, idx) => (
							<Chip
								{...getTagProps({ index: idx })}
								key={o.id}
								size="small"
								color="primary"
								variant="outlined"
								label={`Mgr · ${o.name}`}
							/>
						))
					}
					renderInput={(p) => (
						<TextField
							{...p}
							label="Managers (shows on their login)"
							placeholder="Select managers..."
						/>
					)}
				/>
			</div>

			<Typography
				variant="subtitle2"
				sx={{ fontWeight: 700 }}
			>
				Process Stages
			</Typography>
			<Table size="small">
				<TableHead>
					<TableRow>
						<TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
						<TableCell sx={{ fontWeight: 700 }}>Skip</TableCell>
						<TableCell sx={{ fontWeight: 700 }}>Planned Qty</TableCell>
						<TableCell sx={{ fontWeight: 700 }}>Start Date</TableCell>
						<TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					{rows.map((r, idx) => (
						<TableRow key={r.category}>
							<TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
							<TableCell>
								<Checkbox
									size="small"
									checked={r.skip}
									onChange={(e) => patchRow(idx, { skip: e.target.checked })}
								/>
							</TableCell>
							<TableCell>
								{r.skip ? (
									<TextField
										select
										size="small"
										value={r.skipType}
										onChange={(e) => patchRow(idx, { skipType: e.target.value as SkipReasonType })}
										slotProps={{ select: { MenuProps: { sx: { zIndex: 10050 } } } }}
									>
										<MenuItem value="not_required">Not needed</MenuItem>
										<MenuItem value="already_finished">Already finished</MenuItem>
									</TextField>
								) : (
									<TextField
										size="small"
										type="number"
										value={r.qty}
										onChange={(e) => patchRow(idx, { qty: e.target.value })}
										sx={{ width: 110 }}
									/>
								)}
							</TableCell>
							<TableCell>
								<TextField
									size="small"
									type="date"
									disabled={r.skip}
									value={r.startDate}
									onChange={(e) => patchRow(idx, { startDate: e.target.value })}
								/>
							</TableCell>
							<TableCell>
								<TextField
									size="small"
									type="date"
									disabled={r.skip}
									value={r.dueDate}
									onChange={(e) => patchRow(idx, { dueDate: e.target.value })}
								/>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>

			<TextField
				label="Remarks (optional)"
				multiline
				minRows={2}
				fullWidth
				value={remarks}
				onChange={(e) => setRemarks(e.target.value)}
			/>
		</FormDialog>
	);
}
