'use client';

import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';

import { useSalesOrder } from '../../api/hooks/useSalesOrders';
import { useSalesOrderProformaInvoices } from 'src/app/(control-panel)/proforma-invoices/api/hooks/useProformaInvoices';
import { useCompany } from 'src/app/(control-panel)/companies/api/hooks/useCompany';
import { SalesOrder } from '../../api/types';
import { useNavigate } from 'react-router';
import { useAppPermission } from '@/contexts/PermissionProvider';

const PI_ACCENT = '#C17327';

const STATUS_COLORS: Record<string, 'default' | 'warning' | 'success' | 'info' | 'primary' | 'error'> = {
	draft: 'default',
	pending_approval: 'warning',
	approved: 'success',
	processing: 'info',
	dispatched: 'primary',
	completed: 'success',
	cancelled: 'error',
	rejected: 'error',
};

const PRIORITY_COLORS: Record<string, 'default' | 'info' | 'warning' | 'error'> = {
	low: 'default',
	normal: 'info',
	high: 'warning',
	urgent: 'error',
};

function SalesOrderDetailHeader({ order }: { order: SalesOrder }) {
	const navigate = useNavigate();
	const canCreatePO = ['approved', 'processing', 'dispatched'].includes(order.status || '');
	const { hasPermission } = useAppPermission();
	const canJobWork =
		['approved', 'processing'].includes(order.status || '') && hasPermission(['admin', 'perm:jobwork.order.create']);

	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />
			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<motion.div
					className="flex min-w-0 flex-col"
					initial={{ x: -20 }}
					animate={{ x: 0, transition: { delay: 0.2 } }}
				>
					<div className="flex items-center gap-2">
						<Typography className="truncate text-lg font-semibold sm:text-2xl">
							{order.order_number}
						</Typography>
						{order.status && (
							<Chip
								label={order.status_display || order.status}
								color={STATUS_COLORS[order.status] || 'default'}
								size="small"
							/>
						)}
						{order.priority && (
							<Chip
								label={order.priority_display || order.priority}
								color={PRIORITY_COLORS[order.priority] || 'default'}
								size="small"
								variant="outlined"
							/>
						)}
					</div>
					<Typography variant="caption" color="text.secondary" className="font-medium">
						{order.customer_name}
						{order.customer_po_ref ? ` — PO: ${order.customer_po_ref}` : ''}
					</Typography>
				</motion.div>

				<motion.div
					className="flex w-full flex-1 justify-end gap-2 flex-wrap"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.2 } }}
				>
					<Button variant="outlined" color="inherit" component={Link} to="/apps/sales-orders/list">
						Back
					</Button>
					<Button
						variant="outlined"
						color="inherit"
						component={NavLinkAdapter}
						to={`/apps/sales-orders/${order.id}/print`}
						startIcon={<FuseSvgIcon>lucide:printer</FuseSvgIcon>}
					>
						Print
					</Button>
					{canCreatePO && (
						<Button
							variant="outlined"
							color="primary"
							startIcon={<FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon>}
							onClick={() => navigate(`/apps/sales-orders/${order.id}/create-po`)}
						>
							Create PO
						</Button>
					)}
					{canJobWork && (
						<Button
							variant="contained"
							color="warning"
							startIcon={<FuseSvgIcon size={16}>lucide:hammer</FuseSvgIcon>}
							onClick={() => navigate(`/apps/jobwork/orders/new?salesOrder=${order.id}`)}
							sx={{ fontWeight: 700 }}
						>
							Allocate Job Work
						</Button>
					)}
					{order.status === 'draft' && (
						<Button
							variant="contained"
							color="secondary"
							component={NavLinkAdapter}
							to={`/apps/sales-orders/${order.id}`}
							startIcon={<FuseSvgIcon>lucide:pencil</FuseSvgIcon>}
						>
							Edit
						</Button>
					)}
				</motion.div>
			</div>

		</div>
	);
}

