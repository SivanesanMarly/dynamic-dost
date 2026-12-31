'use client';

import { useState } from 'react';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import { Box, Chip, Tab, Tabs, Typography } from '@mui/material';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { enqueueSnackbar } from 'notistack';
import { AdminPageHeader } from '@/components/admin/AdminUI';
import { useJobWorkPerms } from '../ui/usePerms';
import SetupBanner from '../ui/SetupBanner';
import { useErrorMessage } from '../../api/hooks/useJobWorkSetup';
import MasterTable, { MasterColumn } from '../ui/MasterTable';
import { jobworkAccent } from '../ui/accent';
import CategoryForm from '../forms/CategoryForm';
import TypeForm from '../forms/TypeForm';
import WorkerForm from '../forms/WorkerForm';
import RateForm from '../forms/RateForm';
import RollSpecForm from '../forms/RollSpecForm';
import {
	useItemRollSpecs,
	useJobWorkCategories,
	useJobWorkerRates,
	useJobWorkers,
	useJobWorkTypes,
	useRemoveItemRollSpec,
	useRemoveJobWorkCategory,
	useRemoveJobWorker,
	useRemoveJobWorkerRate,
	useRemoveJobWorkType
} from '../../api/hooks/useJobWork';
import { DateRangeFilterBar, DateRangeValue } from '../ui/DateRangeFilterBar';
import { fmtDate } from '../ui/format';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { ItemRollSpec, JobWorkCategory, JobWorker, JobWorkerRate, JobWorkType } from '../../api/types';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'auto' }
}));

const StatusChip = ({ active }: { active: boolean }) => (
	<Chip
		size="small"
		label={active ? 'Active' : 'Inactive'}
		color={active ? 'success' : 'default'}
		variant={active ? 'filled' : 'outlined'}
	/>
);

const Two = ({ main, sub }: { main?: string; sub?: string }) => (
	<Box sx={{ minWidth: 0 }}>
		<Typography
			noWrap
			sx={{ fontSize: 13.5, fontWeight: 600 }}
		>
			{main || '—'}
		</Typography>
		{sub && (
			<Typography
				variant="caption"
				color="text.secondary"
				noWrap
				sx={{ display: 'block' }}
			>
				{sub}
			</Typography>
		)}
	</Box>
);

const fmt = (v: string | number | null | undefined, digits = 2) =>
	v === null || v === undefined || v === ''
		? '—'
		: Number(v).toLocaleString('en-IN', { maximumFractionDigits: digits });

/* ───────────────────────── Tab: Workers ───────────────────────── */
function WorkersTab({ can, dateRange }: { can: Perm; dateRange: DateRangeValue }) {
	const { data = [], isLoading, error } = useJobWorkers(dateRange);
	const errorMessage = useErrorMessage(error);
	const remove = useRemoveJobWorker();
	const [edit, setEdit] = useState<JobWorker | null>(null);
	const [open, setOpen] = useState(false);

	const columns: MasterColumn<JobWorker>[] = [
		{ header: 'Code', render: (r) => r.worker_code, width: 110 },
		{
			header: 'External Warehouse (Job Worker)',
			render: (r) => (
				<Two
					main={r.name}
					sub={r.contact_person}
				/>
			)
		},
		{ header: 'Contact Number', render: (r) => r.phone },
		{
			header: 'Location / Address',
			render: (r) => (
				<Two
					main={r.city || '—'}
					sub={r.address}
				/>
			)
		},
		{ header: 'GST', render: (r) => r.gst_number || '—' },
		{
			header: 'Stages',
			render: (r) => (
				<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
					{(r.category_names ?? []).length
						? r.category_names!.map((n) => (
								<Chip
									key={n}
									size="small"
									label={n}
									variant="outlined"
								/>
							))
						: 'All stages'}
				</Box>
			)
		},
		{ header: 'Status', render: (r) => <StatusChip active={r.is_active} /> }
	];

	return (
		<>
			<MasterTable
				rows={data}
				columns={columns}
				isLoading={isLoading}
				errorMessage={errorMessage}
				searchPlaceholder="Search external warehouse, contact number, city, GST…"
				searchText={(r) =>
					`${r.worker_code} ${r.name} ${r.contact_person} ${r.phone} ${r.city} ${r.gst_number}`
				}
				addLabel="Add External Warehouse (Job Worker)"
				canCreate={can.create}
				canEdit={can.edit}
				canDelete={can.delete}
				onAdd={() => {
					setEdit(null);
					setOpen(true);
				}}
				onEdit={(r) => {
					setEdit(r);
					setOpen(true);
				}}
				onDelete={(r) => confirmDelete(`worker ${r.name}`, () => remove.mutateAsync(r.id!))}
			/>
			<WorkerForm
				open={open}
				initial={edit}
				onClose={() => setOpen(false)}
			/>
		</>
	);
}

