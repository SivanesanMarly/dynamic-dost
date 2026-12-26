import { ReactNode } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { GradientButton } from '@/components/admin/AdminUI';
import { jobworkAccent } from './accent';

type Props = {
	open: boolean;
	title: string;
	saving?: boolean;
	submitDisabled?: boolean;
	maxWidth?: 'xs' | 'sm' | 'md' | 'lg';
	submitLabel?: string;
	onClose: () => void;
	onSubmit: () => void;
	children: ReactNode;
};

/** Common popup used by every master form. */
function FormDialog({
	open,
	title,
	saving,
	submitDisabled,
	maxWidth = 'sm',
	submitLabel = 'Save',
	onClose,
	onSubmit,
	children
}: Props) {
	return (
		<Dialog
			open={open}
			onClose={saving ? undefined : onClose}
			fullWidth
			maxWidth={maxWidth}
		>
			<DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
			<DialogContent dividers>
				<div className="flex flex-col gap-4 pt-2">{children}</div>
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button
					onClick={onClose}
					disabled={saving}
					sx={{ textTransform: 'none' }}
				>
					Cancel
				</Button>
				<GradientButton
					accent={jobworkAccent}
					onClick={onSubmit}
					disabled={saving || submitDisabled}
				>
					{saving ? 'Please wait…' : submitLabel}
				</GradientButton>
			</DialogActions>
		</Dialog>
	);
}

export default FormDialog;
