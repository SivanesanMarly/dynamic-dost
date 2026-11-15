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
	Typography
} from '@mui/material';
import { motion } from 'motion/react';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import DebitNoteForm from '../forms/DebitNoteForm';
import { setDRFErrors, parseApiError } from '@/utils/drfErrors';
import {
	useDebitNote,
	useCreateDebitNote,
	useUpdateDebitNote,
	useApproveDebitNote,
	useCancelDebitNote
} from '../../api/hooks/useDebitNotes';

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	draft: 'default',
	approved: 'success',
	cancelled: 'error'
};

const defaultValues = {
	supplier: null,
	purchase_return: null,
	invoice: null,
	date: format(new Date(), 'yyyy-MM-dd'),
	reason: '',
	remarks: '',
	debit_note_type: 'standard' as 'standard' | 'price_adjustment',
	items: [],
	charges: []
};

export default function DebitNoteView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();
	const { debitNoteId } = useParams() as { debitNoteId: string };
	const isNew = debitNoteId === 'new';

	const [approveDialog, setApproveDialog] = useState(false);
	const [cancelDialog, setCancelDialog] = useState(false);

	const { data: debitNote, isLoading } = useDebitNote(isNew ? 0 : Number(debitNoteId));

	const createNote = useCreateDebitNote();
	const updateNote = useUpdateDebitNote();
	const approveNote = useApproveDebitNote();
	const cancelNote = useCancelDebitNote();

	const methods = useForm({ defaultValues, mode: 'onChange' });
	const { reset, handleSubmit, setError, formState: { isDirty, isSubmitting } } = methods;

	useEffect(() => {
		if (isNew) {
			reset(defaultValues);
		} else if (debitNote) {
			reset({
				...debitNote,
				debit_note_type: debitNote.debit_note_type ?? 'standard',
				items: debitNote.items.map((item) => ({
					...item,
					taxes: item.taxes ?? []
				})),
				charges: (debitNote.charges ?? []).map((charge) => ({
					...charge,
					taxes: charge.taxes ?? []
				}))
			});
		}
	}, [debitNote, isNew]);

	const buildPayload = (data: any) => {
		const isPriceAdjustment = data.debit_note_type === 'price_adjustment';
		return {
			...data,
			items: data.items.map((item: any) => ({
				product: item.product ?? null,
				description: item.description ?? '',
				quantity: isPriceAdjustment ? 1 : Number(item.quantity),
				uom: isPriceAdjustment ? null : (item.uom ?? null),
				rate: Number(item.rate),
				taxes: item.taxes ?? []
			})),
			charges: (data.charges ?? []).map((charge: any) => ({
				name: charge.name ?? '',
				charge_type: charge.charge_type ?? 'addition',
				calculation_type: charge.calculation_type ?? 'fixed',
				rate: Number(charge.rate ?? 0),
				taxable: !!charge.taxable,
				taxes: charge.taxes ?? []
			}))
		};
	};

	const onSave = handleSubmit(async (data) => {
		try {
			const payload = buildPayload(data);
			if (isNew) {
				const created = await createNote.mutateAsync(payload as any);
				enqueueSnackbar('Debit note saved.', { variant: 'success' });
				navigate(`/apps/purchases/debit-notes/${created.id}`);
			} else {
				await updateNote.mutateAsync({ id: Number(debitNoteId), ...payload } as any);
				enqueueSnackbar('Debit note updated.', { variant: 'success' });
			}
		} catch (err) {
			const { data, messages } = await parseApiError(err, 'Failed to save.');
			if (data) setDRFErrors(data, setError);
			messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
		}
	});

	const onApprove = async () => {
		try {
			await approveNote.mutateAsync(Number(debitNoteId));
			enqueueSnackbar('Debit note approved. Supplier ledger updated.', { variant: 'success' });
			navigate('/apps/purchases/debit-notes');
		} catch (err) {
			const { messages } = await parseApiError(err, 'Failed to approve.');
			messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
		}
		setApproveDialog(false);
	};

	const onCancel = async () => {
		try {
			await cancelNote.mutateAsync(Number(debitNoteId));
			enqueueSnackbar('Debit note cancelled.', { variant: 'success' });
			navigate('/apps/purchases/debit-notes');
		} catch (err) {
			const { messages } = await parseApiError(err, 'Failed to cancel.');
			messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
		}
		setCancelDialog(false);
	};

	if (!isNew && isLoading) return <FuseLoading />;

	const status = debitNote?.status ?? 'draft';
	const isDraft = status === 'draft';
	const isApproved = status === 'approved';

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={
					<div className="flex flex-auto flex-col py-4">
						<PageBreadcrumb className="mb-2" />
						<div className="flex min-w-0 flex-auto items-center gap-3">
							<motion.div
								initial={{ x: -20 }}
								animate={{ x: 0, transition: { delay: 0.2 } }}
								className="flex flex-auto items-center gap-2"
							>
								<Typography className="text-3xl leading-none font-extrabold tracking-tight">
									{isNew ? 'New Debit Note' : debitNote?.debit_note_number ?? 'Debit Note'}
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
									onClick={() => navigate('/apps/purchases/debit-notes')}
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
										startIcon={
											isSubmitting ? (
												<CircularProgress size={16} />
											) : (
												<FuseSvgIcon size={18}>lucide:save</FuseSvgIcon>
											)
										}
									>
										Save
									</Button>
								)}

								{isDraft && !isNew && (
									<Button
										variant="contained"
										color="success"
										onClick={() => setApproveDialog(true)}
										startIcon={<FuseSvgIcon size={18}>lucide:circle-check</FuseSvgIcon>}
									>
										Approve
									</Button>
								)}

								{(isDraft || isApproved) && !isNew && (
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

						{isApproved && (
							<Alert severity="success" className="mt-2">
								Approved on{' '}
								{debitNote?.approved_at
									? format(new Date(debitNote.approved_at), 'dd MMM yyyy HH:mm')
									: '—'}
								{debitNote?.approved_by_name ? ` by ${debitNote.approved_by_name}` : ''}.
								Supplier ledger has been credited.
							</Alert>
						)}

						{/* Totals summary for non-draft */}
						{!isDraft && debitNote?.grand_total != null && (
							<div className="mt-2 flex gap-6 text-sm">
								<span>
									Subtotal:{' '}
									<strong>
										₹{Number(debitNote.total_amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
									</strong>
								</span>
								<span>
									Tax:{' '}
									<strong>
										₹{Number(debitNote.tax_amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
									</strong>
								</span>
								{(debitNote.charges_total ?? 0) !== 0 && (
									<span>
										Charges:{' '}
										<strong>
											₹{Number(debitNote.charges_total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
										</strong>
									</span>
								)}
								<span>
									Grand Total:{' '}
									<strong>
										₹{Number(debitNote.grand_total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
									</strong>
								</span>
							</div>
						)}
					</div>
				}
				content={<DebitNoteForm />}
				scroll={isMobile ? 'page' : 'content'}
			/>

			{/* Approve dialog */}
			<Dialog open={approveDialog} onClose={() => setApproveDialog(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Approve Debit Note</DialogTitle>
				<DialogContent>
					<DialogContentText>
						Approving this debit note will create a credit entry in the supplier's ledger, reducing the
						outstanding balance owed to them.
					</DialogContentText>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setApproveDialog(false)}>Cancel</Button>
					<Button
						variant="contained"
						color="success"
						onClick={onApprove}
						disabled={approveNote.isPending}
					>
						{approveNote.isPending ? <CircularProgress size={20} /> : 'Approve'}
					</Button>
				</DialogActions>
			</Dialog>

			{/* Cancel dialog */}
			<Dialog open={cancelDialog} onClose={() => setCancelDialog(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Cancel Debit Note</DialogTitle>
				<DialogContent>
					<DialogContentText>
						{isApproved
							? 'This will reverse the supplier ledger credit entry created by this debit note.'
							: 'Are you sure you want to cancel this debit note?'}
					</DialogContentText>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setCancelDialog(false)}>Back</Button>
					<Button
						variant="contained"
						color="error"
						onClick={onCancel}
						disabled={cancelNote.isPending}
					>
						{cancelNote.isPending ? <CircularProgress size={20} /> : 'Cancel Note'}
					</Button>
				</DialogActions>
			</Dialog>
		</FormProvider>
	);
}
