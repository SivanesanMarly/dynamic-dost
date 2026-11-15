'use client';

import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';

import { PurchaseOrder } from '../../api/types';
import { setDRFErrors, parseApiError } from '@/utils/drfErrors';
import { useCreatePurchaseOrder } from '../../api/hooks/useCreatePurchaseOrder';
import { useUpdatePurchaseOrder } from '../../api/hooks/useUpdatePurchaseOrder';
import { useDeletePurchaseOrder } from '../../api/hooks/useDeletePurchaseOrder';
// import POApprovalButtons from './POApprovalButtons';

/**
 * Purchase Order Header
 */
function PurchaseOrderHeader() {
	const routeParams = useParams<{ purchaseOrderId: string }>();
	const { purchaseOrderId } = routeParams;
	const { mutate: createPO, isPending: isCreating } = useCreatePurchaseOrder();
	const { mutate: savePO, isPending: isSaving } = useUpdatePurchaseOrder();
	const { mutate: removePO } = useDeletePurchaseOrder();

	const methods = useFormContext<PurchaseOrder>();
	const { formState, watch, getValues, setError, reset } = methods;
	const { isValid, dirtyFields } = formState;

	const navigate = useNavigate();

	const { order_number, status, attachments } = watch();

	// -------------------------
	// Handlers
	// -------------------------
	function handleSavePO() {
		const data: PurchaseOrder = getValues();
		savePO(data, {
			onSuccess: () => {
				enqueueSnackbar('Purchase Order Saved', { variant: 'success' });
			},
			onError: async (error: HTTPError) => {
				const { data, messages } = await parseApiError(error, 'Failed to save purchase order.');
				if (data) setDRFErrors(data, setError);
				messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
			}
		});
	}

	function handleCreatePO() {
		const data: PurchaseOrder = getValues();

		createPO(data, {
			onSuccess: (response) => {
				enqueueSnackbar('Purchase Order Created', { variant: 'success' });
				navigate(`/apps/purchases/orders/${response.id}`);
			},
			onError: async (error: HTTPError) => {
				const { data, messages } = await parseApiError(error, 'Failed to create purchase order.');
				if (data) setDRFErrors(data, setError);
				messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
			}
		});
	}

	function handleRemovePO() {
		removePO(Number(purchaseOrderId));
		navigate('/apps/purchases/purchase-orders');
	}

	// -------------------------
	// Render
	// -------------------------
	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />

			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<div className="flex flex-auto items-center gap-2">
					<motion.div
						className="flex min-w-0 flex-col"
						initial={{ x: -20 }}
						animate={{ x: 0, transition: { delay: 0.3 } }}
					>
						<div className="flex items-center gap-2">
							<Typography className="truncate text-lg font-semibold sm:text-2xl">
								{order_number || 'New Purchase Order'}
							</Typography>
							{!order_number && (
								<Chip label="Auto-numbered" size="small" color="info" variant="outlined" />
							)}
						</div>

						<Typography
							variant="caption"
							className="font-medium capitalize"
						>
							{order_number
								? `Status: ${status || 'draft'}`
								: 'PO number will be assigned automatically on create'}
						</Typography>
						{/* <POApprovalButtons
							poId={Number(purchaseOrderId)}
							status={status || 'draft'}
						/> */}
					</motion.div>
				</div>

				<motion.div
					className="flex w-full flex-1 justify-end"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.3 } }}
				>
					{purchaseOrderId !== 'new' ? (
						<Button
							className="mx-1 whitespace-nowrap"
							variant="contained"
							color="secondary"
							disabled={_.isEmpty(dirtyFields) || isSaving}
							onClick={handleSavePO}
							startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : undefined}
						>
							{isSaving ? 'Saving...' : 'Save'}
						</Button>
					) : (
						<Button
							className="mx-1 whitespace-nowrap"
							variant="contained"
							color="secondary"
							disabled={isCreating}
							onClick={handleCreatePO}
							startIcon={isCreating ? <CircularProgress size={16} color="inherit" /> : undefined}
						>
							{isCreating ? 'Creating...' : 'Create Purchase Order'}
						</Button>
					)}
				</motion.div>
			</div>
		</div>
	);
}

export default PurchaseOrderHeader;
