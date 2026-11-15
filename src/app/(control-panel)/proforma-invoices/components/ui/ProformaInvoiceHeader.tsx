'use client';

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
import { ProformaInvoiceFormValues } from '../../api/schemas';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { useCreateProformaInvoice, useUpdateProformaInvoice } from '../../api/hooks/useProformaInvoices';
import { ProformaInvoice } from '../../api/types';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.proformaInvoices;

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'info' | 'primary' | 'error'> = {
	draft: 'default', sent: 'info', cancelled: 'error'
};

function ProformaInvoiceHeader({ pi }: { pi?: ProformaInvoice }) {
	const { piId } = useParams<{ piId: string }>();
	const isNew = piId === 'new';

	const { mutate: createPI, isPending: isCreating } = useCreateProformaInvoice();
	const { mutate: savePI, isPending: isSaving } = useUpdateProformaInvoice();

	const methods = useFormContext<ProformaInvoiceFormValues>();
	const { formState, getValues, setError } = methods;
	const { dirtyFields } = formState;
	const navigate = useNavigate();
	const status = pi?.status;

	function handleCreate() {
		const data = getValues();
		const payload = { ...data, tax_ids: data.tax_ids ?? [], charges: (data.charges ?? []).map(({ id: _id, amount: _amt, ...ch }) => ch) };
		createPI(payload as any, {
			onSuccess: (res) => {
				enqueueSnackbar(`Proforma invoice ${res.pi_number} created`, { variant: 'success' });
				navigate(`/apps/proforma-invoices/${res.id}`);
			},
			onError: async (error: HTTPError) => {
				const errData = (await error.response.json()) as DRFError;
				setDRFErrors(errData, setError);
				enqueueSnackbar('Failed to create proforma invoice', { variant: 'error' });
			}
		});
	}

	function handleSave() {
		const data = getValues();
		const payload = { ...data, tax_ids: data.tax_ids ?? [], charges: (data.charges ?? []).map(({ id: _id, amount: _amt, ...ch }) => ch) };
		savePI({ id: Number(piId), data: payload as any }, {
			onSuccess: () => enqueueSnackbar('Proforma invoice saved', { variant: 'success' }),
			onError: async (error: HTTPError) => {
				const errData = (await error.response.json()) as DRFError;
				setDRFErrors(errData, setError);
				enqueueSnackbar('Failed to save proforma invoice', { variant: 'error' });
			}
		});
	}

	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:file-text"
			title={isNew ? 'New proforma invoice' : pi?.pi_number || 'Proforma invoice'}
			subtitle={pi?.customer_name || 'Add customer, items and terms'}
			actions={
				<>
					{status && (
						<Chip
							label={pi?.status_display || status}
							color={STATUS_COLORS[status] || 'default'}
							size="small"
							sx={{ height: 32, borderRadius: 2, fontWeight: 600 }}
						/>
					)}
					<Button
						variant="outlined" color="inherit"
						onClick={() => navigate('/apps/proforma-invoices/list')}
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
							{isCreating ? 'Creating…' : 'Create PI'}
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

export default ProformaInvoiceHeader;