import { useState } from 'react';
import {
	Dialog,
	DialogTitle,
	DialogContent,
	DialogActions,
	Button,
	TextField,
	Stack,
	Typography,
	Box,
	ToggleButtonGroup,
	ToggleButton,
	Divider,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

interface Props {
	open: boolean;
	onClose: () => void;
	onApprove: (remarks: string) => void;
	onReject?: (remarks: string) => void;
	invoiceCount?: number;
}

function ApprovePaymentDialog({ open, onClose, onApprove, onReject, invoiceCount = 1 }: Props) {
	const [action, setAction] = useState<'approve' | 'reject'>('approve');
	const [remarks, setRemarks] = useState('Approved for payment');

	const handleActionChange = (_: React.MouseEvent<HTMLElement>, newAction: 'approve' | 'reject' | null) => {
		if (!newAction) return;
		setAction(newAction);
		setRemarks(newAction === 'approve' ? 'Approved for payment' : 'Payment approval rejected');
	};

	const handleSubmit = () => {
		if (action === 'approve') {
			onApprove(remarks);
		} else {
			onReject?.(remarks);
		}
		setRemarks('Approved for payment');
		setAction('approve');
	};

	const handleClose = () => {
		setRemarks('Approved for payment');
		setAction('approve');
		onClose();
	};

	const isApprove = action === 'approve';

	return (
		<Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
			<DialogTitle>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<FuseSvgIcon color={isApprove ? 'success' : 'error'} size={22}>
						{isApprove ? 'lucide:circle-check' : 'lucide:circle-x'}
					</FuseSvgIcon>
					<span>
						Payment Review
						{invoiceCount > 1 && (
							<Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
								({invoiceCount} invoices)
							</Typography>
						)}
					</span>
				</Box>
			</DialogTitle>

			<DialogContent>
				{onReject && (
					<>
						<Typography variant="body2" color="text.secondary" mb={1.5}>
							Choose an action:
						</Typography>
						<ToggleButtonGroup
							value={action}
							exclusive
							onChange={handleActionChange}
							fullWidth
							size="small"
							sx={{ mb: 2 }}
						>
							<ToggleButton
								value="approve"
								sx={{
									'&.Mui-selected': {
										bgcolor: 'success.main',
										color: 'white',
										'&:hover': { bgcolor: 'success.dark' },
									},
								}}
							>
								<FuseSvgIcon size={16}>lucide:circle-check</FuseSvgIcon>
								<span style={{ marginLeft: 6 }}>Approve Payment</span>
							</ToggleButton>
							<ToggleButton
								value="reject"
								sx={{
									'&.Mui-selected': {
										bgcolor: 'error.main',
										color: 'white',
										'&:hover': { bgcolor: 'error.dark' },
									},
								}}
							>
								<FuseSvgIcon size={16}>lucide:circle-x</FuseSvgIcon>
								<span style={{ marginLeft: 6 }}>Reject Payment</span>
							</ToggleButton>
						</ToggleButtonGroup>
						<Divider sx={{ mb: 2 }} />
					</>
				)}

				<Typography variant="body2" color="text.secondary" mb={1}>
					{isApprove ? 'Approval remarks:' : 'Reason for rejection:'}
				</Typography>

				<TextField
					value={remarks}
					onChange={(e) => setRemarks(e.target.value)}
					label="Remarks"
					multiline
					rows={3}
					fullWidth
					variant="outlined"
					autoFocus
					color={isApprove ? 'success' : 'error'}
				/>
			</DialogContent>

			<DialogActions>
				<Button onClick={handleClose} color="inherit">
					Cancel
				</Button>
				<Button
					variant="contained"
					color={isApprove ? 'success' : 'error'}
					onClick={handleSubmit}
					startIcon={
						<FuseSvgIcon size={16}>
							{isApprove ? 'lucide:circle-check' : 'lucide:circle-x'}
						</FuseSvgIcon>
					}
				>
					{isApprove ? 'Approve Payment' : 'Reject Payment'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

export default ApprovePaymentDialog;
