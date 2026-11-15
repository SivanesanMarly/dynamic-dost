'use client';

import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { Button, MenuItem, Select } from '@mui/material';
import { useParams } from 'react-router';
import FuseLoading from '@fuse/core/FuseLoading';
import { usePurchaseOrder } from '../../api/hooks/usePurchaseOrder';
import { PurchaseOrderItem } from '../../api/types';
import { useRef, useState } from 'react';
import POApprovalButtons from '../ui/POApprovalButtons';
import { format } from 'date-fns/format';
import { useSendPOEmail } from '../../api/hooks/useSendPOEmail';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { parseApiError } from '@/utils/drfErrors';
import { useAppPermission } from '@/contexts/PermissionProvider';

function PurchaseOrderPrintView() {
	const { hasPermission } = useAppPermission();
	const canView = hasPermission(['perm:purchases.view']);
	const canApprove = hasPermission(['perm:purchases.approve']);
	const canSendEmail = hasPermission(['perm:purchases.send_email']);

	const routeParams = useParams();
	const { purchaseOrderId } = routeParams as { purchaseOrderId: string };
	const { data: purchase_order, isLoading, isError } = usePurchaseOrder(Number(purchaseOrderId));
	const { mutate: sendEmail, isPending } = useSendPOEmail();
	const printRef = useRef<HTMLDivElement>(null);
	const [selectedTemplate, setSelectedTemplate] = useState<'po_email.html' | 'po_email_detailed.html'>(
		'po_email.html'
	);
	// console.log('selectedTemplate', selectedTemplate);
	const handlePrint = () => {
		if (!printRef.current) return;

		const printContents = printRef.current.innerHTML;
		const originalContents = document.body.innerHTML;

		document.body.innerHTML = printContents;
		window.print();
		document.body.innerHTML = originalContents;
		window.location.reload(); // refresh to restore React
	};
	const handleSendEmail = () => {
		const supplierEmails = purchase_order.supplier_detail?.contacts
			.map((contact) => contact.email)
			.filter((email) => !!email); // remove empty emails
		// console.log('supplierEmails', supplierEmails);
		sendEmail(
			{ purchaseOrderId: purchase_order.id, emails: supplierEmails, template: selectedTemplate },
			{
				onSuccess(data, variables, context) {
					enqueueSnackbar('Email Successfully Sent', { variant: 'success' });
				},
				onError: async (error: HTTPError) => {
					const { messages } = await parseApiError(error, 'Failed to send email.');
					messages.forEach((m) => enqueueSnackbar(m, { variant: 'error' }));
				}
			}
		);
	};

	if (isLoading) return <FuseLoading />;

	if (isError || !purchase_order) {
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
					There is no such Order!
				</Typography>
			</motion.div>
		);
	}

	return (
		<div className="inline-block w-full overflow-auto p-6 text-left sm:p-10 print:p-0">
			<motion.div
				initial={{ opacity: 0, y: 200 }}
				animate={{ opacity: 1, y: 0 }}
			>
				<Card className="mx-auto w-3xl rounded-xl p-8 shadow-sm print:w-auto print:rounded-none print:bg-transparent print:shadow-none">
					<CardContent ref={printRef}>
						{/* HEADER */}
						<div className="flex items-start">
							<div className="grid grid-rows-1 place-items-start gap-y-12">
								<div className="grid auto-cols-max grid-flow-col gap-x-8">
									<div className="w-24 place-self-center">
										<img
											className="w-24"
											src="/assets/images/logo/logo.svg"
											alt="lozgo"
										/>
									</div>
									{purchase_order?.company && (
										<div className="text-md border-l pl-10">
											<Typography className="text-lg font-semibold">Bill To</Typography>
											<Typography className="text-2xl font-bold">
												{purchase_order?.company?.name}
											</Typography>
											<Typography>
												{purchase_order?.company?.billing_address?.address_line1}
											</Typography>
											{purchase_order?.company?.billing_address?.address_line2 && (
												<Typography>
													{purchase_order?.company?.billing_address?.address_line2}
												</Typography>
											)}
											<Typography>
												{purchase_order?.company?.billing_address?.city},{' '}
												{purchase_order?.company?.billing_address?.state},{' '}
												{purchase_order?.company?.billing_address?.country} -{' '}
												{purchase_order?.company?.billing_address?.postal_code}
											</Typography>
											{purchase_order?.company?.billing_address?.gst_no && (
												<Typography className="font-bold">
													GST No: {purchase_order.company.billing_address.gst_no}
												</Typography>
											)}
										</div>
									)}
								</div>
							</div>
							<div className="ml-auto grid grid-cols-2 gap-x-4 gap-y-1">
								<Typography
									className="justify-self-end text-2xl tracking-tight"
									color="text.secondary"
								>
									PO:
								</Typography>
								<Typography className="text-2xl font-bold">
									{purchase_order.id}_
									{purchase_order.order_number ? purchase_order.order_number : '1'}
								</Typography>
								<Typography
									className="justify-self-end font-medium tracking-tight"
									color="text.secondary"
								>
									DATE
								</Typography>
								<Typography className="font-medium">
									{format(purchase_order.order_date, 'dd-MM-yyyy')}
								</Typography>
							</div>
						</div>
						<div className="mt-4 flex items-center justify-center">
							<Typography
								className="text-2xl tracking-tight"
								color="text.secondary"
							>
								PURCHASE ORDER
							</Typography>
						</div>

						{/* BILLING & SHIPPING */}
						<div className="mt-6 grid grid-cols-2 gap-6">
							{/* Billing Address */}
							{purchase_order?.billing_address_detail && (
								<div>
									<Typography className="text-lg font-semibold">Vendor</Typography>
									<Typography className="font-bold">
										{purchase_order?.billing_address_detail.name}
									</Typography>
									<Typography>{purchase_order?.billing_address_detail?.address_line1}</Typography>
									{purchase_order?.billing_address_detail?.address_line2 && (
										<Typography>{purchase_order?.billing_address_detail?.address_line2}</Typography>
									)}
									<Typography>
										{purchase_order.billing_address_detail.city},{' '}
										{purchase_order.billing_address_detail.state},{' '}
										{purchase_order.billing_address_detail.country} -{' '}
										{purchase_order.billing_address_detail.postal_code}
									</Typography>
									{purchase_order.billing_address_detail.gst_no && (
										<Typography className="font-bold">
											GST No: {purchase_order.billing_address_detail.gst_no}
										</Typography>
									)}
								</div>
							)}

							{/* Shipping Address */}
							{purchase_order.shipping_address_detail && (
								<div>
									<Typography className="text-lg font-semibold">Ship To</Typography>
									<Typography className="font-bold">
										{purchase_order.shipping_address_detail.name}
									</Typography>
									<Typography>{purchase_order.shipping_address_detail.address_line1}</Typography>
									{purchase_order.shipping_address_detail.address_line2 && (
										<Typography>{purchase_order.shipping_address_detail.address_line2}</Typography>
									)}
									<Typography>
										{purchase_order.shipping_address_detail.city},{' '}
										{purchase_order.shipping_address_detail.state},{' '}
										{purchase_order.shipping_address_detail.country} -{' '}
										{purchase_order.shipping_address_detail.postal_code}
									</Typography>
									{purchase_order.shipping_address_detail.gst_no && (
										<Typography className="font-bold">
											GST No: {purchase_order.shipping_address_detail.gst_no}
										</Typography>
									)}
								</div>
							)}
						</div>

						{/* ORDER DETAILS */}
						<div className="mt-6">
							<Typography>
								<strong>Status:</strong> {purchase_order.status}
							</Typography>
						</div>

						{/* ITEMS TABLE */}
						<div className="mt-6 overflow-x-auto">
							<table className="w-full border-collapse border text-sm">
								<thead>
									<tr className="bg-gray-200">
										<th className="border p-2 text-right">#</th>
										<th className="border p-2 text-left">Product</th>
										<th className="border p-2 text-right">Qty</th>
										<th className="border p-2 text-right">UOM</th>
										<th className="border p-2 text-right">Rate</th>
										<th className="border p-2 text-right">Amount</th>
									</tr>
								</thead>
								<tbody>
									{purchase_order.items.map((item: PurchaseOrderItem, index: number) => (
										<tr key={index}>
											<td className="border p-2 text-right">{index + 1}</td>
											<td className="border p-2">
												{item.product_detail?.name}
												{item.product_detail.latest_image ? (
													<a
														href={item.product_detail.latest_image.image}
														target="_blank"
														rel="noreferrer"
													>
														<img
															src={item.product_detail.latest_image.thumbnail}
															style={{ height: 64 }}
														/>
													</a>
												) : null}
											</td>
											<td className="border p-2 text-right">{item.quantity}</td>
											<td className="border p-2 text-right">{item.uom_detail?.name}</td>
											<td className="border p-2 text-right">{Number(item.rate).toFixed(2)}</td>
											<td className="border p-2 text-right">
												{Number(item.quantity * item.rate).toFixed(2)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>

						<div className="mt-6">
							{/* DELIVERY SCHEDULE SUMMARY */}
							<div className="mt-6">
								<Typography className="mb-2 text-lg font-semibold">Delivery Schedule</Typography>

								<div className="overflow-x-auto">
									<table className="w-full border text-sm">
										<thead>
											<tr className="bg-gray-200">
												<th className="border p-2 text-right">#</th>
												<th className="border p-2 text-left">Product</th>
												<th className="border p-2 text-left">Delivery Date</th>
												<th className="border p-2 text-right">Qty</th>
												<th className="border p-2 text-left">Remarks</th>
											</tr>
										</thead>

										<tbody>
											{purchase_order.items
												.flatMap((item, itemIndex) =>
													(item.delivery_schedules || []).map((sch, sIndex) => ({
														product: item.product_detail?.name,
														...sch
													}))
												)
												.map((row, index) => (
													<tr key={index}>
														<td className="border p-2 text-right">{index + 1}</td>
														<td className="border p-2">{row.product}</td>
														<td className="border p-2">
															{row.expected_date
																? format(new Date(row.expected_date), 'dd-MM-yyyy')
																: '—'}
														</td>
														<td className="border p-2 text-right">{row.quantity}</td>
														<td className="border p-2">{row.remarks || '—'}</td>
													</tr>
												))}

											{/* EMPTY STATE */}
											{purchase_order.items.every((item) => !item.delivery_schedules?.length) && (
												<tr>
													<td
														colSpan={5}
														className="p-4 text-center"
													>
														No delivery schedules available
													</td>
												</tr>
											)}
										</tbody>
									</table>
								</div>
							</div>
						</div>
						{/* REMARKS */}
						<div className="mt-6">
							<Typography className="font-medium">Remarks</Typography>
							<div className="text-secondary mt-2">{purchase_order.remarks || '—'}</div>
						</div>

						<div className="mt-16">
							<Typography className="font-medium">Terms and Conditions</Typography>
							<div className="mt-4 flex items-start">
								<img
									className="mt-2 w-9 shrink-0"
									src="/assets/images/logo/logo.svg"
									alt="logo"
								/>
								<Typography
									className="ml-6 text-sm"
									color="text.secondary"
								>
									In condimentum malesuada efficitur. Mauris volutpat placerat auctor. Ut ac congue
									dolor. Quisque scelerisque lacus sed feugiat fermentum. Cras aliquet facilisis
									pellentesque. Nunc hendrerit quam at leo commodo, a suscipit tellus dapibus. Etiam
									at felis volutpat est mollis lacinia. Mauris placerat sem sit amet velit mollis, in
									porttitor ex finibus. Proin eu nibh id libero tincidunt lacinia et eget.
								</Typography>
							</div>
						</div>

						{/* PRINT BUTTON */}
						{purchase_order.status === 'approved' && (
							<>
								<div className="mt-6 flex justify-end gap-2 print:hidden">
									<div className="mb-1">
										<Typography variant="subtitle1">Select Email Template:</Typography>
										<Select
											value={selectedTemplate as string}
											fullWidth
											onChange={(e) =>
												setSelectedTemplate(
													e.target.value as 'po_email.html' | 'po_email_detailed.html'
												)
											}
											size="small"
										>
											<MenuItem value="po_email.html">Simple Email</MenuItem>
											<MenuItem value="po_email_detailed.html">Detailed Email</MenuItem>
										</Select>
									</div>
								</div>
								<div className="mt-6 flex justify-end gap-2 print:hidden">
									{canView && (
										<Button
											variant="contained"
											onClick={handlePrint}
										>
											Print
										</Button>
									)}
									{canSendEmail && (
										<Button
											variant="contained"
											color="info"
											onClick={handleSendEmail}
											disabled={isPending}
											loading={isPending}
										>
											Send Email
										</Button>
									)}
								</div>
							</>
						)}
						{canApprove && (
							<POApprovalButtons
								poId={Number(purchaseOrderId)}
								status={purchase_order.status || 'draft'}
							/>
						)}
					</CardContent>
				</Card>
			</motion.div>
		</div>
	);
}

export default PurchaseOrderPrintView;