function ProformaInvoicesSection({ orderId }: { orderId: number }) {
	const navigate = useNavigate();
	const { data: pis = [], isLoading } = useSalesOrderProformaInvoices(orderId);

	const STATUS_COLORS: Record<string, 'default' | 'info' | 'error'> = {
		draft:     'default',
		sent:      'info',
		cancelled: 'error',
	};

	return (
		<Paper variant="outlined">
			<Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
				<Stack direction="row" alignItems="center" gap={1}>
					<Typography variant="subtitle1" fontWeight={700}>Proforma Invoices</Typography>
					{!isLoading && (
						<Chip label={pis.length} size="small" variant="outlined" />
					)}
				</Stack>
				<Button
					size="small"
					variant="outlined"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={() => navigate(`/apps/proforma-invoices/new?from_so=${orderId}`)}
				>
					New Proforma Invoice
				</Button>
			</Stack>
			<Divider />
			{pis.length === 0 && !isLoading ? (
				<Box sx={{ py: 3, textAlign: 'center' }}>
					<Typography variant="body2" color="text.secondary">
						No Proforma Invoices for this Sales Order
					</Typography>
				</Box>
			) : (
				<Table size="small">
					<TableHead>
						<TableRow sx={{ bgcolor: 'grey.50' }}>
							<TableCell sx={{ fontWeight: 600 }}>PI Number</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>PI Date</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
							<TableCell sx={{ fontWeight: 600 }} align="right">Grand Total</TableCell>
							<TableCell />
						</TableRow>
					</TableHead>
					<TableBody>
						{pis.map((pi) => (
							<TableRow key={pi.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/apps/proforma-invoices/${pi.id}/view`)}>
								<TableCell>
									<Typography variant="body2" fontWeight={600} sx={{ color: PI_ACCENT }}>
										{pi.pi_number}
									</Typography>
								</TableCell>
								<TableCell>
									<Typography variant="body2">{pi.pi_date}</Typography>
								</TableCell>
								<TableCell>
									<Chip
										label={pi.status_display || pi.status}
										color={STATUS_COLORS[pi.status || 'draft']}
										size="small"
									/>
								</TableCell>
								<TableCell align="right">
									<Typography variant="body2" className="font-mono">
										{Number(pi.grand_total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
								</TableCell>
								<TableCell>
									<Stack direction="row" justifyContent="flex-end">
										<Tooltip title="Print / Email">
											<IconButton size="small" onClick={(e) => { e.stopPropagation(); navigate(`/apps/proforma-invoices/${pi.id}/print`); }}>
												<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>
											</IconButton>
										</Tooltip>
									</Stack>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</Paper>
	);
}

function SalesOrderDetailContent({ order, companyName, companyAddress }: {
	order: SalesOrder;
	companyName?: string;
	companyAddress?: string;
}) {
	const items       = order.items || [];
	const taxDetails  = order.tax_details || [];
	const charges     = order.charges || [];
	const subTotal    = Number(order.total_amount || 0);
	const grandTotal  = Number(order.grand_total || subTotal);
	const orderDate = order.order_date
		? new Date(order.order_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
		: '—';
	const dueDate = order.delivery_date
		? new Date(order.delivery_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
		: '—';

	return (
		<div className="flex flex-col gap-6 p-4 sm:p-6">

			{/* ── Proforma Invoice Document ── */}
			<Paper variant="outlined" sx={{ overflow: 'hidden' }}>

				{/* Company + PI Title */}
				<Box sx={{ px: 3, pt: 3, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
					{/* Logo initial */}
					<Box
						sx={{
							width: 56,
							height: 56,
							borderRadius: '50%',
							bgcolor: PI_ACCENT,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
						}}
					>
						<Typography variant="h5" fontWeight={800} color="white">
							{companyName?.charAt(0) || 'C'}
						</Typography>
					</Box>

					{/* Company info */}
					<Box sx={{ textAlign: 'right' }}>
						<Typography variant="subtitle1" fontWeight={700} sx={{ color: PI_ACCENT }}>
							{companyName || 'Company'}
						</Typography>
						{companyAddress && (
							<Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'pre-line' }}>
								{companyAddress}
							</Typography>
						)}
					</Box>
				</Box>

				{/* PROFORMA INVOICE banner */}
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 3, py: 1.5 }}>
					<Divider sx={{ flex: 1 }} />
					<Typography
						variant="h6"
						fontWeight={800}
						letterSpacing={3}
						sx={{ color: PI_ACCENT, whiteSpace: 'nowrap' }}
					>
						PROFORMA INVOICE
					</Typography>
					<Divider sx={{ flex: 1 }} />
				</Box>

				{/* Bill To + Invoice Details */}
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
						gap: 3,
						px: 3,
						py: 2,
					}}
				>
					{/* Left — Bill To / Ship To */}
					<Box>
						<Typography
							variant="caption"
							fontWeight={700}
							color="text.secondary"
							sx={{ textTransform: 'uppercase', letterSpacing: 1 }}
						>
							Bill To
						</Typography>
						<Typography variant="body1" fontWeight={700} sx={{ color: PI_ACCENT, mt: 0.5 }}>
							{order.customer_name}
						</Typography>
						{order.customer_code && (
							<Typography variant="caption" color="text.secondary">
								{order.customer_code}
							</Typography>
						)}

						<Box sx={{ mt: 3 }}>
							<Typography
								variant="caption"
								fontWeight={700}
								color="text.secondary"
								sx={{ textTransform: 'uppercase', letterSpacing: 1 }}
							>
								Ship To
							</Typography>
							<Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
								{order.customer_name}
							</Typography>
						</Box>
					</Box>

					{/* Right — Invoice detail table */}
					<Box>
						<Table
							size="small"
							sx={{
								border: '1px solid',
								borderColor: 'divider',
								borderRadius: 1,
								overflow: 'hidden',
								'& td': { borderColor: 'divider' },
							}}
						>
							<TableBody>
								<TableRow>
									<TableCell sx={{ bgcolor: PI_ACCENT, color: 'white', fontWeight: 700, width: 140, py: 1 }}>
										Invoice #
									</TableCell>
									<TableCell sx={{ py: 1 }}>
										<Typography variant="body2" fontWeight={600}>{order.order_number}</Typography>
									</TableCell>
								</TableRow>
								<TableRow>
									<TableCell sx={{ bgcolor: PI_ACCENT, color: 'white', fontWeight: 700, py: 1 }}>
										Invoice Date
									</TableCell>
									<TableCell sx={{ py: 1 }}>
										<Typography variant="body2">{orderDate}</Typography>
									</TableCell>
								</TableRow>
								<TableRow>
									<TableCell sx={{ bgcolor: PI_ACCENT, color: 'white', fontWeight: 700, py: 1 }}>
										Terms
									</TableCell>
									<TableCell sx={{ py: 1 }}>
										<Typography variant="body2">
											{order.remarks_customer ? 'See Terms & Conditions' : 'Due on Receipt'}
										</Typography>
									</TableCell>
								</TableRow>
								<TableRow>
									<TableCell sx={{ bgcolor: PI_ACCENT, color: 'white', fontWeight: 700, py: 1 }}>
										Due Date
									</TableCell>
									<TableCell sx={{ py: 1 }}>
										<Typography variant="body2">{dueDate}</Typography>
									</TableCell>
								</TableRow>
							</TableBody>
						</Table>
					</Box>
				</Box>

				<Divider />

				{/* ── Items Table ── */}
				<div className="overflow-x-auto">
					<Table size="small">
						<TableHead>
							<TableRow sx={{ bgcolor: PI_ACCENT }}>
								<TableCell sx={{ color: 'white', fontWeight: 700 }}>#</TableCell>
								<TableCell sx={{ color: 'white', fontWeight: 700 }}>Item &amp; Description</TableCell>
								<TableCell sx={{ color: 'white', fontWeight: 700 }}>Variant</TableCell>
								<TableCell sx={{ color: 'white', fontWeight: 700 }} align="right">Qty</TableCell>
								<TableCell sx={{ color: 'white', fontWeight: 700 }}>UOM</TableCell>
								<TableCell sx={{ color: 'white', fontWeight: 700 }} align="right">Rate</TableCell>
								<TableCell sx={{ color: 'white', fontWeight: 700 }} align="right">Amount</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{items.map((item, idx) => (
								<TableRow key={item.id ?? idx} hover>
									<TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{idx + 1}</TableCell>
									<TableCell>
										<Typography variant="body2" fontWeight={600}>{item.item_name}</Typography>
										{item.item_code && (
											<Typography variant="caption" color="text.secondary">{item.item_code}</Typography>
										)}
									</TableCell>
									<TableCell>
										{item.item_variant_name
											? <Chip label={item.item_variant_name} size="small" variant="outlined" />
											: <Typography variant="body2" color="text.secondary">—</Typography>
										}
									</TableCell>
									<TableCell align="right">
										<Typography variant="body2" className="font-mono font-semibold">
											{Number(item.quantity).toLocaleString()}
										</Typography>
									</TableCell>
									<TableCell>
										<Typography variant="body2" color="text.secondary">{item.uom_code}</Typography>
									</TableCell>
									<TableCell align="right">
										<Typography variant="body2" className="font-mono">
											{Number(item.rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
										</Typography>
									</TableCell>
									<TableCell align="right">
										<Typography variant="body2" className="font-mono font-semibold">
											{Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
										</Typography>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>

				{/* ── Totals ── */}
				<Stack direction="row" justifyContent="flex-end" sx={{ px: 3, py: 2 }}>
					<Box sx={{ minWidth: 320 }}>
						<Stack direction="row" justifyContent="space-between" sx={{ py: 0.5 }}>
							<Typography variant="body2" color="text.secondary">Sub Total</Typography>
							<Typography variant="body2" className="font-mono">
								{subTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
							</Typography>
						</Stack>

						{taxDetails.map((t) => {
							const taxAmt = (subTotal * Number(t.rate)) / 100;
							return (
								<Stack key={t.id} direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
									<Typography variant="body2" color="text.secondary">
										{t.name} ({t.rate}%)
									</Typography>
									<Typography variant="body2" className="font-mono">
										{taxAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
								</Stack>
							);
						})}

						{charges.map((ch, ci) => {
							const r         = Number(ch.rate || 0);
							const amt       = ch.calculation_type === 'percentage' ? (subTotal * r) / 100 : r;
							const signedAmt = ch.charge_type === 'deduction' ? -amt : amt;
							return (
								<Stack key={ch.id ?? ci} direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
									<Typography variant="body2" color="text.secondary">
										{ch.name}
										{ch.calculation_type === 'percentage' ? ` (${ch.rate}%)` : ''}
									</Typography>
									<Typography
										variant="body2"
										className="font-mono"
										color={signedAmt < 0 ? 'error' : 'text.primary'}
									>
										{signedAmt < 0 ? '–' : ''}
										{Math.abs(signedAmt).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
								</Stack>
							);
						})}

						<Divider sx={{ my: 1 }} />
						<Box
							sx={{
								bgcolor: PI_ACCENT,
								color: 'white',
								borderRadius: 1,
								px: 2,
								py: 1,
								display: 'flex',
								justifyContent: 'space-between',
								mt: 1,
							}}
						>
							<Typography variant="subtitle2" fontWeight={700} color="inherit">Grand Total</Typography>
							<Typography variant="subtitle2" fontWeight={700} color="inherit" className="font-mono">
								{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
							</Typography>
						</Box>
					</Box>
				</Stack>

				{/* ── Terms & Conditions ── */}
				{(order.remarks_customer || order.remarks_sales_team) && (
					<>
						<Divider />
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, px: 3, py: 2 }}>
							{order.remarks_customer && (
								<Box>
									<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
										Thanks for your business.
									</Typography>
									<Typography
										variant="caption"
										fontWeight={700}
										color="text.secondary"
										sx={{ textTransform: 'uppercase', letterSpacing: 1, display: 'block', mb: 0.5 }}
									>
										Terms &amp; Conditions
									</Typography>
									<Typography variant="body2">{order.remarks_customer}</Typography>
								</Box>
							)}
							{order.remarks_sales_team && (
								<Box>
									<Typography
										variant="caption"
										fontWeight={700}
										color="text.secondary"
										sx={{ textTransform: 'uppercase', letterSpacing: 1, display: 'block', mb: 0.5 }}
									>
										Internal Notes
									</Typography>
									<Typography variant="body2" color="text.secondary">{order.remarks_sales_team}</Typography>
								</Box>
							)}
						</Box>
					</>
				)}
			</Paper>

			{/* ── Additional Details ── */}
			<Paper variant="outlined" sx={{ p: 2 }}>
				<Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1.5 }}>
					Additional Details
				</Typography>
				<div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
					<div>
						{order.customer_po_ref && (
							<div className="flex gap-2 py-1">
								<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Customer PO Ref</Typography>
								<Typography variant="body2" fontWeight={500}>{order.customer_po_ref}</Typography>
							</div>
						)}
						{order.sales_staff_name && (
							<div className="flex gap-2 py-1">
								<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Sales Staff</Typography>
								<Typography variant="body2" fontWeight={500}>
									{order.sales_staff_name}{order.sales_staff_designation ? ` — ${order.sales_staff_designation}` : ''}
								</Typography>
							</div>
						)}
						<div className="flex gap-2 py-1">
							<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Priority</Typography>
							<Chip
								label={order.priority_display || order.priority}
								color={PRIORITY_COLORS[order.priority || 'normal'] || 'default'}
								size="small"
							/>
						</div>
					</div>
					<div>
						<div className="flex gap-2 py-1">
							<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Created by</Typography>
							<Typography variant="body2" fontWeight={500}>{order.created_by_name || '—'}</Typography>
						</div>
						<div className="flex gap-2 py-1">
							<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Created at</Typography>
							<Typography variant="body2" fontWeight={500}>
								{order.created_at ? new Date(order.created_at).toLocaleString() : '—'}
							</Typography>
						</div>
					</div>
				</div>
			</Paper>

			{/* ── Approval / Rejection ── */}
			{/* ── Proforma Invoices ── */}
			{order.id && <ProformaInvoicesSection orderId={order.id} />}

			{(order.approved_by || order.rejected_by) && (
				<Paper variant="outlined" sx={{ p: 2 }}>
					<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
						{order.approved_by ? 'Approval' : 'Rejection'}
					</Typography>
					<div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
						{order.approved_by && (
							<>
								<div className="flex gap-2 py-1">
									<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Approved by</Typography>
									<Typography variant="body2" fontWeight={500}>{order.approved_by_name || '—'}</Typography>
								</div>
								<div className="flex gap-2 py-1">
									<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Approved at</Typography>
									<Typography variant="body2" fontWeight={500}>
										{order.approved_at ? new Date(order.approved_at).toLocaleString() : '—'}
									</Typography>
								</div>
								{order.approval_remarks && (
									<div className="col-span-2 mt-1">
										<Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Remarks</Typography>
										<Typography variant="body2">{order.approval_remarks}</Typography>
									</div>
								)}
							</>
						)}
						{order.rejected_by && (
							<>
								<div className="flex gap-2 py-1">
									<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Rejected by</Typography>
									<Typography variant="body2" fontWeight={500} color="error.main">{order.rejected_by_name || '—'}</Typography>
								</div>
								<div className="flex gap-2 py-1">
									<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>Rejected at</Typography>
									<Typography variant="body2" fontWeight={500}>
										{order.rejected_at ? new Date(order.rejected_at).toLocaleString() : '—'}
									</Typography>
								</div>
								{order.rejection_reason && (
									<div className="col-span-2 mt-1">
										<Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Reason</Typography>
										<Typography variant="body2" color="error.main">{order.rejection_reason}</Typography>
									</div>
								)}
							</>
						)}
					</div>
				</Paper>
			)}
		</div>
	);
}

function SalesOrderDetailView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { orderId } = routeParams as { orderId: string };

	const { data: order, isLoading, isError } = useSalesOrder(Number(orderId));
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);

	const companyAddress = company?.billing_address
		? [
				company.billing_address.address_line1,
				company.billing_address.address_line2,
				company.billing_address.city,
				company.billing_address.state,
				company.billing_address.postal_code,
				company.billing_address.country,
		  ]
				.filter(Boolean)
				.join(', ')
		: undefined;

	if (isLoading) return <FuseLoading />;

	if (isError || !order) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					Sales order not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/sales-orders/list" color="inherit">
					Back to Sales Orders
				</Button>
			</motion.div>
		);
	}

	return (
		<FusePageCarded
			header={<SalesOrderDetailHeader order={order} />}
			content={
				<SalesOrderDetailContent
					order={order}
					companyName={company?.name}
					companyAddress={companyAddress}
				/>
			}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}

export default SalesOrderDetailView;
