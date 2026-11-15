'use client';

import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import useParams from '@fuse/hooks/useParams';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseLoading from '@fuse/core/FuseLoading';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import {
	Autocomplete, Box, Button, Chip, CircularProgress, Dialog, DialogActions,
	DialogContent, DialogTitle, Stack, TextField, Typography
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { setDRFErrors } from '@/utils/drfErrors';
import {
	ADMIN_ACCENTS, AdminPageHeader, ConfirmDialog, GradientButton, inputSx
} from '@/components/admin/AdminUI';
import ProductionEntryForm from '../forms/ProductionEntryForm';
import {
	useProductionEntry, useCreateProductionEntry, useUpdateProductionEntry,
	useDeleteProductionEntry, useDuplicateProductionEntry, useLinkSalesOrder
} from '../../api/hooks/useProduction';
import { useSalesOrders } from '@/app/(control-panel)/sales-orders/api/hooks/useSalesOrders';

const accent = ADMIN_ACCENTS.production;

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
	draft: 'default', in_progress: 'warning', completed: 'success', cancelled: 'error'
};

const defaultValues = {
	entry_number: '',
	product: null,
	quantity: 1,
	uom: null,
	production_date: format(new Date(), 'yyyy-MM-dd'),
	sales_order: null,
	status: 'draft',
	remarks: '',
	items: []
};

