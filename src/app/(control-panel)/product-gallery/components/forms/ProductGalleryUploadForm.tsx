// src/app/(control-panel)/product-gallery/components/forms/ProductGalleryUploadForm.tsx
'use client';

import { useState, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Autocomplete, Button, CircularProgress, FormControl, FormLabel, TextField, Typography, Box } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FuseUtils from '@fuse/utils/FuseUtils';
import { ProductImage } from '../../api/types';
import { useUploadProductImage } from '../../api/hooks/useUploadProductImage';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { Product } from '@/app/(control-panel)/products/api/types';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { ADMIN_ACCENTS, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.gallery;

type PreviewFile = {
	id?: string;
	url?: string;
	type?: 'image' | 'file';
	file_name?: string;
	file_size?: number;
	file?: File;
};

type FormValues = { product: Product | null; caption: string; files: PreviewFile[] };

export default function ProductGalleryUploadForm({
	onUploadSuccess,
	onClose
}: {
	onUploadSuccess?: (image: ProductImage) => void;
	onClose?: () => void;
}) {
	const { control, handleSubmit, setValue, watch, setError } = useForm<FormValues>({
		defaultValues: { product: null, caption: '', files: [] },
		mode: 'onChange'
	});
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const [previewFiles, setPreviewFiles] = useState<PreviewFile[]>([]);
	const { data: products } = useProducts();
	const { mutateAsync: uploadImage, isPending: isLoading } = useUploadProductImage();

	const files = watch('files');
	const triggerFileInput = () => fileInputRef.current?.click();

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const selectedFiles = Array.from(e.target.files || []);
		if (!selectedFiles.length) return;

		async function readFileAsync(file: File): Promise<PreviewFile> {
			return new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () =>
					resolve({
						id: FuseUtils.generateGUID(),
						url: reader.result as string,
						type: file.type.startsWith('image/') ? 'image' : 'file',
						file_name: file.name,
						file_size: file.size,
						file
					});
				reader.onerror = reject;
				reader.readAsDataURL(file);
			});
		}
		const results = await Promise.all(selectedFiles.map(readFileAsync));
		setPreviewFiles((prev) => [...prev, ...results]);
		setValue('files', [...(files || []), ...results], { shouldDirty: true });
	};

	const onSubmit = async (data: FormValues) => {
		if (!data.product || !data.files.length) return;
		try {
			const uploaded = await uploadImage(
				{ product: Number(data.product.id), files, caption: data.caption },
				{
					onSuccess: () => enqueueSnackbar('Image uploaded', { variant: 'success' }),
					onError: async (error: HTTPError) => {
						const body = (await error.response.json()) as DRFError;
						setDRFErrors(body, setError);
						const message = Object.values(body).flat().join(', ');
						enqueueSnackbar(message || 'Upload failed', { variant: 'error' });
					}
				}
			);
			if (uploaded && onUploadSuccess) onUploadSuccess(uploaded);
		} catch (err) {
			console.error(err);
		}
		setValue('files', []);
		setPreviewFiles([]);
		setValue('caption', '');
		onClose?.();
	};

	return (
		<form onSubmit={handleSubmit(onSubmit)} className="flex w-full max-w-2xl flex-col gap-5 p-6 sm:p-8">
			<Box>
				<Typography sx={{ fontWeight: 700, fontSize: 18, lineHeight: 1.3 }}>Upload item image</Typography>
				<Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
					Pick an item, choose one or more photos, then upload.
				</Typography>
			</Box>

			<Controller
				name="product"
				control={control}
				rules={{ required: true }}
				render={({ field }) => (
					<FormControl fullWidth>
						<FormLabel>Item</FormLabel>
						<Autocomplete
							{...field}
							onChange={(_, v) => field.onChange(v ?? null)}
							options={products ?? []}
							getOptionLabel={(o) => o.name}
							renderInput={(params) => (
								<TextField {...params} placeholder="Select item" fullWidth sx={inputSx} />
							)}
						/>
					</FormControl>
				)}
			/>

			<Controller
				name="caption"
				control={control}
				render={({ field }) => (
					<FormControl fullWidth>
						<FormLabel>Caption (optional)</FormLabel>
						<TextField {...field} placeholder="e.g. Front view, packaging" fullWidth sx={inputSx} />
					</FormControl>
				)}
			/>

			<input type="file" multiple hidden ref={fileInputRef} onChange={handleFileChange} />

			<Button
				variant="outlined"
				onClick={triggerFileInput}
				startIcon={<FuseSvgIcon size={16}>lucide:upload</FuseSvgIcon>}
				sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider', color: 'text.primary' }}
			>
				Select files
			</Button>

			{previewFiles.length > 0 && (
				<div className="grid grid-cols-3 gap-3">
					{previewFiles.map((file) => (
						<div key={file.id} className="overflow-hidden rounded-lg border" style={{ borderColor: 'divider' }}>
							{file.type === 'image' ? (
								<img src={file.url} alt={file.file_name} className="h-24 w-full object-cover" />
							) : (
								<div className="p-2 text-center text-xs">{file.file_name}</div>
							)}
						</div>
					))}
				</div>
			)}

			<div className="flex justify-end gap-2">
				<Button
					type="button" variant="outlined" color="inherit" onClick={onClose}
					sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}
				>
					Cancel
				</Button>
				<Button
					type="submit"
					variant="contained"
					disableElevation
					disabled={isLoading || !files.length || !watch('product')}
					startIcon={isLoading ? <CircularProgress size={14} color="inherit" /> : <FuseSvgIcon size={16}>lucide:upload</FuseSvgIcon>}
					sx={{
						borderRadius: 2, textTransform: 'none', fontWeight: 600, color: '#fff',
						background: accent.gradient,
						'&:hover': { background: accent.gradientHover },
						'&.Mui-disabled': { opacity: 0.55, color: '#fff', background: accent.gradient }
					}}
				>
					{isLoading ? 'Uploading…' : 'Upload'}
				</Button>
			</div>
		</form>
	);
}