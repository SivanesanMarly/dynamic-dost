// src/app/(control-panel)/products/components/ui/ProductHeader.tsx
'use client';

import Button from '@mui/material/Button';
import { motion } from 'motion/react';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { Product } from '../../api/types';
import { useCreateProduct } from '../../api/hooks/useCreateProduct';
import { useUpdateProduct } from '../../api/hooks/useUpdateProduct';
import { useDeleteProduct } from '../../api/hooks/useDeleteProduct';
import { useAppPermission } from '@/contexts/PermissionProvider';
import {
	ADMIN_ACCENTS, AdminPageHeader, GradientButton, ConfirmDialog
} from '@/components/admin/AdminUI';
import { useState } from 'react';

const accent = ADMIN_ACCENTS.products;

function ProductHeader() {
	const routeParams = useParams<{ productId: string }>();
	const { productId } = routeParams;
	const navigate = useNavigate();
	const [confirmOpen, setConfirmOpen] = useState(false);

	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:products.create']);
	const canEdit = hasPermission(['perm:products.edit']);
	const canDelete = hasPermission(['perm:products.delete']);

	const { mutate: createProduct, isPending: creating } = useCreateProduct();
	const { mutate: saveProduct, isPending: updating } = useUpdateProduct();
	const { mutate: removeProduct, isPending: deleting } = useDeleteProduct();

	const methods = useFormContext<Product>();
	const { formState, watch, getValues, setError, reset } = methods;
	const { isValid, dirtyFields } = formState;
	const { name } = watch();

	const isNew = productId === 'new';

	function handleSave() {
		const data: Product = getValues();
		saveProduct(data, {
			onSuccess: () => enqueueSnackbar('Item saved', { variant: 'success' }),
			onError: async (error: HTTPError) => {
				const body = (await error.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleCreate() {
		const data: Product = getValues();
		createProduct(data, {
			onSuccess: (created) => {
				enqueueSnackbar('Item created', { variant: 'success' });
				reset({ ...created, name: '', product_code: '' });
			},
			onError: async (error: HTTPError) => {
				const body = (await error.response.json()) as DRFError;
				setDRFErrors(body, setError);
			}
		});
	}

	function handleRemove() {
		removeProduct(Number(productId), {
			onSuccess() {
				enqueueSnackbar('Item removed', { variant: 'success' });
				navigate('/apps/products/list');
			},
			onError() {
				enqueueSnackbar('Could not remove this item', { variant: 'error' });
				setConfirmOpen(false);
			}
		});
	}

	return (
		<>
			<AdminPageHeader
				accent={accent}
				icon="lucide:package"
				title={isNew ? 'New item' : name || 'Edit item'}
				subtitle={isNew ? 'Create a new catalog item' : 'Update details, pricing and UOM conversions'}
				actions={
					<>
						<Button
							variant="outlined" color="inherit"
							onClick={() => navigate('/apps/products/list')}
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
										{creating ? 'Creating…' : 'Create item'}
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
				title="Delete item?"
				message={`"${name}" and its UOM / stock settings will be removed. This cannot be undone.`}
				loading={deleting}
				onConfirm={handleRemove}
				onClose={() => setConfirmOpen(false)}
			/>
		</>
	);
}

export default ProductHeader;