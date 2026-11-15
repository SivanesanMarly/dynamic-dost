import Button from '@mui/material/Button';
import { motion } from 'motion/react';
import _ from 'lodash';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useNavigate from '@fuse/hooks/useNavigate';
import useParams from '@fuse/hooks/useParams';
import { useFormContext } from 'react-hook-form';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { useCreateSupplierRate, useUpdateSupplierRate } from '../../api/hooks/useSupplierRates';
import { SupplierRateMaster } from '../../api/types';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.supplierRates;

function SupplierRateHeader() {
	const { rateId } = useParams<{ rateId: string }>();
	const navigate = useNavigate();
	const isNew = rateId === 'new';

	const { hasPermission } = useAppPermission();
	const canEdit = hasPermission(['perm:suppliers.edit']);

	const { mutate: createRate, isPending: creating } = useCreateSupplierRate();
	const { mutate: updateRate, isPending: updating } = useUpdateSupplierRate();

	const { formState, getValues, setError } = useFormContext();
	const { isValid, dirtyFields } = formState;

	function handleSave() {
		const values = getValues() as SupplierRateMaster;
		updateRate(values, {
			onSuccess: () => enqueueSnackbar('Rate updated', { variant: 'success' }),
			onError: async (error: HTTPError) => {
				const data = (await error.response.json()) as DRFError;
				setDRFErrors(data, setError);
				enqueueSnackbar(Object.values(data).flat().join(', '), { variant: 'error' });
			}
		});
	}

	function handleCreate() {
		const values = getValues() as SupplierRateMaster;
		createRate(values, {
			onSuccess: () => {
				enqueueSnackbar('Rate created', { variant: 'success' });
				navigate('/apps/supplier-rates/list');
			},
			onError: async (error: HTTPError) => {
				const data = (await error.response.json()) as DRFError;
				setDRFErrors(data, setError);
				enqueueSnackbar(Object.values(data).flat().join(', '), { variant: 'error' });
			}
		});
	}

	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:badge-indian-rupee"
			title={isNew ? 'New rate' : 'Edit rate'}
			subtitle={isNew ? 'Create a tiered rate entry' : 'Update tiers, dates and status'}
			actions={
				<>
					<Button
						variant="outlined" color="inherit"
						onClick={() => navigate('/apps/supplier-rates/list')}
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}
					>
						Back
					</Button>
					{isNew ? (
						<GradientButton
							accent={accent}
							onClick={handleCreate}
							disabled={creating}
							startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
						>
							{creating ? 'Creating…' : 'Create rate'}
						</GradientButton>
					) : (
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
	);
}

export default SupplierRateHeader;