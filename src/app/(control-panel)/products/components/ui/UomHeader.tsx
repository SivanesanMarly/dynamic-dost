// src/app/(control-panel)/products/components/ui/UomHeader.tsx
'use client';

import Button from '@mui/material/Button';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { UnitOfMeasure } from '../../api/types';
import { useCreateUom } from '../../api/hooks/useCreateUom';
import { useUpdateUom } from '../../api/hooks/useUpdateUom';
import { useDeleteUom } from '../../api/hooks/useDeleteUom';
import { ADMIN_ACCENTS, AdminPageHeader, ConfirmDialog, GradientButton } from '@/components/admin/AdminUI';
import { useState } from 'react';

const accent = ADMIN_ACCENTS.uoms;

function UomHeader() {
	const { uomId } = useParams<{ uomId: string }>();
	const navigate = useNavigate();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const isNew = uomId === 'new';

	const { mutate: createUom, isPending: creating } = useCreateUom();
	const { mutate: saveUom, isPending: updating } = useUpdateUom();
	const { mutate: removeUom, isPending: deleting } = useDeleteUom();

	const { formState, watch, getValues, setError } = useFormContext<UnitOfMeasure>();
	const { isValid, dirtyFields } = formState;
	const { name } = watch();

	function handleSave() {
		const data = getValues() as UnitOfMeasure;
		saveUom(data, {
			onSuccess: () => enqueueSnackbar('Saved', { variant: 'success' }),
			onError: async (e: HTTPError) => {
				const body = (await e.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleCreate() {
		const data = getValues() as UnitOfMeasure;
		createUom(data, {
			onSuccess: () => {
				enqueueSnackbar('Unit created', { variant: 'success' });
				navigate('/apps/products/units-of-measure');
			},
			onError: async (e: HTTPError) => {
				const body = (await e.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleDelete() {
		removeUom(Number(uomId), {
			onSuccess: () => {
				enqueueSnackbar('Unit deleted', { variant: 'success' });
				navigate('/apps/products/units-of-measure');
			},
			onError: () => {
				enqueueSnackbar('Could not delete. It may be in use.', { variant: 'error' });
				setConfirmOpen(false);
			}
		});
	}

	return (
		<>
			<AdminPageHeader
				accent={accent}
				icon="lucide:ruler"
				title={isNew ? 'New unit' : name || 'Edit unit'}
				subtitle={isNew ? 'Create a unit of measure' : 'Update name, code and weight flag'}
				actions={
					<>
						<Button
							variant="outlined" color="inherit"
							onClick={() => navigate('/apps/products/units-of-measure')}
							startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
							sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}
						>
							Back
						</Button>
						{!isNew && (
							<Button
								variant="outlined" color="error"
								onClick={() => setConfirmOpen(true)}
								startIcon={<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>}
								sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none' }}
							>
								Delete
							</Button>
						)}
						{isNew ? (
							<GradientButton
								accent={accent}
								onClick={handleCreate}
								disabled={creating}
								startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
							>
								{creating ? 'Creating…' : 'Create unit'}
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
			<ConfirmDialog
				open={confirmOpen}
				title="Delete unit?"
				message={`"${name}" will be removed. Items using this unit may fail to load.`}
				loading={deleting}
				onConfirm={handleDelete}
				onClose={() => setConfirmOpen(false)}
			/>
		</>
	);
}

export default UomHeader;