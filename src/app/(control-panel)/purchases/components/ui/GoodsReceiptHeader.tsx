import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { motion } from 'motion/react';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import { useParams, useNavigate } from 'react-router';
import { usePurchaseOrder } from '../../api/hooks/usePurchaseOrder';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

function GoodsReceiptHeader() {
	const navigate = useNavigate();
	const routeParams = useParams();
	const { purchaseOrderId } = routeParams as { purchaseOrderId: string };
	const { data: purchaseOrder } = usePurchaseOrder(Number(purchaseOrderId));

	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />
			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<div className="flex flex-auto items-center gap-2">
					<Button
						variant="text"
						color="inherit"
						size="small"
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						onClick={() => navigate('/apps/purchases/orders')}
					>
						Back
					</Button>

					<motion.div
						className="flex min-w-0 flex-col"
						initial={{ x: -20 }}
						animate={{ x: 0, transition: { delay: 0.3 } }}
					>
						<Typography className="truncate text-lg font-semibold sm:text-2xl">
							{purchaseOrder
								? `Create GRN for PO: ${purchaseOrder.order_number}`
								: 'Create Goods Receipt'}
						</Typography>

						{purchaseOrder && (
							<Typography variant="caption" className="font-medium capitalize">
								Status: {purchaseOrder.status}
							</Typography>
						)}
					</motion.div>
				</div>
			</div>
		</div>
	);
}

export default GoodsReceiptHeader;
