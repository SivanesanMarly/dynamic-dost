'use client';

import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import { motion } from 'motion/react';
import { useUpdatePurchaseInvoice } from '../../api/hooks/useUpdatePurchaseInvoice';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { setDRFErrors, parseApiError } from '@/utils/drfErrors';
import { PurchaseInvoice } from '../../api/types';
import { useCreatePurchaseInvoice } from '../../api/hooks/useCreatePurchaseInvoice';
import { useNavigate } from 'react-router';

function PurchaseInvoiceHeader() {
	const navigate = useNavigate();
	const { purchaseInvoiceId } = useParams<{ purchaseInvoiceId: string }>();
	const methods = useFormContext<PurchaseInvoice>();
	const { getValues, setError } = methods;
	const { mutate: updateInvoice, isPending: isUpdating } = useUpdatePurchaseInvoice();
	const { mutate: createInvoice, isPending: isCreating } = useCreatePurchaseInvoice();

	const isNew = purchaseInvoiceId === 'new';
	const isSaving = isNew ? isCreating : isUpdating;

	function handleSaveInvoice() {
		const invoiceData = getValues();

		if (isNew) {
			createInvoice(invoiceData, {
				onSuccess: (data) => {
					enqueueSnackbar('Invoice created successfully', { variant: 'success' });
					navigate(`/apps/purchases/invoices/${data.id}`);
				},
				onError: async (error: HTTPError) => {
					const { data, messages } = await parseApiError(error, 'Failed to create invoice.');
					if (data) setDRFErrors(data, setError);
					messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
				}
			});
		} else {
			updateInvoice(invoiceData, {
				onSuccess: () => {
					enqueueSnackbar('Invoice saved successfully', { variant: 'success' });
				},
				onError: async (error: HTTPError) => {
					const { data, messages } = await parseApiError(error, 'Failed to save invoice.');
					if (data) setDRFErrors(data, setError);
					messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
				}
			});
		}
	}

	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb />
			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<div className="flex flex-auto items-center gap-2">
					<Typography className="text-2xl font-bold">
						{isNew ? 'New Purchase Invoice' : 'Edit Purchase Invoice'}
					</Typography>
				</div>

				<motion.div
					className="flex w-full flex-1 justify-end"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.3 } }}
				>
					<Button
						variant="contained"
						color="secondary"
						startIcon={
							isSaving ? (
								<CircularProgress size={16} color="inherit" />
							) : (
								<FuseSvgIcon>lucide:save</FuseSvgIcon>
							)
						}
						onClick={handleSaveInvoice}
						disabled={isSaving}
					>
						{isSaving ? 'Saving...' : 'Save'}
					</Button>
				</motion.div>
			</div>
		</div>
	);
}

export default PurchaseInvoiceHeader;
