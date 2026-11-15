'use client';

import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { useConfirmGRN, useGRN } from '../../api/hooks/useGRNs';
import { Link, useParams } from 'react-router';
import FuseLoading from '@fuse/core/FuseLoading';
import { Button, Chip, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { parseApiError } from '@/utils/drfErrors';
import { useState } from 'react';
import { useAppPermission } from '@/contexts/PermissionProvider';

const statusColor = (status: string) => {
	switch (status) {
		case 'received':
			return 'success';
		case 'cancelled':
			return 'error';
		default:
			return 'default';
	}
};

function GoodsReceiptPrintView() {
    const { hasPermission } = useAppPermission();
    const canView = hasPermission(['perm:goods-receipts.view']);

	const routeParams = useParams();
	const { grnId } = routeParams as { grnId: string };
	const { data: grn, isLoading, isError } = useGRN(Number(grnId));
	const [remarks, setRemarks] = useState(grn?.remarks || '');
	const { mutate: confirmGRN } = useConfirmGRN();

	const handleConfirmGRN = async (data) => {
		confirmGRN(
			{ ...grn, status: 'received', remarks: remarks },
			{
				onSuccess: () => {
					enqueueSnackbar('Successfully Confirmed', {
						variant: 'success'
					});
				},
				onError: async (error: HTTPError) => {
					const { messages } = await parseApiError(error, 'Failed to confirm GRN.');
					messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
				}
			}
		);
	};

	if (isLoading) return <FuseLoading />;

	if (isError) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography
					color="text.secondary"
					variant="h5"
				>
					There is no such GRN!
				</Typography>

				<Button
					className="mt-6"
					component={Link}
					variant="outlined"
					to="/apps/purchases/goods-receipt"
					color="inherit"
				>
					Back to List
				</Button>
			</motion.div>
		);
	}

	const canApprove = grn.status === 'draft' && hasPermission(['perm:goods-receipts.approve']);
	const isApproved = grn.status === 'received';

	return (
		<div className="inline-block w-full overflow-auto p-6 text-left sm:p-10 print:p-0">
			<motion.div
				initial={{ opacity: 0, y: 200 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ bounceDamping: 0 }}
			>
				<Card className="mx-auto w-3xl rounded-xl p-8 shadow-sm print:w-auto print:rounded-none print:bg-transparent print:shadow-none">
					<CardContent>
						{/* HEADER */}
						<div className="flex items-start justify-between">
							<div className="grid grid-cols-2 gap-x-4 gap-y-1">
								<Typography
									className="text-4xl tracking-tight"
									color="text.secondary"
								>
									GOODS RECEIPT NOTE
								</Typography>
								<div className="flex items-center gap-3">
									<Typography className="text-4xl">{grn.grn_number}</Typography>
									<Chip
										label={grn.status.toUpperCase()}
										color={statusColor(grn.status)}
										size="small"
									/>
								</div>

								<Typography
									className="font-medium tracking-tight"
									color="text.secondary"
								>
									RECEIVED DATE
								</Typography>
								<Typography className="font-medium">
									{new Date(grn.received_date).toLocaleDateString()}
								</Typography>

								<Typography
									className="font-medium tracking-tight"
									color="text.secondary"
								>
									TOTAL ITEMS
								</Typography>
								<Typography className="font-medium">{grn.total_items}</Typography>
							</div>

							{/* COMPANY */}
							{/* <Box
								sx={(theme) => ({
									backgroundColor: theme.vars.palette.primary.dark,
									color: theme.palette.getContrastText(theme.palette.primary.dark)
								})}
								className="-mr-16 grid auto-cols-max grid-flow-col gap-x-8 rounded-l-2xl px-8 py-6"
							>
								<div className="w-24 place-self-center">
									<img
										className="w-24"
										src="/assets/images/logo/logo.svg"
										alt="logo"
									/>
								</div>

								<Box
									className="text-md border-l pl-10"
									sx={{
										borderColor: (theme) =>
											alpha(theme.palette.getContrastText(theme.palette.primary.dark), 0.25)
									}}
								>
									<Typography className="font-medium">Your Company</Typography>
									<Typography>Warehouse Operations</Typography>
									<Typography>support@company.com</Typography>
								</Box>
							</Box> */}
						</div>

						{/* SUPPLIER */}
						<div className="text-md mt-10">
							<Typography className="text-xl font-medium">Supplier</Typography>
							<Typography>{grn.supplier_detail.name}</Typography>
						</div>

						{/* PO DETAILS */}
						{grn.purchase_order_detail && (
							<div className="mt-8">
								<Typography className="text-xl font-medium">Purchase Order Details</Typography>
								<div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
									<Typography
										className="font-medium tracking-tight"
										color="text.secondary"
									>
										PO NUMBER
									</Typography>
									<Typography className="font-medium">
										{grn.purchase_order_detail.order_number}
									</Typography>

									<Typography
										className="font-medium tracking-tight"
										color="text.secondary"
									>
										PO STATUS
									</Typography>
									<Typography className="font-medium">
										{grn.purchase_order_detail.status.toUpperCase()}
									</Typography>
								</div>
							</div>
						)}

						{/* ITEMS */}
						<div className="mt-12 grid grid-cols-12 gap-x-1">
							<div className="text-secondary col-span-6 font-medium">PRODUCT</div>
							<div className="text-secondary col-span-3 text-right font-medium">UOM</div>
							<div className="text-secondary col-span-3 text-right font-medium">QTY RECEIVED</div>

							<div className="col-span-12 my-4 border-b" />

							{grn.items.map((item) => (
								<div
									key={item.id}
									className="col-span-12 grid grid-cols-12 gap-x-1"
								>
									<Typography className="col-span-6 text-lg font-medium">
										{item.product_detail.name}
									</Typography>
									<Typography className="col-span-3 self-center text-right">
										{item.uom_detail.name}
									</Typography>
									<Typography className="col-span-3 self-center text-right">
										{Number(item.quantity_received).toFixed(3)}
									</Typography>

									<div className="col-span-12 my-4 border-b" />
								</div>
							))}
						</div>

						{/* TOTALS */}
						<div className="mt-12 grid grid-cols-12">
							<Typography
								className="col-span-9 font-medium tracking-tight"
								color="text.secondary"
							>
								TOTAL QUANTITY RECEIVED
							</Typography>
							<Typography className="col-span-3 text-right text-lg font-medium">
								{grn.total_received}
							</Typography>
						</div>

						{/* REMARKS */}
						{grn.remarks && (
							<div className="mt-10">
								<Typography className="font-medium">Remarks</Typography>
								<Typography
									color="text.secondary"
									className="mt-2"
								>
									{grn.remarks}
								</Typography>
							</div>
						)}

						{/* REMARKS */}
						<div className="mt-14">
							<Typography className="font-medium">Remarks</Typography>
							<TextField
								fullWidth
								multiline
								minRows={3}
								value={remarks}
								onChange={(e) => setRemarks(e.target.value)}
								placeholder="Enter remarks"
								variant="outlined"
								size="small"
								className="mt-2 print:hidden"
							/>
						</div>
						{/* PRINT VIEW */}
						<div className="text-secondary mt-2 hidden min-h-[60px] rounded-md border p-4 text-sm print:block">
							{grn.remarks || '—'}
						</div>
						{/* APPROVAL INFO */}
						{isApproved && (
							<div className="text-secondary mt-10 text-sm">
								<Typography>Approved By: {grn.approved_by_name || 'Authorized User'}</Typography>
								<Typography>
									Approved On:{' '}
									{grn.approved_at
										? new Date(grn.approved_at).toLocaleDateString()
										: new Date(grn.received_date).toLocaleDateString()}
								</Typography>
							</div>
						)}

						{/* ACTIONS (NOT PRINTED) */}
						{grn.status == 'draft' && canApprove && (
							<div className="mt-10 flex justify-end gap-3 print:hidden">
								<Button
									variant="contained"
									color="primary"
									onClick={handleConfirmGRN}
								>
									Approve GRN
								</Button>
							</div>
						)}
					</CardContent>
				</Card>
			</motion.div>
		</div>
	);
}

export default GoodsReceiptPrintView;
