import { useRef, useState } from 'react';
import {
	Alert,
	Button,
	CircularProgress,
	Collapse,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	IconButton,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { format } from 'date-fns/format';
import { usePurchaseOrder } from '../../api/hooks/usePurchaseOrder';
import { useSendPOEmail } from '../../api/hooks/useSendPOEmail';
import { PurchaseOrderItem } from '../../api/types';

interface POPrintPreviewDialogProps {
	poId: number | null;
	onClose: () => void;
}

export default function POPrintPreviewDialog({ poId, onClose }: POPrintPreviewDialogProps) {
	const open = poId !== null;
	const { data: po, isLoading } = usePurchaseOrder(poId ?? 0);
	const printRef = useRef<HTMLDivElement>(null);
	const [showEmailPanel, setShowEmailPanel] = useState(false);
	const [emailInput, setEmailInput] = useState('');
	const [emailStatus, setEmailStatus] = useState<'idle' | 'success' | 'error'>('idle');
	const { mutate: sendEmail, isPending: isSending } = useSendPOEmail();

	function handlePrint() {
		if (!printRef.current) return;

		const printContents = printRef.current.innerHTML;
		const orig = document.body.innerHTML;
		document.body.innerHTML = printContents;
		window.print();
		document.body.innerHTML = orig;
		window.location.reload();
	}

	function handleSendEmail() {
		if (!poId || !emailInput.trim()) return;

		const emails = emailInput
			.split(',')
			.map((e) => e.trim())
			.filter(Boolean);

		sendEmail(
			{ purchaseOrderId: poId, emails },
			{
				onSuccess: () => {
					setEmailStatus('success');
					setEmailInput('');
					setTimeout(() => {
						setEmailStatus('idle');
						setShowEmailPanel(false);
					}, 2500);
				},
				onError: () => setEmailStatus('error')
			}
		);
	}

	return (
		<Dialog
			open={open}
			onClose={onClose}
			maxWidth="md"
			fullWidth
			scroll="paper"
		>
			<DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
				<Typography variant="h6">{po ? `Purchase Order — ${po.order_number}` : 'Print Preview'}</Typography>
				<IconButton
					onClick={onClose}
					size="small"
				>
					<FuseSvgIcon size={18}>lucide:x</FuseSvgIcon>
				</IconButton>
			</DialogTitle>
			<Divider />
			<DialogContent>
				{isLoading && (
					<div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
						<CircularProgress />
					</div>
				)}
				{po && (
					<div ref={printRef}>
						{/* Header */}
						<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
							<div>
								<Typography
									variant="h5"
									fontWeight={700}
								>
									{po.company?.name}
								</Typography>
								<Typography
									variant="body2"
									color="text.secondary"
								>
									{po.company?.billing_address?.address_line1}
								</Typography>
							</div>
							<div style={{ textAlign: 'right' }}>
								<Typography variant="h6">PURCHASE ORDER</Typography>
								<Typography variant="body2">
									<strong>PO #:</strong> {po.order_number}
								</Typography>
								<Typography variant="body2">
									<strong>Date:</strong>{' '}
									{po.order_date ? format(new Date(po.order_date), 'dd-MM-yyyy') : '—'}
								</Typography>
								<Typography variant="body2">
									<strong>Status:</strong> {po.status?.toUpperCase()}
								</Typography>
							</div>
						</div>

						<Divider sx={{ my: 2 }} />

						{/* Addresses */}
						<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
							{po.billing_address_detail && (
								<div>
									<Typography
										variant="subtitle2"
										fontWeight={700}
									>
										Vendor
									</Typography>
									<Typography
										variant="body2"
										fontWeight={600}
									>
										{po.billing_address_detail.name}
									</Typography>
									<Typography variant="body2">{po.billing_address_detail.address_line1}</Typography>
									<Typography variant="body2">
										{po.billing_address_detail.city}, {po.billing_address_detail.state}
									</Typography>
									{po.billing_address_detail.gst_no && (
										<Typography variant="body2">
											<strong>GST:</strong> {po.billing_address_detail.gst_no}
										</Typography>
									)}
								</div>
							)}
							{po.shipping_address_detail && (
								<div>
									<Typography
										variant="subtitle2"
										fontWeight={700}
									>
										Ship To
									</Typography>
									<Typography
										variant="body2"
										fontWeight={600}
									>
										{po.shipping_address_detail.name}
									</Typography>
									<Typography variant="body2">{po.shipping_address_detail.address_line1}</Typography>
									<Typography variant="body2">
										{po.shipping_address_detail.city}, {po.shipping_address_detail.state}
									</Typography>
								</div>
							)}
						</div>

						<Divider sx={{ my: 2 }} />

						{/* Items table */}
						<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
							<thead>
								<tr style={{ backgroundColor: '#f3f4f6' }}>
									{['#', 'Product', 'Qty', 'Received Qty', 'Pending Qty', 'UOM', 'Rate', 'Amount'].map((h) => (
										<th
											key={h}
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign:
													h === '#' ||
														h === 'Qty' ||
														h === 'Received Qty' ||
														h === 'Pending Qty' ||
														h === 'Rate' ||
														h === 'Amount'
														? 'right'
														: 'left'
											}}
										>
											{h}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{po.items.map((item: PurchaseOrderItem, i: number) => (
									<tr key={i}>
										<td
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign: 'right'
											}}
										>
											{i + 1}
										</td>
										<td style={{ border: '1px solid #e5e7eb', padding: '6px 8px' }}>
											{item.product_detail?.name}
										</td>
										<td
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign: 'right'
											}}
										>
											{item.quantity}
										</td>
										<td
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign: 'right'
											}}
										>
											{item.received_quantity ?? '—'}
										</td>
										<td
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign: 'right'
											}}
										>
											{item.remaining_quantity ?? '—'}
										</td>
										<td style={{ border: '1px solid #e5e7eb', padding: '6px 8px' }}>
											{item.uom_detail?.name}
										</td>
										<td
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign: 'right'
											}}
										>
											{Number(item.rate).toFixed(2)}
										</td>
										<td
											style={{
												border: '1px solid #e5e7eb',
												padding: '6px 8px',
												textAlign: 'right'
											}}
										>
											{(Number(item.quantity) * Number(item.rate)).toFixed(2)}
										</td>
									</tr>
								))}
							</tbody>
						</table>

						{/* Total */}
						<div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
							<Typography
								variant="subtitle1"
								fontWeight={700}
							>
								Total: ₹
								{po.total_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) ?? '0.00'}
							</Typography>
						</div>

						{po.remarks && (
							<>
								<Divider sx={{ my: 2 }} />
								<Typography
									variant="subtitle2"
									fontWeight={700}
								>
									Remarks
								</Typography>
								<Typography variant="body2">{po.remarks}</Typography>
							</>
						)}
					</div>
				)}
			</DialogContent>
			<Divider />

			<Collapse in={showEmailPanel}>
				<div style={{ padding: '12px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
					<Typography variant="subtitle2">Send PO via Email</Typography>
					<div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
						<TextField
							size="small"
							fullWidth
							label="Recipient email(s)"
							placeholder="email1@example.com, email2@example.com"
							value={emailInput}
							onChange={(e) => {
								setEmailInput(e.target.value);
								setEmailStatus('idle');
							}}
							disabled={isSending}
						/>
						<Button
							variant="contained"
							onClick={handleSendEmail}
							disabled={isSending || !emailInput.trim()}
							startIcon={
								isSending ? (
									<CircularProgress size={14} />
								) : (
									<FuseSvgIcon size={16}>lucide:send</FuseSvgIcon>
								)
							}
						>
							Send
						</Button>
					</div>
					{emailStatus === 'success' && (
						<Alert
							severity="success"
							sx={{ py: 0 }}
						>
							Email sent successfully.
						</Alert>
					)}
					{emailStatus === 'error' && (
						<Alert
							severity="error"
							sx={{ py: 0 }}
						>
							Failed to send email. Please try again.
						</Alert>
					)}
				</div>
				<Divider />
			</Collapse>

			<DialogActions>
				<Button onClick={onClose}>Close</Button>
				<Button
					startIcon={<FuseSvgIcon size={16}>lucide:mail</FuseSvgIcon>}
					onClick={() => {
						setShowEmailPanel((v) => !v);
						setEmailStatus('idle');
					}}
					disabled={!po}
				>
					{showEmailPanel ? 'Cancel Email' : 'Send Email'}
				</Button>
				<Button
					variant="contained"
					startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}
					onClick={handlePrint}
					disabled={!po}
				>
					Print
				</Button>
			</DialogActions>
		</Dialog>
	);
}
