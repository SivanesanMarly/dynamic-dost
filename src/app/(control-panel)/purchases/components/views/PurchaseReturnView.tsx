'use client';

import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import useParams from '@fuse/hooks/useParams';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseLoading from '@fuse/core/FuseLoading';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import {
	Alert,
	Button,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogContentText,
	DialogTitle,
	Divider,
	Typography
} from '@mui/material';
import { motion } from 'motion/react';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import PurchaseReturnForm from '../forms/PurchaseReturnForm';
import { setDRFErrors, parseApiError } from '@/utils/drfErrors';
import {
	usePurchaseReturn,
	useCreatePurchaseReturn,
	useUpdatePurchaseReturn,
	useConfirmPurchaseReturn,
	useCancelPurchaseReturn
} from '../../api/hooks/usePurchaseReturns';

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	draft: 'default',
	confirmed: 'success',
	cancelled: 'error'
};

const defaultValues = {
	supplier: null,
	grn: null,
	invoice: null,
	warehouse: null,
	return_date: format(new Date(), 'yyyy-MM-dd'),
	reason: '',
	remarks: '',
	items: []
};

export default function PurchaseReturnView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();
	const { returnId } = useParams() as { returnId: string };
	const isNew = returnId === 'new';

	const [confirmDialog, setConfirmDialog] = useState(false);
	const [cancelDialog, setCancelDialog] = useState(false);

	const { data: purchaseReturn, isLoading } = usePurchaseReturn(isNew ? 0 : Number(returnId));

	const createReturn = useCreatePurchaseReturn();
	const updateReturn = useUpdatePurchaseReturn();
	const confirmReturn = useConfirmPurchaseReturn();
	const cancelReturn = useCancelPurchaseReturn();

	const methods = useForm({ defaultValues, mode: 'onChange' });
	const { reset, handleSubmit, setError, formState: { isDirty, isSubmitting } } = methods;

	useEffect(() => {
		if (isNew) {
			reset(defaultValues);
		} else if (purchaseReturn) {
			reset({
				...purchaseReturn,
				items: purchaseReturn.items.map((item) => ({
					...item,
					_product_name: item.product_name ?? '',
					_uom_name: item.uom_name ?? '',
					_max_qty: null
				}))
			});
		}
	}, [purchaseReturn, isNew]);

	const onSave = handleSubmit(async (data) => {
		try {
			const payload = {
				...data,
				items: data.items.map((item: any) => ({
					product: item.product,
					grn_item: item.grn_item ?? null,
					quantity: Number(item.quantity),
					uom: item.uom,
					rate: Number(item.rate)
				}))
			};

			if (isNew) {
				const created = await createReturn.mutateAsync(payload as any);
				enqueueSnackbar('Purchase return saved.', { variant: 'success' });
				navigate(`/apps/purchases/purchase-returns/${created.id}`);
			} else {
				await updateReturn.mutateAsync({ id: Number(returnId), ...payload } as any);
				enqueueSnackbar('Purchase return updated.', { variant: 'success' });
			}
		} catch (err) {
			const { data, messages } = await parseApiError(err, 'Failed to save.');
			if (data) setDRFErrors(data, setError);
			messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
		}
	});

	const onConfirm = async () => {
		try {
			await confirmReturn.mutateAsync(Number(returnId));
			enqueueSnackbar('Return confirmed. Stock has been deducted.', { variant: 'success' });
			navigate('/apps/purchases/purchase-returns');
		} catch (err) {
			const { messages } = await parseApiError(err, 'Failed to confirm.');
			messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
		}
		setConfirmDialog(false);
	};

	const onCancel = async () => {
		try {
			await cancelReturn.mutateAsync(Number(returnId));
			enqueueSnackbar('Return cancelled.', { variant: 'success' });
			navigate('/apps/purchases/purchase-returns');
		} catch (err) {
			const { messages } = await parseApiError(err, 'Failed to cancel.');
			messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
		}
		setCancelDialog(false);
	};

	if (!isNew && isLoading) return <FuseLoading />;

	const status = purchaseReturn?.status ?? 'draft';
	const isDraft = status === 'draft';
	const isConfirmed = status === 'confirmed';

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={
					<div className="flex flex-auto flex-col py-4">
						<PageBreadcrumb className="mb-2" />
						<div className="flex min-w-0 flex-auto items-center gap-3">
							<motion.div initial={{ x: -20 }} animate={{ x: 0, transition: { delay: 0.2 } }} className="flex flex-auto items-center gap-2">
								<Typography className="text-3xl leading-none font-extrabold tracking-tight">
									{isNew ? 'New Purchase Return' : purchaseReturn?.return_number ?? 'Purchase Return'}
								</Typography>
								{!isNew && (
									<Chip
										label={status}
										size="small"
										color={STATUS_COLOR[status]}
										className="capitalize"
									/>
								)}
							</motion.div>

							<motion.div
								initial={{ opacity: 0, x: 20 }}
								animate={{ opacity: 1, x: 0, transition: { delay: 0.3 } }}
								className="flex items-center gap-2"
							>
								<Button
									variant="outlined"
									color="inherit"
									onClick={() => navigate('/apps/purchases/purchase-returns')}
									startIcon={<FuseSvgIcon size={18}>lucide:arrow-left</FuseSvgIcon>}
								>
									Back
								</Button>

								{isDraft && (
									<Button
										variant="contained"
										color="secondary"
										onClick={onSave}
										disabled={isSubmitting || (!isDirty && !isNew)}
										startIcon={isSubmitting ? <CircularProgress size={16} /> : <FuseSvgIcon size={18}>lucide:save</FuseSvgIcon>}
									>
										Save
									</Button>
								)}

								{isDraft && !isNew && (
									<Button
										variant="contained"
										color="success"
										onClick={() => setConfirmDialog(true)}
										startIcon={<FuseSvgIcon size={18}>lucide:circle-check</FuseSvgIcon>}
									>
										Confirm Return
									</Button>
								)}

								{(isDraft || isConfirmed) && !isNew && (
									<Button
										variant="outlined"
										color="error"
										onClick={() => setCancelDialog(true)}
										startIcon={<FuseSvgIcon size={18}>lucide:circle-x</FuseSvgIcon>}
									>
										Cancel
									</Button>
								)}
							</motion.div>
						</div>

						{isConfirmed && (
							<Alert severity="success" className="mt-2">
								Return confirmed on {purchaseReturn?.confirmed_at ? format(new Date(purchaseReturn.confirmed_at), 'dd MMM yyyy HH:mm') : '—'}.
								Stock has been deducted and supplier ledger updated.
							</Alert>
						)}
					</div>
				}
				content={<PurchaseReturnForm />}
				scroll={isMobile ? 'page' : 'content'}
			/>

			{/* Confirm dialog */}
			<Dialog open={confirmDialog} onClose={() => setConfirmDialog(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Confirm Purchase Return</DialogTitle>
				<DialogContent>
					<DialogContentText>
						This will deduct stock from the warehouse and create a credit entry in the supplier ledger.
						This action cannot be undone without a cancellation.
					</DialogContentText>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setConfirmDialog(false)}>Cancel</Button>
					<Button variant="contained" color="success" onClick={onConfirm} disabled={confirmReturn.isPending}>
						{confirmReturn.isPending ? <CircularProgress size={20} /> : 'Confirm'}
					</Button>
				</DialogActions>
			</Dialog>

			{/* Cancel dialog */}
			<Dialog open={cancelDialog} onClose={() => setCancelDialog(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Cancel Purchase Return</DialogTitle>
				<DialogContent>
					<DialogContentText>
						{isConfirmed
							? 'This will reverse the stock deduction and remove the supplier ledger entry.'
							: 'Are you sure you want to cancel this return?'}
					</DialogContentText>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setCancelDialog(false)}>Back</Button>
					<Button variant="contained" color="error" onClick={onCancel} disabled={cancelReturn.isPending}>
						{cancelReturn.isPending ? <CircularProgress size={20} /> : 'Cancel Return'}
					</Button>
				</DialogActions>
			</Dialog>
		</FormProvider>
	);
}
