import Button from '@mui/material/Button';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { Customer } from '../../api/types';
import { useCreateCustomer, useUpdateCustomer } from '../../api/hooks/useCustomers';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton, ConfirmDialog } from '@/components/admin/AdminUI';
import { useState } from 'react';

const accent = ADMIN_ACCENTS.customers;

function CustomerHeader() {
	const { customerId } = useParams<{ customerId: string }>();
	const navigate = useNavigate();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const isNew = customerId === 'new';

	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:customers.create']);
	const canEdit = hasPermission(['perm:customers.edit']);

	const { mutate: createCustomer, isPending: creating } = useCreateCustomer();
	const { mutate: saveCustomer, isPending: updating } = useUpdateCustomer();

	const methods = useFormContext<Customer>();
	const { formState, watch, getValues, setError } = methods;
	const { isValid, dirtyFields } = formState;
	const { name } = watch();

	function handleSave() {
		const data = getValues() as Customer;
		saveCustomer(data, {
			onSuccess: () => enqueueSnackbar('Customer saved', { variant: 'success' }),
			onError: async (error: HTTPError) => {
				const body = (await error.response.json()) as DRFError;
				setDRFErrors(body, setError);
				enqueueSnackbar(Object.values(body).flat().join(', '), { variant: 'error' });
			}
		});
	}

	function handleCreate() {
		const data = getValues() as Customer;
		createCustomer(data, {
			onSuccess: (created) => {
				enqueueSnackbar('Customer created', { variant: 'success' });
				navigate(`/apps/customers/list/${created.id}`);
			},
			onError: async (error: HTTPError) => {
				const body = (await error.response.json()) as DRFError;
				setDRFErrors(body, setError);
				enqueueSnackbar(Object.values(body).flat().join(', '), { variant: 'error' });
			}
		});
	}

	return (
		<>
			<AdminPageHeader
				accent={accent}
				icon="lucide:user-check"
				title={isNew ? 'New customer' : name || 'Edit customer'}
				subtitle={isNew ? 'Create a new customer record' : 'Update details, contacts and addresses'}
				actions={
					<>
						<Button
							variant="outlined" color="inherit"
							onClick={() => navigate('/apps/customers/list')}
							startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
							sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}
						>
							Back
						</Button>
						{isNew
							? canCreate && (
									<GradientButton
										accent={accent}
										onClick={handleCreate}
										disabled={creating}
										startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
									>
										{creating ? 'Creating…' : 'Create customer'}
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
				title="Delete customer?"
				message="This action is not available here."
				onConfirm={() => setConfirmOpen(false)}
				onClose={() => setConfirmOpen(false)}
			/>
		</>
	);
}

export default CustomerHeader;