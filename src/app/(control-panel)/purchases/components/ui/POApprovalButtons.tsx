import Button from '@mui/material/Button';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useApprovePurchaseOrder } from '../../api/hooks/useApprovePurchaseOrder';
import { useOrderPurchaseOrder } from '../../api/hooks/useOrderPurchaseOrder';
import { useReceivePurchaseOrder } from '../../api/hooks/useReceivePurchaseOrder';
import { enqueueSnackbar } from 'notistack';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import { Box, TextField } from '@mui/material';
import { HTTPError } from 'ky';
import { parseApiError } from '@/utils/drfErrors';

function POApprovalButtons({ poId, status }: { poId: number; status: string }) {
	const navigate = useNavigate();
	const [approvalRemarks, setApprovalRemarks] = useState('');
	const { mutate: approve } = useApprovePurchaseOrder();
	const { mutate: order } = useOrderPurchaseOrder();
	const { mutate: receive } = useReceivePurchaseOrder();

	const handleApprove = () => {
		approve(
			{ purchaseOrderId: poId, approvalRemarks },
			{
				onSuccess(data, variables, context) {
					enqueueSnackbar('Successfully Approved', { variant: 'success' });
				},
				onError: async (error: HTTPError) => {
					const { messages } = await parseApiError(error, 'Failed to approve.');
					messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
				}
			}
		); // send both ID and remarks
	};

	return (
		<div className="flex w-full flex-col gap-2 print:hidden">
			{status === 'draft' && (
				<Box className="mt-2">
					<TextField
						label="Approval Remarks"
						value={approvalRemarks}
						onChange={(e) => setApprovalRemarks(e.target.value)}
						multiline
						rows={3}
						fullWidth
						variant="outlined"
						className="mb-2"
					/>
					<Button
						variant="contained"
						color="primary"
						onClick={() => handleApprove()}
						startIcon={<FuseSvgIcon>lucide:check</FuseSvgIcon>}
					>
						Approve
					</Button>
				</Box>
			)}

			{/* {status === 'approved' && (
				<Button
					variant="contained"
					color="warning"
					onClick={() => order(poId)}
					startIcon={<FuseSvgIcon>lucide:truck</FuseSvgIcon>}
				>
					Order
				</Button>
			)} */}

			{status === 'ordered' && (
				<Button
					variant="contained"
					color="success"
					onClick={() => receive(poId)}
					startIcon={<FuseSvgIcon>lucide:package</FuseSvgIcon>}
				>
					Received
				</Button>
			)}

			{/* {(status === 'approved' || status === 'received') && (
				<Button
					className="mx-1 whitespace-nowrap"
					variant="outlined"
					color="primary"
					onClick={handleCreateInvoice}
					startIcon={<FuseSvgIcon>lucide:file-plus</FuseSvgIcon>}
				>
					Create Invoice
				</Button>
			)} */}
		</div>
	);
}

export default POApprovalButtons;