/* ───────────────────────── Tab: Categories ───────────────────────── */
function CategoriesTab({ can, dateRange }: { can: Perm; dateRange: DateRangeValue }) {
	const { data = [], isLoading, error } = useJobWorkCategories(dateRange);
	const errorMessage = useErrorMessage(error);
	const remove = useRemoveJobWorkCategory();
	const [edit, setEdit] = useState<JobWorkCategory | null>(null);
	const [open, setOpen] = useState(false);

	const columns: MasterColumn<JobWorkCategory>[] = [
		{
			header: 'Order',
			render: (r) => (
				<Chip
					size="small"
					label={r.sequence}
				/>
			),
			width: 90
		},
		{
			header: 'Category',
			render: (r) => (
				<Two
					main={r.name}
					sub={r.description}
				/>
			)
		},
		{ header: 'Code', render: (r) => r.code },
		{ header: 'Types', render: (r) => r.type_count ?? 0, align: 'right' },
		{ header: 'Added On', render: (r) => fmtDate(r.created_at) },
		{ header: 'Status', render: (r) => <StatusChip active={r.is_active} /> }
	];

	return (
		<>
			<MasterTable
				rows={data}
				columns={columns}
				isLoading={isLoading}
				errorMessage={errorMessage}
				searchText={(r) => `${r.name} ${r.code}`}
				addLabel="Add category"
				canCreate={can.create}
				canEdit={can.edit}
				canDelete={can.delete}
				onAdd={() => {
					setEdit(null);
					setOpen(true);
				}}
				onEdit={(r) => {
					setEdit(r);
					setOpen(true);
				}}
				onDelete={(r) => confirmDelete(`category ${r.name}`, () => remove.mutateAsync(r.id!))}
			/>
			<CategoryForm
				open={open}
				initial={edit}
				onClose={() => setOpen(false)}
			/>
		</>
	);
}

/* ───────────────────────── Tab: Types ───────────────────────── */
function TypesTab({ can, dateRange }: { can: Perm; dateRange: DateRangeValue }) {
	const { data = [], isLoading, error } = useJobWorkTypes(dateRange);
	const errorMessage = useErrorMessage(error);
	const remove = useRemoveJobWorkType();
	const [edit, setEdit] = useState<JobWorkType | null>(null);
	const [open, setOpen] = useState(false);

	const columns: MasterColumn<JobWorkType>[] = [
		{ header: 'Category', render: (r) => r.category_name },
		{
			header: 'Type',
			render: (r) => (
				<Two
					main={r.name}
					sub={r.description}
				/>
			)
		},
		{ header: 'Code', render: (r) => r.code },
		{ header: 'Unit', render: (r) => r.uom_code },
		{ header: 'Default rate', render: (r) => fmt(r.default_rate, 4), align: 'right' },
		{ header: 'Added On', render: (r) => fmtDate(r.created_at) },
		{ header: 'Status', render: (r) => <StatusChip active={r.is_active} /> }
	];

	return (
		<>
			<MasterTable
				rows={data}
				columns={columns}
				isLoading={isLoading}
				errorMessage={errorMessage}
				searchPlaceholder="Search type, code, category…"
				searchText={(r) => `${r.name} ${r.code} ${r.category_name}`}
				addLabel="Add job work type"
				canCreate={can.create}
				canEdit={can.edit}
				canDelete={can.delete}
				onAdd={() => {
					setEdit(null);
					setOpen(true);
				}}
				onEdit={(r) => {
					setEdit(r);
					setOpen(true);
				}}
				onDelete={(r) => confirmDelete(`type ${r.name}`, () => remove.mutateAsync(r.id!))}
			/>
			<TypeForm
				open={open}
				initial={edit}
				onClose={() => setOpen(false)}
			/>
		</>
	);
}

/* ───────────────────────── Tab: Worker rates ───────────────────────── */
function RatesTab({ can, dateRange }: { can: Perm; dateRange: DateRangeValue }) {
	const { data = [], isLoading, error } = useJobWorkerRates(dateRange);
	const errorMessage = useErrorMessage(error);
	const remove = useRemoveJobWorkerRate();
	const [edit, setEdit] = useState<JobWorkerRate | null>(null);
	const [open, setOpen] = useState(false);

	const columns: MasterColumn<JobWorkerRate>[] = [
		{
			header: 'Worker',
			render: (r) => (
				<Two
					main={r.worker_name}
					sub={r.worker_code}
				/>
			)
		},
		{
			header: 'Job work type',
			render: (r) => (
				<Two
					main={r.job_type_name}
					sub={r.category_name}
				/>
			)
		},
		{
			header: 'Rate',
			render: (r) => (
				<Typography
					variant="body2"
					sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}
				>
					₹ {fmt(r.rate, 4)}
					{r.uom_code ? ` / ${r.uom_code}` : ''}
				</Typography>
			),
			align: 'right'
		},
		{ header: 'From', render: (r) => fmtDate(r.effective_date) },
		{ header: 'Till', render: (r) => (r.expiry_date ? fmtDate(r.expiry_date) : 'Open') },
		{ header: 'Status', render: (r) => <StatusChip active={!!r.is_currently_active} /> }
	];

	return (
		<>
			<MasterTable
				rows={data}
				columns={columns}
				isLoading={isLoading}
				errorMessage={errorMessage}
				searchPlaceholder="Search worker or job type…"
				searchText={(r) => `${r.worker_name} ${r.worker_code} ${r.job_type_name} ${r.category_name}`}
				addLabel="Add worker rate"
				canCreate={can.create}
				canEdit={can.edit}
				canDelete={can.delete}
				onAdd={() => {
					setEdit(null);
					setOpen(true);
				}}
				onEdit={(r) => {
					setEdit(r);
					setOpen(true);
				}}
				onDelete={(r) => confirmDelete(`rate of ${r.worker_name}`, () => remove.mutateAsync(r.id!))}
			/>
			<RateForm
				open={open}
				initial={edit}
				onClose={() => setOpen(false)}
			/>
		</>
	);
}

