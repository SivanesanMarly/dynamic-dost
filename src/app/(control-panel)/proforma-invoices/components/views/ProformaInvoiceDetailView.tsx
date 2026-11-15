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
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { useNavigate } from 'react-router';

import { useProformaInvoice, useMarkPISent, useCancelPI, useMarkPICustomerApproved, useMarkPICustomerRejected } from '../../api/hooks/useProformaInvoices';
import { useCompany } from 'src/app/(control-panel)/companies/api/hooks/useCompany';
import { ProformaInvoice } from '../../api/types';

const PI_ACCENT = '#C17327';

const STATUS_COLORS: Record<string, 'default' | 'info' | 'success' | 'error'> = {
	draft:     'default',
	sent:      'info',
	cancelled: 'error',
};

const APPROVAL_COLORS: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	pending:  'warning',
	approved: 'success',
	rejected: 'error',
};

function PIDetailHeader({ pi }: { pi: ProformaInvoice }) {
	const navigate = useNavigate();
	const { mutate: markSent, isPending: isSending }   = useMarkPISent();
	const { mutate: cancel,   isPending: isCancelling } = useCancelPI();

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
							{pi.pi_number}
						</Typography>
						{pi.status && (
							<Chip
								label={pi.status_display || pi.status}
								color={STATUS_COLORS[pi.status] || 'default'}
								size="small"
							/>
						)}
						{pi.status === 'sent' && pi.customer_approval_status && (
							<Chip
								label={pi.customer_approval_status_display || pi.customer_approval_status}
								color={APPROVAL_COLORS[pi.customer_approval_status] || 'default'}
								size="small"
								variant="outlined"
							/>
						)}
					</div>
					<Typography variant="caption" color="text.secondary" className="font-medium">
						{pi.customer_name}
						{pi.sales_order_number ? ` — SO: ${pi.sales_order_number}` : ''}
					</Typography>
				</motion.div>

				<motion.div
					className="flex w-full flex-1 justify-end gap-2 flex-wrap"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.2 } }}
				>
					<Button variant="outlined" color="inherit" component={Link} to="/apps/proforma-invoices/list">
						Back
					</Button>

					{pi.status === 'draft' && (
						<>
							<Button
								variant="outlined"
								color="inherit"
								component={NavLinkAdapter}
								to={`/apps/proforma-invoices/${pi.id}`}
								startIcon={<FuseSvgIcon>lucide:pencil</FuseSvgIcon>}
							>
								Edit
							</Button>
							<Button
								variant="outlined"
								color="info"
								disabled={isSending}
								onClick={() =>
									markSent(pi.id!, {
										onSuccess: () => enqueueSnackbar('Marked as sent', { variant: 'success' }),
										onError: async (err) => {
											const d = await (err as HTTPError).response.json() as { detail?: string };
											enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
										},
									})
								}
								startIcon={<FuseSvgIcon>lucide:send</FuseSvgIcon>}
							>
								Mark Sent
							</Button>
						</>
					)}

					{(pi.status === 'draft' || pi.status === 'sent') && (
						<Button
							variant="outlined"
							color="error"
							disabled={isCancelling}
							onClick={() =>
								cancel(pi.id!, {
									onSuccess: () => enqueueSnackbar('Cancelled', { variant: 'success' }),
									onError: async (err) => {
										const d = await (err as HTTPError).response.json() as { detail?: string };
										enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
									},
								})
							}
							startIcon={<FuseSvgIcon>lucide:ban</FuseSvgIcon>}
						>
							Cancel
						</Button>
					)}

					{pi.customer_approval_status === 'approved' && (
						<Button
							variant="outlined"
							color="primary"
							startIcon={<FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon>}
							onClick={() => navigate(`/apps/proforma-invoices/${pi.id}/create-po`)}
						>
							Create PO
						</Button>
					)}

					<Button
						variant="outlined"
						color="inherit"
						component={NavLinkAdapter}
						to={`/apps/proforma-invoices/${pi.id}/print`}
						startIcon={<FuseSvgIcon>lucide:printer</FuseSvgIcon>}
					>
						Print / Email
					</Button>
				</motion.div>
			</div>
		</div>
	);
}