export default function ProductionEntryView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();
	const { entryId } = useParams() as { entryId: string };
	const isNew = entryId === 'new';

	const [deleteDialog, setDeleteDialog] = useState(false);
	const [linkSODialog, setLinkSODialog] = useState(false);
	const [linkSOValue, setLinkSOValue] = useState<number | null>(null);

	const { data: entry, isLoading } = useProductionEntry(isNew ? 0 : Number(entryId));
	const { data: soData } = useSalesOrders({ page: 1, page_size: 200 });
	const salesOrders = soData?.results ?? [];

	const createEntry = useCreateProductionEntry();
	const updateEntry = useUpdateProductionEntry();
	const deleteEntry = useDeleteProductionEntry();
	const duplicateEntry = useDuplicateProductionEntry();
	const linkSO = useLinkSalesOrder();

	const methods = useForm({ defaultValues, mode: 'onChange' });
	const { reset, handleSubmit, setError, formState: { isDirty, isSubmitting } } = methods;

	useEffect(() => {
		if (isNew) {
			reset(defaultValues);
		} else if (entry) {
			reset({ ...entry, items: entry.items ?? [] });
			setLinkSOValue(entry.sales_order ?? null);
		}
	}, [entry, isNew]);

	const onSave = handleSubmit(async (data) => {
		try {
			const payload: any = {
				product: data.product,
				quantity: Number(data.quantity),
				uom: data.uom,
				production_date: data.production_date,
				sales_order: data.sales_order || null,
				status: data.status,
				remarks: data.remarks ?? '',
				items: (data.items ?? []).map((item: any) => ({
					product: item.product,
					quantity: Number(item.quantity),
					uom: item.uom,
					remarks: item.remarks ?? ''
				}))
			};
			if (isNew) {
				const created = await createEntry.mutateAsync(payload);
				enqueueSnackbar('Production entry created', { variant: 'success' });
				navigate(`/apps/production/entries/${created.id}`);
			} else {
				await updateEntry.mutateAsync({ id: Number(entryId), data: payload });
				enqueueSnackbar('Production entry updated', { variant: 'success' });
			}
		} catch (err: any) {
			const errData = await err?.response?.json?.();
			if (errData) setDRFErrors(errData, setError);
			enqueueSnackbar('Save failed', { variant: 'error' });
		}
	});

	const onDelete = async () => {
		try {
			await deleteEntry.mutateAsync(Number(entryId));
			enqueueSnackbar('Production entry deleted', { variant: 'success' });
			navigate('/apps/production/entries');
		} catch {
			enqueueSnackbar('Delete failed', { variant: 'error' });
		}
		setDeleteDialog(false);
	};

	const onDuplicate = async () => {
		try {
			const dup = await duplicateEntry.mutateAsync(Number(entryId));
			enqueueSnackbar('Duplicated successfully', { variant: 'success' });
			navigate(`/apps/production/entries/${dup.id}`);
		} catch {
			enqueueSnackbar('Duplicate failed', { variant: 'error' });
		}
	};

	const onLinkSO = async () => {
		try {
			await linkSO.mutateAsync({ entry_ids: [Number(entryId)], sales_order_id: linkSOValue });
			enqueueSnackbar('Sales order updated', { variant: 'success' });
			setLinkSODialog(false);
		} catch {
			enqueueSnackbar('Update failed', { variant: 'error' });
		}
	};

	if (!isNew && isLoading) return <FuseLoading />;

	const title = isNew ? 'New production entry' : (entry?.entry_number ?? 'Production entry');
	const subtitle = isNew
		? 'Create a new production run and its raw-material consumption'
		: (entry?.sales_order_detail
			? `Linked to SO ${entry.sales_order_detail.order_number} · ${entry.sales_order_detail.status}`
			: 'Update the entry, consumption items and sales-order link');

	return (
		<>
			<FormProvider {...methods}>
				<FusePageCarded
					header={
						<AdminPageHeader
							accent={accent}
							icon="lucide:factory"
							title={title}
							subtitle={subtitle}
							actions={
								<>
									<Button variant="outlined" color="inherit"
										onClick={() => navigate('/apps/production/entries')}
										startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
										sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}>
										Back
									</Button>
									{!isNew && (
										<>
											<Button variant="outlined" color="inherit"
												onClick={() => setLinkSODialog(true)}
												startIcon={<FuseSvgIcon size={16}>lucide:link</FuseSvgIcon>}
												sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}>
												{entry?.sales_order ? 'Update SO' : 'Link SO'}
											</Button>
											<Button variant="outlined" color="inherit"
												onClick={onDuplicate} disabled={duplicateEntry.isPending}
												startIcon={<FuseSvgIcon size={16}>lucide:copy</FuseSvgIcon>}
												sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}>
												Duplicate
											</Button>
											<Button variant="outlined" color="error"
												onClick={() => setDeleteDialog(true)}
												startIcon={<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>}
												sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none' }}>
												Delete
											</Button>
										</>
									)}
									<GradientButton
										accent={accent}
										onClick={onSave}
										disabled={isSubmitting || (!isDirty && !isNew)}
										startIcon={isSubmitting
											? <CircularProgress size={16} color="inherit" />
											: <FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}>
										{isSubmitting ? 'Saving…' : (isNew ? 'Create entry' : 'Save changes')}
									</GradientButton>
								</>
							}
						/>
					}
					content={
						<Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 1200 }}>
							{entry?.status && (
								<Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
									<Typography variant="caption" color="text.secondary" fontWeight={600}>STATUS</Typography>
									<Chip label={entry.status.replace('_', ' ')}
										color={STATUS_COLOR[entry.status] ?? 'default'} size="small"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
									{entry?.sales_order_detail && (
										<>
											<Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
												Linked to SO: <strong>{entry.sales_order_detail.order_number}</strong>
											</Typography>
											<Chip label={entry.sales_order_detail.status} size="small" sx={{ height: 18, fontSize: '0.65rem' }} />
										</>
									)}
								</Stack>
							)}
							<ProductionEntryForm />
						</Box>
					}
					scroll={isMobile ? 'page' : 'content'}
				/>
			</FormProvider>

			<ConfirmDialog
				open={deleteDialog}
				title="Delete production entry?"
				message={`This will permanently delete entry ${entry?.entry_number}. This action cannot be undone.`}
				onConfirm={onDelete}
				onClose={() => setDeleteDialog(false)}
			/>

			<Dialog open={linkSODialog} onClose={() => setLinkSODialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
				<DialogTitle sx={{ fontWeight: 700 }}>{entry?.sales_order ? 'Update sales order' : 'Link sales order'}</DialogTitle>
				<DialogContent sx={{ pt: 2, overflow: 'visible', minHeight: 220 }}>
					<Autocomplete
						disablePortal
						options={salesOrders}
						value={salesOrders.find(so => so.id === linkSOValue) ?? null}
						onChange={(_, val) => setLinkSOValue(val?.id ?? null)}
						getOptionLabel={(so) => `${so.order_number} — ${so.customer_name ?? ''}`}
						renderInput={(params) => <TextField {...params} label="Sales Order" fullWidth sx={inputSx} />}
					/>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={() => setLinkSODialog(false)} color="inherit"
						sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
					<GradientButton accent={accent} onClick={onLinkSO} disabled={linkSO.isPending}>
						{linkSOValue ? 'Link / Update' : 'Unlink'}
					</GradientButton>
				</DialogActions>
			</Dialog>
		</>
	);
}