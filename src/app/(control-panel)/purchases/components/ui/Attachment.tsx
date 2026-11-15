import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	Avatar,
	Box,
	IconButton,
	LinearProgress,
	List,
	ListItem,
	ListItemAvatar,
	ListItemText,
	Typography
} from '@mui/material';
import { lighten } from '@mui/material/styles';
import { useState } from 'react';
import DeleteIcon from '@mui/icons-material/Delete';
import { Controller, useFormContext } from 'react-hook-form';
import FuseUtils from '@fuse/utils';
import { Attachment, PurchaseOrder } from '../../api/types';
import { useDeleteAttachment } from '../../api/hooks/useDeleteAttachment';
// import { useRemoveAttachment } from '../../../../api/hooks/notices/useRemoveAttachment';

interface SelectedFiles {
	name: string;
	size: number;
}

function PurchaseOrderAttachment() {
	const methods = useFormContext();
	const { mutate: removeAttachment } = useDeleteAttachment();
	const { control, watch, formState, setValue } = methods;
	const { errors } = formState;
	const [previewFiles, setPreviewFiles] = useState([]);
	const [uploadProgress, setUploadProgress] = useState({});

	const attachments = watch('attachments') as PurchaseOrder['attachments'];
	const handleRemoveAttachment = (_file: Attachment, index: number) => {
		if (_file.file) {
			removeAttachment(_file.id);
		}

		const newFiles = attachments.filter((_, i) => i !== index);
		setValue('attachments', newFiles, { shouldValidate: true });
	};
	// console.log('attachments', attachments);
	return (
		<>
			<div className="flex flex-wrap sm:justify-center sm:justify-start">
				{/* File Input */}
				<Controller
					name="attachments"
					control={control}
					rules={{ required: 'Please select one or more files' }}
					render={({ field: { onChange, value = [], ref } }) => (
						<Box
							sx={(theme) => ({
								backgroundColor: lighten(theme.palette.background.default, 0.02),
								...theme.applyStyles('light', {
									backgroundColor: lighten(theme.palette.background.default, 0.2)
								})
							})}
							component="label"
							htmlFor="button-file"
							className="productImageUpload relative mx-3 mb-6 flex h-32 w-32 cursor-pointer items-center justify-center overflow-hidden rounded-lg shadow-sm hover:shadow-lg"
						>
							<Typography
								color="error"
								variant="body1"
							>
								Attachments
							</Typography>

							<input
								type="file"
								id="button-file"
								multiple
								hidden
								ref={ref}
								onChange={async (e) => {
									const files = Array.from(e.target.files || []);

									if (!files.length) return;

									function readFileAsync(file) {
										return new Promise((resolve, reject) => {
											const reader = new FileReader();
											reader.onload = () => {
												resolve({
													id: FuseUtils.generateGUID(),
													url: reader.result, // safe base64
													// file: reader.result, // safe base64
													type: file.type.startsWith('image/') ? 'image' : 'file',
													file_name: file.name,
													file_size: file.size
												});
											};
											reader.onerror = reject;
											reader.readAsDataURL(file);
										});
									}

									const results = await Promise.all(files.map(readFileAsync));
									setPreviewFiles(results);
									onChange([...(value || []), ...results]);
								}}
							/>

							{errors.attachments && (
								<Typography
									color="error"
									variant="caption"
								>
									{errors.attachments.message as string}
								</Typography>
							)}
						</Box>
					)}
				/>
			</div>
			<div className="flex flex-col gap-4">
				{/* File Preview List */}
				{attachments?.length > 0 && (
					<List dense>
						{attachments?.map((file, idx) => (
							<ListItem
								key={idx}
								secondaryAction={
									<IconButton
										edge="end"
										aria-label="delete"
										color="error"
										onClick={() => handleRemoveAttachment(file, idx)}
									>
										<DeleteIcon />
									</IconButton>
								}
							>
								<ListItemAvatar>
									<Avatar>
										<FuseSvgIcon color="action">lucide:square-arrow-up</FuseSvgIcon>
									</Avatar>
								</ListItemAvatar>
								<ListItemText
									primary={
										<a
											href={file.file as string} // your file link
											target="_blank"
											rel="noreferrer"
										>
											{file.file_name}
										</a>
									}
									secondary={`${(file.file_size / 1024).toFixed(1)} KB`}
								/>
								{uploadProgress[file.file_name] !== undefined && (
									<Box sx={{ width: '100%' }}>
										<LinearProgress
											variant="determinate"
											value={uploadProgress[file.file_name]}
										/>
										<Typography variant="caption">{uploadProgress[file.file_name]}%</Typography>
									</Box>
								)}
							</ListItem>
						))}
					</List>
				)}
			</div>
		</>
	);
}

export default PurchaseOrderAttachment;