/* ───────────────────────── Tab: Item roll specs ───────────────────────── */
function RollSpecsTab({ can, dateRange }: { can: Perm; dateRange: DateRangeValue }) {
	const { data = [], isLoading, error } = useItemRollSpecs(dateRange);
	const errorMessage = useErrorMessage(error);
	const remove = useRemoveItemRollSpec();
	const [edit, setEdit] = useState<ItemRollSpec | null>(null);
	const [open, setOpen] = useState(false);

	const columns: MasterColumn<ItemRollSpec>[] = [
		{
			header: 'Item',
			render: (r) => (
				<Two
					main={r.product_name}
					sub={r.product_code}
				/>
			)
		},
		{ header: 'Inches / roll', render: (r) => fmt(r.inches_per_roll), align: 'right' },
		{ header: 'Open-end margin', render: (r) => `${fmt(r.open_end_margin_inches)} in`, align: 'right' },
		{ header: 'Close-end margin', render: (r) => `${fmt(r.close_end_margin_inches)} in`, align: 'right' },
		{ header: 'Extra rolls', render: (r) => `${fmt(r.extra_percent)} %`, align: 'right' },
		{ header: 'Added On', render: (r) => fmtDate(r.created_at) },
		{ header: 'Status', render: (r) => <StatusChip active={r.is_active} /> }
	];

	return (
		<>
			<MasterTable
				rows={data}
				columns={columns}
				isLoading={isLoading}
				errorMessage={errorMessage}
				searchPlaceholder="Search item…"
				searchText={(r) => `${r.product_name} ${r.product_code}`}
				addLabel="Add roll spec"
				canCreate={can.create}
				canEdit={can.edit}
				canDelete={can.delete}
				onAdd={() => {
					setEdit(null);
					setOpen(true);
				}}
				onEdit={(r) => {
					setEdit(r);
					setOpen(true);
				}}
				onDelete={(r) => confirmDelete(`roll spec of ${r.product_name}`, () => remove.mutateAsync(r.id!))}
			/>
			<RollSpecForm
				open={open}
				initial={edit}
				onClose={() => setOpen(false)}
			/>
		</>
	);
}

/* ───────────────────────── helpers ───────────────────────── */
type Perm = { create: boolean; edit: boolean; delete: boolean };

async function confirmDelete(label: string, action: () => Promise<unknown>) {
	if (!window.confirm(`Delete ${label}?`)) return;

	try {
		await action();
		enqueueSnackbar('Deleted', { variant: 'success' });
	} catch (e) {
		enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
	}
}

/* ───────────────────────── Page ───────────────────────── */
const TABS = ['Job workers', 'Categories', 'Job work types', 'Worker rates', 'Item roll specs'] as const;

function JobWorkMastersView() {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const perms = useJobWorkPerms();
	const [tab, setTab] = useState(0);
	const [dateRange, setDateRange] = useState<DateRangeValue>({ date_from: '', date_to: '' });

	const can: Perm = { create: perms.masterCreate, edit: perms.masterEdit, delete: perms.masterDelete };

	return (
		<Root
			header={
				<AdminPageHeader
					dense
					accent={jobworkAccent}
					icon="lucide:hammer"
					title="Job Work Masters"
					subtitle="Job workers, process categories, work types, rates and roll specifications"
				/>
			}
			content={
				<Box sx={{ p: { xs: 1.5, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
					<SetupBanner />
					<Tabs
						value={tab}
						onChange={(_, v) => setTab(v)}
						variant="scrollable"
						scrollButtons="auto"
						sx={{ borderBottom: 1, borderColor: 'divider' }}
					>
						{TABS.map((t) => (
							<Tab
								key={t}
								label={t}
								sx={{ textTransform: 'none', fontWeight: 600 }}
							/>
						))}
					</Tabs>

					<DateRangeFilterBar
						compact
						label={tab === 3 ? 'Effective Date Filter' : 'Created Date Filter'}
						value={dateRange}
						onChange={setDateRange}
					/>

					{tab === 0 && <WorkersTab can={can} dateRange={dateRange} />}
					{tab === 1 && <CategoriesTab can={can} dateRange={dateRange} />}
					{tab === 2 && <TypesTab can={can} dateRange={dateRange} />}
					{tab === 3 && <RatesTab can={can} dateRange={dateRange} />}
					{tab === 4 && <RollSpecsTab can={can} dateRange={dateRange} />}
				</Box>
			}
			scroll={isPhone ? 'page' : 'content'}
		/>
	);
}

export default JobWorkMastersView;
