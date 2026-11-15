import Button from '@mui/material/Button';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { Supplier } from '../../api/types';
import { useCreateSupplier, useUpdateSupplier } from '../../api/hooks/useSuppliers';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, ConfirmDialog, GradientButton } from '@/components/admin/AdminUI';
import { useState } from 'react';

const accent = ADMIN_ACCENTS.suppliers;

function SupplierHeader() {
	const { supplierId } = useParams<{ supplierId: string }>();
	const navigate = useNavigate();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const isNew = supplierId === 'new';

	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:suppliers.create']);
	const canEdit = hasPermission(['perm:suppliers.edit']);
	const canDelete = hasPermission(['perm:suppliers.delete']);

	const { mutate: createSupplier, isPending: creating } = useCreateSupplier();
	const { mutate: saveSupplier, isPending: updating } = useUpdateSupplier();

	const methods = useFormContext<Supplier>();
	const { formState, watch, getValues, setError } = methods;
	const { isValid, dirtyFields } = formState;
	const { name } = watch();

	function handleSave() {
		const data = getValues() as Supplier;
		saveSupplier(data, {
			onSuccess: () => enqueueSnackbar('Supplier saved', { variant: 'success' }),
			onError: async (error: HTTPError) => {
				const body = (await error.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleCreate() {
		const data = getValues() as Supplier;
		createSupplier(data, {
			onSuccess: () => {
				enqueueSnackbar('Supplier created', { variant: 'success' });
				navigate('/apps/suppliers/list');
			},
			onError: async (error: HTTPError) => {
				const body = (await error.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	return (
		<>
			<AdminPageHeader
				accent={accent}
				icon="lucide:users"
				title={isNew ? 'New supplier' : name || 'Edit supplier'}
				subtitle={isNew ? 'Create a new supplier record' : 'Update details, contacts and addresses'}
				actions={
					<>
						<Button
							variant="outlined" color="inherit"
							onClick={() => navigate('/apps/suppliers/list')}
							startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
							sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}
						>
							Back
						</Button>
						{!isNew && canDelete && (
							<Button
								variant="outlined" color="error"
								onClick={() => setConfirmOpen(true)}
								startIcon={<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>}
								sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none' }}
							>
								Delete
							</Button>
						)}
						{isNew
							? canCreate && (
									<GradientButton
										accent={accent}
										onClick={handleCreate}
										disabled={creating}
										startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
									>
										{creating ? 'Creating…' : 'Create supplier'}
									</GradientButton>
								)
							: canEdit && (
									<GradientButton
										accent={accent}
										onClick={handleSave}
										disabled={_.isEmpty(dirtyFields) || !isValid || updating}
										startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
									>
										{updating ? 'Saving…' : 'Save changes'}
									</GradientButton>
								)}
					</>
				}
			/>
			<ConfirmDialog
				open={confirmOpen}
				title="Delete supplier?"
				message={`"${name}" and its contacts, addresses and ledger will be removed. This cannot be undone.`}
				onConfirm={() => setConfirmOpen(false)}
				onClose={() => setConfirmOpen(false)}
			/>
		</>
	);
}

export default SupplierHeader;