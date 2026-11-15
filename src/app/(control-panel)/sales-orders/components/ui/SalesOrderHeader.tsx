import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { SalesOrderFormValues } from '../../api/schemas';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { useCreateSalesOrder, useUpdateSalesOrder } from '../../api/hooks/useSalesOrders';
import { SalesOrder } from '../../api/types';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.salesOrders;

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'info' | 'primary' | 'error'> = {
	draft: 'default', pending_approval: 'warning', approved: 'success',
	processing: 'info', dispatched: 'primary', completed: 'success',
	cancelled: 'error', rejected: 'error'
};

function SalesOrderHeader({ order }: { order?: SalesOrder }) {
	const { orderId } = useParams<{ orderId: string }>();
	const isNew = orderId === 'new';

	const { mutate: createOrder, isPending: isCreating } = useCreateSalesOrder();
	const { mutate: saveOrder, isPending: isSaving } = useUpdateSalesOrder();
	const methods = useFormContext<SalesOrderFormValues>();
	const { formState, getValues, setError } = methods;
	const { dirtyFields } = formState;
	const navigate = useNavigate();
	const status = order?.status;

	function handleCreate() {
		const data = getValues();
		const payload = { ...data, tax_ids: data.tax_ids ?? [], charges: (data.charges ?? []).map(({ id: _id, amount: _amt, ...ch }) => ch) };
		createOrder(payload as any, {
			onSuccess: (res) => { enqueueSnackbar(`Sales order ${res.order_number} created`, { variant: 'success' }); navigate(`/apps/sales-orders/${res.id}`); },
			onError: async (error: HTTPError) => {
				const errData = (await error.response.json()) as DRFError;
				setDRFErrors(errData, setError);
				enqueueSnackbar('Failed to create sales order', { variant: 'error' });
			}
		});
	}

	function handleSave() {
		const data = getValues();
		const payload = { ...data, tax_ids: data.tax_ids ?? [], charges: (data.charges ?? []).map(({ id: _id, amount: _amt, ...ch }) => ch) };
		saveOrder({ id: Number(orderId), data: payload as any }, {
			onSuccess: () => enqueueSnackbar('Sales order saved', { variant: 'success' }),
			onError: async (error: HTTPError) => {
				const errData = (await error.response.json()) as DRFError;
				setDRFErrors(errData, setError);
				enqueueSnackbar('Failed to save sales order', { variant: 'error' });
			}
		});
	}

	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:shopping-bag"
			title={isNew ? 'New sales order' : order?.order_number || 'Sales order'}
			subtitle={order?.customer_name || 'Enter customer, items and payment terms'}
			actions={
				<>
					{status && (
						<Chip
							label={order?.status_display || status}
							color={STATUS_COLORS[status] || 'default'}
							size="small"
							sx={{ height: 32, borderRadius: 2, fontWeight: 600 }}
						/>
					)}
					<Button
						variant="outlined" color="inherit"
						onClick={() => navigate('/apps/sales-orders')}
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}
					>
						Back
					</Button>
					{isNew ? (
						<GradientButton
							accent={accent}
							onClick={handleCreate}
							disabled={isCreating}
							startIcon={isCreating ? <CircularProgress size={14} color="inherit" /> : <FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
						>
							{isCreating ? 'Creating…' : 'Create order'}
						</GradientButton>
					) : (
						<GradientButton
							accent={accent}
							onClick={handleSave}
							disabled={_.isEmpty(dirtyFields) || isSaving || status !== 'draft'}
							startIcon={isSaving ? <CircularProgress size={14} color="inherit" /> : <FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
						>
							{isSaving ? 'Saving…' : 'Save changes'}
						</GradientButton>
					)}
				</>
			}
		/>
	);
}

export default SalesOrderHeader;