function PIDetailContent({ pi, companyName, companyAddress }: {
	pi: ProformaInvoice;
	companyName?: string;
	companyAddress?: string;
}) {
	const items      = pi.items || [];
	const taxDetails = pi.tax_details || [];
	const charges    = pi.charges || [];
	const subTotal   = Number(pi.total_amount || 0);
	const grandTotal = Number(pi.grand_total || subTotal);

	const piDate = pi.pi_date
		? new Date(pi.pi_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
		: '—';
	const validUntil = pi.valid_until
		? new Date(pi.valid_until).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
		: '—';

	const { mutate: approve, isPending: isApproving } = useMarkPICustomerApproved();
	const { mutate: reject,  isPending: isRejecting }  = useMarkPICustomerRejected();

	return (
		<div className="flex flex-col gap-6 p-4 sm:p-6">
			<Paper variant="outlined" sx={{ overflow: 'hidden' }}>

				{/* Company + PI Title */}
				<Box sx={{ px: 3, pt: 3, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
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
					<Typography variant="h6" fontWeight={800} letterSpacing={3} sx={{ color: PI_ACCENT, whiteSpace: 'nowrap' }}>
						PROFORMA INVOICE
					</Typography>
					<Divider sx={{ flex: 1 }} />
				</Box>

				{/* Bill To + Invoice Details */}
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, px: 3, py: 2 }}>
					<Box>
						<Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
							Bill To
						</Typography>
						<Typography variant="body1" fontWeight={700} sx={{ color: PI_ACCENT, mt: 0.5 }}>
							{pi.customer_name}
						</Typography>
						{pi.customer_code && (
							<Typography variant="caption" color="text.secondary">{pi.customer_code}</Typography>
						)}
						{pi.sales_order_number && (
							<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
								SO: {pi.sales_order_number}
							</Typography>
						)}
					</Box>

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
								{[
									{ label: 'PI Number',  value: pi.pi_number },
									{ label: 'PI Date',    value: piDate },
									{ label: 'Valid Until', value: validUntil },
									{ label: 'Status',     value: pi.status_display || pi.status || '—' },
								].map(({ label, value }) => (
									<TableRow key={label}>
										<TableCell sx={{ bgcolor: PI_ACCENT, color: 'white', fontWeight: 700, width: 130, py: 1 }}>
											{label}
										</TableCell>
										<TableCell sx={{ py: 1 }}>
											<Typography variant="body2">{value}</Typography>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</Box>
				</Box>

				{/* Items */}
				<Divider />
				<Table size="small">
					<TableHead>
						<TableRow sx={{ bgcolor: 'grey.100' }}>
							<TableCell sx={{ fontWeight: 700, pl: 3 }}>#</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Variant</TableCell>
							<TableCell sx={{ fontWeight: 700 }} align="right">Qty</TableCell>
							<TableCell sx={{ fontWeight: 700 }} align="right">UOM</TableCell>
							<TableCell sx={{ fontWeight: 700 }} align="right">Rate</TableCell>
							<TableCell sx={{ fontWeight: 700, pr: 3 }} align="right">Amount</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{items.map((item, idx) => (
							<TableRow key={item.id ?? idx} sx={{ bgcolor: idx % 2 === 0 ? 'white' : 'grey.50' }}>
								<TableCell sx={{ pl: 3, color: 'text.secondary', fontSize: 11 }}>{idx + 1}</TableCell>
								<TableCell>
									<Typography variant="body2" fontWeight={600}>{item.item_name}</Typography>
									{item.item_code && (
										<Typography variant="caption" color="text.secondary">{item.item_code}</Typography>
									)}
								</TableCell>
								<TableCell>
									<Typography variant="body2" color="text.secondary">
										{item.item_variant_name || '—'}
									</Typography>
								</TableCell>
								<TableCell align="right">
									<Typography variant="body2" className="font-mono" fontWeight={600}>
										{Number(item.quantity).toLocaleString()}
									</Typography>
								</TableCell>
								<TableCell align="right">
									<Typography variant="caption" color="text.secondary">{item.uom_code}</Typography>
								</TableCell>
								<TableCell align="right">
									<Typography variant="body2" className="font-mono">
										{Number(item.rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
								</TableCell>
								<TableCell align="right" sx={{ pr: 3 }}>
									<Typography variant="body2" className="font-mono" fontWeight={700}>
										{Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>

				{/* Totals */}
				<Divider />
				<Stack direction="row" justifyContent="flex-end" sx={{ px: 3, py: 2 }}>
					<Box sx={{ minWidth: 300 }}>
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
										{ch.name}{ch.calculation_type === 'percentage' ? ` (${ch.rate}%)` : ''}
									</Typography>
									<Typography variant="body2" className="font-mono" color={signedAmt < 0 ? 'error' : 'text.primary'}>
										{signedAmt < 0 ? '–' : ''}
										{Math.abs(signedAmt).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
								</Stack>
							);
						})}

						<Divider sx={{ my: 1 }} />
						<Stack direction="row" justifyContent="space-between" sx={{ py: 0.5 }}>
							<Typography variant="subtitle2" fontWeight={700}>Grand Total</Typography>
							<Typography variant="subtitle1" fontWeight={800} color="primary" className="font-mono">
								{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
							</Typography>
						</Stack>
					</Box>
				</Stack>

				{/* Terms & Conditions */}
				{pi.remarks_customer && (
					<>
						<Divider />
						<Box sx={{ px: 3, py: 2 }}>
							<Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
								Terms &amp; Conditions
							</Typography>
							<Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
								{pi.remarks_customer}
							</Typography>
						</Box>
					</>
				)}

				{/* Customer Approval Actions */}
				{pi.status === 'sent' && (
					<>
						<Divider />
						<Box sx={{ px: 3, py: 2 }}>
							<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
								Customer Approval
							</Typography>
							<Stack direction="row" gap={1.5} flexWrap="wrap" alignItems="center">
								<Chip
									label={pi.customer_approval_status_display || pi.customer_approval_status || 'Pending'}
									color={APPROVAL_COLORS[pi.customer_approval_status || 'pending'] || 'default'}
									size="small"
								/>
								{pi.customer_approval_status === 'pending' && (
									<>
										<Button
											size="small"
											variant="outlined"
											color="success"
											disabled={isApproving}
											onClick={() =>
												approve({ id: pi.id! }, {
													onSuccess: () => enqueueSnackbar('Marked as customer approved', { variant: 'success' }),
													onError: async (err) => {
														const d = await (err as HTTPError).response.json() as { detail?: string };
														enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
													},
												})
											}
											startIcon={<FuseSvgIcon size={14}>lucide:thumbs-up</FuseSvgIcon>}
										>
											Customer Approved
										</Button>
										<Button
											size="small"
											variant="outlined"
											color="error"
											disabled={isRejecting}
											onClick={() =>
												reject({ id: pi.id! }, {
													onSuccess: () => enqueueSnackbar('Marked as customer rejected', { variant: 'success' }),
													onError: async (err) => {
														const d = await (err as HTTPError).response.json() as { detail?: string };
														enqueueSnackbar(d.detail || 'Failed', { variant: 'error' });
													},
												})
											}
											startIcon={<FuseSvgIcon size={14}>lucide:thumbs-down</FuseSvgIcon>}
										>
											Customer Rejected
										</Button>
									</>
								)}
								{pi.customer_approval_notes && (
									<Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
										Note: {pi.customer_approval_notes}
									</Typography>
								)}
							</Stack>
						</Box>
					</>
				)}

				{/* Footer */}
				<Divider />
				<Box sx={{ px: 3, py: 1.5, display: 'flex', justifyContent: 'space-between', bgcolor: 'grey.50' }}>
					<Typography variant="caption" color="text.secondary">
						Created by {pi.created_by_name || '—'}
					</Typography>
					{pi.created_at && (
						<Typography variant="caption" color="text.secondary">
							{new Date(pi.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
						</Typography>
					)}
				</Box>
			</Paper>
		</div>
	);
}

function ProformaInvoiceDetailView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams<{ piId: string }>();
	const { piId } = routeParams;

	const { data: pi, isLoading, isError } = useProformaInvoice(Number(piId));
	const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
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

	if (isError || !pi) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					Proforma Invoice not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/proforma-invoices" color="inherit">
					Back to List
				</Button>
			</motion.div>
		);
	}

	return (
		<FusePageCarded
			header={<PIDetailHeader pi={pi} />}
			content={
				<PIDetailContent
					pi={pi}
					companyName={company?.name}
					companyAddress={companyAddress}
				/>
			}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}

export default ProformaInvoiceDetailView;
