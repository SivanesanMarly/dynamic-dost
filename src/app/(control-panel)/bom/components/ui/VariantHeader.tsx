'use client';

import Button from '@mui/material/Button';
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

import { VariantFormData } from '../../api/schemas';
import { VariantCreatePayload } from '../../api/types';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { useCreateVariant, useUpdateVariant } from '../../api/hooks/useVariants';

function VariantHeader() {
	const routeParams = useParams<{ variantId: string }>();
	const { variantId } = routeParams;
	const isNew = variantId === 'new';

	const { mutate: createVariant, isPending: isCreating } = useCreateVariant();
	const { mutate: updateVariant, isPending: isSaving } = useUpdateVariant();

	const methods = useFormContext<VariantFormData>();
	const { formState, handleSubmit, setError, watch } = methods;
	const { dirtyFields } = formState;
	const navigate = useNavigate();

	const variantCode = watch('variant_code');

	function buildPayload(data: VariantFormData): VariantCreatePayload {
		return {
			product: data.product,
			variant_code: data.variant_code,
			sort_order: data.sort_order ?? 0,
			notes: data.notes || '',
			attribute_values: (data.attribute_values || []).map((v) => ({
				attribute_value_id: v.attribute_value_id
			}))
		};
	}

	const handleCreate = handleSubmit((data) => {
		createVariant(buildPayload(data), {
			onSuccess: (response) => {
				enqueueSnackbar('Variant created', { variant: 'success' });
				navigate(`/apps/bom/variants/${response.id}`);
			},
			onError: async (error: HTTPError) => {
				const errData = (await error.response.json()) as DRFError;
				setDRFErrors(errData, setError);
				enqueueSnackbar('Failed to create variant', { variant: 'error' });
			}
		});
	});

	const handleSave = handleSubmit((data) => {
		updateVariant(
			{ id: Number(variantId), data: buildPayload(data) },
			{
				onSuccess: () => enqueueSnackbar('Variant saved', { variant: 'success' }),
				onError: async (error: HTTPError) => {
					const errData = (await error.response.json()) as DRFError;
					setDRFErrors(errData, setError);
					enqueueSnackbar('Failed to save variant', { variant: 'error' });
				}
			}
		);
	});

	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />

			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<motion.div
					className="flex min-w-0 flex-col"
					initial={{ x: -20 }}
					animate={{ x: 0, transition: { delay: 0.3 } }}
				>
					<Typography className="truncate text-lg font-semibold sm:text-2xl">
						{isNew ? 'New Variant' : variantCode || 'Variant'}
					</Typography>
				</motion.div>

				<motion.div
					className="flex w-full flex-1 justify-end gap-2"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.3 } }}
				>
					<Button variant="outlined" color="inherit" onClick={() => navigate('/apps/bom/variants')}>
						Cancel
					</Button>

					{isNew ? (
						<Button
							variant="contained"
							color="secondary"
							disabled={isCreating}
							onClick={handleCreate}
							startIcon={isCreating ? <CircularProgress size={16} color="inherit" /> : undefined}
						>
							{isCreating ? 'Creating...' : 'Create Variant'}
						</Button>
					) : (
						<Button
							variant="contained"
							color="secondary"
							disabled={_.isEmpty(dirtyFields) || isSaving}
							onClick={handleSave}
							startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : undefined}
						>
							{isSaving ? 'Saving...' : 'Save'}
						</Button>
					)}
				</motion.div>
			</div>
		</div>
	);
}

export default VariantHeader;
