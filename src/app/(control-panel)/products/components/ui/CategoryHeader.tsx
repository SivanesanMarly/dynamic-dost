// src/app/(control-panel)/products/components/ui/CategoryHeader.tsx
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
import { Category } from '../../api/types';
import { useCreateCategory } from '../../api/hooks/useCreateCategory';
import { useUpdateCategory } from '../../api/hooks/useUpdateCategory';
import { useDeleteCategory } from '../../api/hooks/useDeleteCategory';
import { ADMIN_ACCENTS, AdminPageHeader, ConfirmDialog, GradientButton } from '@/components/admin/AdminUI';
import { useState } from 'react';

const accent = ADMIN_ACCENTS.categories;

function CategoryHeader() {
	const { categoryId } = useParams<{ categoryId: string }>();
	const navigate = useNavigate();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const isNew = categoryId === 'new';

	const { mutate: createCategory, isPending: creating } = useCreateCategory();
	const { mutate: saveCategory, isPending: updating } = useUpdateCategory();
	const { mutate: removeCategory, isPending: deleting } = useDeleteCategory();

	const { formState, watch, getValues, setError } = useFormContext<Category>();
	const { isValid, dirtyFields } = formState;
	const { name } = watch();

	function handleSave() {
		const data = getValues() as Category;
		saveCategory(data, {
			onSuccess: () => enqueueSnackbar('Category saved', { variant: 'success' }),
			onError: async (e: HTTPError) => {
				const body = (await e.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleCreate() {
		const data = getValues() as Category;
		createCategory({ name: data.name, parent: data.parent }, {
			onSuccess: () => {
				enqueueSnackbar('Category created', { variant: 'success' });
				navigate('/apps/products/categories');
			},
			onError: async (e: HTTPError) => {
				const body = (await e.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleDelete() {
		removeCategory(Number(categoryId), {
			onSuccess: () => {
				enqueueSnackbar('Category deleted', { variant: 'success' });
				navigate('/apps/products/categories');
			},
			onError: () => {
				enqueueSnackbar('Could not delete. It may still have items.', { variant: 'error' });
				setConfirmOpen(false);
			}
		});
	}

	return (
		<>
			<AdminPageHeader
				accent={accent}
				icon="lucide:layers"
				title={isNew ? 'New category' : name || 'Edit category'}
				subtitle={isNew ? 'Create a product category' : 'Update name, prefix and parent'}
				actions={
					<>
						<Button
							variant="outlined" color="inherit"
							onClick={() => navigate('/apps/products/categories')}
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
								{creating ? 'Creating…' : 'Create category'}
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
				title="Delete category?"
				message={`"${name}" will be removed. Items in this category may need to be re-assigned.`}
				loading={deleting}
				onConfirm={handleDelete}
				onClose={() => setConfirmOpen(false)}
			/>
		</>
	);
}

export default CategoryHeader;