'use client';
import FusePageSimple from '@fuse/core/FusePageSimple';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import {
	Alert,
	Avatar,
	Box,
	Button,
	Card,
	CardActionArea,
	CardContent,
	Chip,
	Skeleton,
	Tooltip,
	Typography
} from '@mui/material';
import { alpha, styled, SxProps, Theme } from '@mui/material/styles';
import { format, formatDistanceToNow, differenceInCalendarDays, parseISO } from 'date-fns';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { usePurchaseInvoices } from '@/app/(control-panel)/purchases/api/hooks/usePurchaseInvoices';
import { useGRNs } from '@/app/(control-panel)/purchases/api/hooks/useGRNs';
import { usePurchaseOrders } from '@/app/(control-panel)/purchases/api/hooks/usePurchaseOrders';
import { usePendingGRNSummary } from '@/app/(control-panel)/purchases/api/hooks/usePendingGRNSummary';
import { useUpcomingDeliverySchedules } from '@/app/(control-panel)/purchases/api/hooks/useUpcomingDeliverySchedules';
import { usePendingDeliverySchedules } from '@/app/(control-panel)/purchases/api/hooks/usePendingDeliverySchedules';
import { useApprovedPurchaseInvoices } from '@/app/(control-panel)/accounting/api/hooks/useApprovedPurchaseInvoices';
import { useSupplierOutstandingReport } from '@/app/(control-panel)/accounting/api/hooks/useSupplierOutstandingReport';
import { useInventoryDashboardSummary } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import { usePurchaseReturns } from '@/app/(control-panel)/purchases/api/hooks/usePurchaseReturns';
import { useDebitNotes } from '@/app/(control-panel)/purchases/api/hooks/useDebitNotes';
import { useDeliveryDashboardSummary, usePipelineSummary } from '@/app/(control-panel)/delivery/api/hooks/useDelivery';
import { usePurchaseInvoiceDashboardSummary } from '@/app/(control-panel)/purchases/api/hooks/usePurchaseInvoiceDashboardSummary';
import { useAutoPOSummary } from '@/app/(control-panel)/purchases/api/hooks/useAutoPOSummary';
import { useSalesOrderDashboardSummary } from '@/app/(control-panel)/sales-orders/api/hooks/useSalesOrderDashboardSummary';
import { useAppPermission } from '@/contexts/PermissionProvider';
import useUser from '@auth/useUser';
import StatusChip from 'src/components/StatusChip';
import LowStockPanel from '../LowStockPanel';
import {
	AreaChart,
	BarChart,
	ChartCard,
	Datum,
	DonutChart,
	HBarChart,
	RingGauge,
	StatRow
} from '../charts/Charts';
import '../../i18n';

/* ───────────────────────── Tokens ───────────────────────── */
/* Brand tokens (same as the sign-in page and sidebar) */
const BRAND = { navy: '#0B1F3A', blue: '#2563eb', indigo: '#4f46e5' };
const TRACK = 'rgba(148,163,184,0.22)';
const COLORS = { amber: '#f59e0b', cyan: '#22d3ee', green: '#10b981', red: '#ef4444', violet: '#8b5cf6', slate: '#94a3b8', blue: '#3b82f6' };
const RUPEE = '\u20B9';
const DOT = '\u00B7';
const inr = (n: number | string) => `${RUPEE}${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

/** Card surface used by the lists and panels */
const cardSx = {
	borderRadius: '18px',
	border: 1,
	borderColor: 'divider',
	backgroundImage: 'none',
	bgcolor: 'background.paper',
	boxShadow: (t: Theme) =>
		t.palette.mode === 'dark'
			? '0 1px 0 rgba(255,255,255,0.04) inset, 0 18px 40px -28px rgba(0,0,0,0.8)'
			: '0 1px 2px rgba(15,23,42,0.04), 0 14px 32px -24px rgba(15,23,42,0.28)'
} as const;

/**
 * Page background. One solid, theme-aware colour is painted on the page root and on the content
 * wrappers (solid colours never double up), so the page is always fully covered with no seams.
 * The soft colour glow at the top lives inside the scrolling content (see DashboardView).
 */
const pageBase = (t: Theme) => (t.palette.mode === 'dark' ? '#0a1222' : '#f3f5f9');

const Root = styled(FusePageSimple)(({ theme }) => ({
	backgroundColor: pageBase(theme),
	'& .FusePageSimple-header': { backgroundColor: 'transparent', border: 0 },
	'& .FusePageSimple-content, & .FusePageSimple-contentWrapper': {
		backgroundColor: pageBase(theme),
		paddingLeft: 0,
		paddingRight: 0
	},
	'& .container': { paddingLeft: '0 !important', paddingRight: '0 !important', maxWidth: '100% !important' },
	// In page-scroll mode the layout's outer container is the only scroller, so the inner areas must not scroll too
	'&.FusePageSimple-scroll-page .FusePageSimple-contentWrapper, &.FusePageSimple-scroll-page .FusePageSimple-content': {
		overflow: 'visible'
	}
}));

type CardColor = 'warning' | 'error' | 'primary' | 'success' | 'info' | 'secondary';

/* Shared grids: every card in a row has the same height, the odd last card fills the row on tablets */
const grid4: SxProps<Theme> = {
	display: 'grid',
	gap: 2.5,
	gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'repeat(2, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))' }
};
const grid3: SxProps<Theme> = {
	display: 'grid',
	gap: 2.5,
	alignItems: 'stretch',
	gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(2, minmax(0,1fr))', xl: 'repeat(3, minmax(0,1fr))' },
	'& > *:last-child:nth-of-type(odd)': { gridColumn: { xs: 'auto', md: '1 / -1', xl: 'auto' } }
};
const actionGrid: SxProps<Theme> = {
	display: 'grid',
	gap: 2,
	gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))', xl: 'repeat(4, minmax(0,1fr))' }
};

/* ───────────────────────── Layout helpers ───────────────────────── */
function IconTile({ icon, color, size = 36 }: { icon: string; color: CardColor | 'neutral'; size?: number }) {
	return (
		<Box
			sx={{
				width: size,
				height: size,
				borderRadius: '10px',
				flexShrink: 0,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				bgcolor: (t) => (color === 'neutral' ? alpha(BRAND.blue, 0.1) : alpha(t.palette[color].main, 0.12)),
				color: (t) => (color === 'neutral' ? BRAND.blue : t.palette[color].main)
			}}
		>
			<FuseSvgIcon size={Math.round(size * 0.5)}>{icon}</FuseSvgIcon>
		</Box>
	);
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
	return (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 0.5 }}>
			<Box sx={{ width: 4, height: 24, flexShrink: 0, borderRadius: 99, background: `linear-gradient(180deg, ${BRAND.blue}, ${BRAND.indigo})` }} />
			<Box sx={{ minWidth: 0 }}>
				<Typography variant="subtitle1" fontWeight={800} lineHeight={1.2} sx={{ letterSpacing: '-0.01em' }}>
					{title}
				</Typography>
				{subtitle && (
					<Typography variant="caption" color="text.secondary">
						{subtitle}
					</Typography>
				)}
			</Box>
		</Box>
	);
}

function SectionCard({
	icon,
	title,
	badge,
	action,
	color = 'neutral',
	children
}: {
	icon: string;
	title: string;
	badge?: React.ReactNode;
	action?: React.ReactNode;
	color?: CardColor | 'neutral';
	children: React.ReactNode;
}) {
	return (
		<Card sx={{ ...cardSx, minWidth: 0 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.5, py: 1.75, borderBottom: 1, borderColor: 'divider' }}>
				<IconTile icon={icon} color={color} size={32} />
				<Typography variant="subtitle2" fontWeight={700}>
					{title}
				</Typography>
				{badge}
				{action && <Box sx={{ ml: 'auto' }}>{action}</Box>}
			</Box>
			<Box sx={{ p: 2.5 }}>{children}</Box>
		</Card>
	);
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
	return (
		<Box sx={{ py: 3.5, textAlign: 'center' }}>
			<Box sx={{ display: 'inline-flex', p: 1.25, borderRadius: '50%', bgcolor: TRACK, color: 'text.disabled', mb: 1 }}>
				<FuseSvgIcon size={22}>{icon}</FuseSvgIcon>
			</Box>
			<Typography variant="body2" color="text.secondary">
				{text}
			</Typography>
		</Box>
	);
}

/** Makes a clickable box reachable by keyboard */
const clickableProps = (onClick?: () => void) =>
	onClick
		? {
				onClick,
				role: 'button' as const,
				tabIndex: 0,
				onKeyDown: (e: React.KeyboardEvent) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						onClick();
					}
				}
			}
		: {};

function KpiCard({
	label,
	value,
	icon,
	color,
	subtitle,
	onClick,
	isLoading
}: {
	label: string;
	value: string | number;
	icon: string;
	color: CardColor;
	subtitle?: string;
	onClick?: () => void;
	isLoading?: boolean;
}) {
	return (
		<Card
			{...clickableProps(onClick)}
			sx={{
				...cardSx,
				position: 'relative',
				overflow: 'hidden',
				height: '100%',
				minWidth: 0,
				cursor: onClick ? 'pointer' : 'default',
				backgroundImage: (t: Theme) => `linear-gradient(135deg, ${alpha(t.palette[color].main, 0.09)} 0%, transparent 55%)`,
				transition: 'transform 0.15s, box-shadow 0.2s, border-color 0.2s',
				'&:hover': onClick
					? { transform: 'translateY(-3px)', boxShadow: '0 14px 30px -14px rgba(15,23,42,0.35)', borderColor: (t: Theme) => alpha(t.palette[color].main, 0.5) }
					: {},
				'&:focus-visible': { outline: (t: Theme) => `2px solid ${t.palette[color].main}`, outlineOffset: 2 }
			}}
		>
			<Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, bgcolor: `${color}.main` }} />
			<CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.75 }}>
					<IconTile icon={icon} color={color} size={40} />
					<Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ flex: 1 }}>
						{label}
					</Typography>
					{onClick && <FuseSvgIcon size={16} className="text-slate-400">lucide:arrow-up-right</FuseSvgIcon>}
				</Box>
				{isLoading ? (
					<Skeleton width={110} height={38} />
				) : (
					<Typography variant="h4" fontWeight={800} lineHeight={1.1} sx={{ letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
						{value}
					</Typography>
				)}
				{subtitle && (
					<Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: 'block' }}>
						{subtitle}
					</Typography>
				)}
			</CardContent>
		</Card>
	);
}

function ActionCard({
	label,
	sublabel,
	detail,
	count,
	isLoading,
	icon,
	color,
	onClick
}: {
	label: string;
	sublabel: string;
	detail?: string;
	count: number | undefined;
	isLoading: boolean;
	icon: string;
	color: CardColor;
	onClick: () => void;
}) {
	const hasPending = !isLoading && (count ?? 0) > 0;
	const isDone = !isLoading && (count ?? 0) === 0;

	return (
		<Card
			sx={{
				...cardSx,
				position: 'relative',
				overflow: 'hidden',
				height: '100%',
				minWidth: 0,
				transition: 'box-shadow 0.2s, transform 0.15s, border-color 0.2s',
				borderColor: hasPending ? (t: Theme) => alpha(t.palette[color].main, 0.45) : 'divider',
				'&:hover': { boxShadow: '0 14px 30px -14px rgba(15,23,42,0.35)', transform: 'translateY(-2px)' }
			}}
		>
			{hasPending && <Box sx={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, bgcolor: `${color}.main` }} />}
			<CardActionArea onClick={onClick} sx={{ height: '100%', alignItems: 'stretch' }}>
				<CardContent sx={{ p: 2.25, height: '100%' }}>
					<Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
						{isDone ? (
							<Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: TRACK, color: 'text.disabled', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
								<FuseSvgIcon size={18}>lucide:circle-check-big</FuseSvgIcon>
							</Box>
						) : (
							<IconTile icon={icon} color={color} size={36} />
						)}
						<FuseSvgIcon size={16} className="ml-auto text-slate-400">lucide:arrow-up-right</FuseSvgIcon>
					</Box>
					<Typography variant="h4" fontWeight={800} lineHeight={1} color={isDone ? 'text.disabled' : `${color}.main`} sx={{ mb: 0.75, fontVariantNumeric: 'tabular-nums' }}>
						{isLoading ? <Skeleton width={36} height={34} /> : (count ?? 0)}
					</Typography>
					<Typography variant="body2" fontWeight={700} color={isDone ? 'text.disabled' : 'text.primary'} sx={{ lineHeight: 1.3, mb: 0.25 }}>
						{label}
					</Typography>
					<Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3, display: 'block' }}>
						{sublabel}
					</Typography>
					{detail && !isLoading && (
						<Typography variant="caption" fontWeight={700} color={isDone ? 'text.disabled' : `${color}.main`} sx={{ display: 'block', mt: 0.5 }}>
							{detail}
						</Typography>
					)}
				</CardContent>
			</CardActionArea>
		</Card>
	);
}

/** One delivery schedule line, used for overdue and upcoming lists */
function DeliveryRow({ sch, mode, onClick }: { sch: any; mode: 'overdue' | 'upcoming'; onClick: () => void }) {
	const date = parseISO(sch.expected_date);
	const days = mode === 'overdue' ? differenceInCalendarDays(new Date(), date) : differenceInCalendarDays(date, new Date());
	const tone: 'error' | 'warning' | null = mode === 'overdue' ? 'error' : days === 0 ? 'error' : days <= 3 ? 'warning' : null;
	const caption = mode === 'overdue' ? `${days}d late` : days === 0 ? 'Today' : days <= 3 ? `${days}d` : format(date, 'EEE');

	return (
		<Box
			{...clickableProps(onClick)}
			sx={{
				display: 'flex',
				alignItems: 'center',
				px: 2,
				py: 1.25,
				border: 1,
				borderColor: tone ? (t) => alpha(t.palette[tone].main, mode === 'overdue' ? 0.45 : 0.8) : 'divider',
				borderRadius: '12px',
				bgcolor: mode === 'overdue' ? (t) => alpha(t.palette.error.main, 0.06) : 'transparent',
				cursor: 'pointer',
				transition: 'background-color 0.15s',
				'&:hover': { bgcolor: mode === 'overdue' ? (t) => alpha(t.palette.error.main, 0.12) : 'action.hover' },
				'&:focus-visible': { outline: (t) => `2px solid ${t.palette.primary.main}`, outlineOffset: 2 }
			}}
		>
			<Box
				sx={{
					minWidth: 54,
					textAlign: 'center',
					borderRadius: '8px',
					px: 0.75,
					py: 0.5,
					mr: 1.5,
					flexShrink: 0,
					bgcolor: (t) => (mode === 'overdue' ? t.palette.error.main : tone ? alpha(t.palette[tone].main, 0.12) : TRACK)
				}}
			>
				<Typography
					variant="caption"
					fontWeight={800}
					display="block"
					lineHeight={1.1}
					sx={{ color: mode === 'overdue' ? '#fff' : tone ? `${tone}.main` : 'text.secondary' }}
				>
					{format(date, 'dd MMM')}
				</Typography>
				<Typography variant="caption" sx={{ fontSize: '0.6rem', color: mode === 'overdue' ? 'rgba(255,255,255,0.85)' : tone ? `${tone}.main` : 'text.disabled' }}>
					{caption}
				</Typography>
			</Box>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Typography variant="body2" fontWeight={700} noWrap>
					{sch.product_name}
				</Typography>
				<Typography variant="caption" color="text.secondary" noWrap display="block">
					{sch.po_number} &bull; {sch.supplier_name}
				</Typography>
			</Box>
			<Typography variant="body2" fontWeight={700} sx={{ ml: 1, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
				{Number(sch.quantity).toLocaleString()} {sch.uom_name}
			</Typography>
		</Box>
	);
}

function getGreeting(): string {
	const h = new Date().getHours();
	if (h < 12) return 'Good morning';
	if (h < 17) return 'Good afternoon';
	return 'Good evening';
}

/* ───────────────────────── Main dashboard ───────────────────────── */
function DashboardView() {
	// Desktop: the page container is fixed-height and only the content area scrolls (one scrollbar).
	// Phone: the whole page scrolls naturally.
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { hasPermission, userRole } = useAppPermission();
	const { data: user } = useUser();

	const canApprovePO = hasPermission(['perm:purchases.approve']);
	const canCreatePO = hasPermission(['perm:purchases.create']);
	const canVerifyInvoice = hasPermission(['perm:purchase-invoices.verify']);
	const canCreateInvoice = hasPermission(['perm:purchase-invoices.create']);
	const canApprovePayment = hasPermission(['perm:purchase-invoices.payment-approval']);
	const canRecordPayment = hasPermission(['perm:accounts.record-payment']);
	const canCreateGRN = hasPermission(['perm:goods-receipts.create']);
	const canViewGRN = hasPermission(['perm:goods-receipts.view']);

	/* -------- Data queries -------- */
	const { data: draftPOs, isLoading: loadingDraftPOs } = usePurchaseOrders(0, 1, { status: 'draft' });
	const { data: orderedPOs, isLoading: loadingOrderedPOs } = usePurchaseOrders(0, 1, { status: 'ordered' });
	const { data: draftInvoices, isLoading: loadingDraftInvoices } = usePurchaseInvoices({ status: 'draft', page: 0, page_size: 1 });
	const { data: pendingPayments, isLoading: loadingPendingPayments } = usePurchaseInvoices({ status: 'verified', payment_approval_status: 'pending', page: 0, page_size: 1 });
	const { data: outstandingPayments, isLoading: loadingOutstanding } = useApprovedPurchaseInvoices({ payment_approval_status: 'approved', unpaid_or_partial: true, page: 0, page_size: 1 });
	const { data: draftGRNs, isLoading: loadingGRNs } = useGRNs({ status: 'draft', page_size: 1 });
	const { data: pendingGRNSummary, isLoading: loadingGRNSummary } = usePendingGRNSummary();
	const { data: upcomingSchedules, isLoading: loadingSchedules } = useUpcomingDeliverySchedules(30);
	const { data: pendingDeliveries, isLoading: loadingPendingDeliveries } = usePendingDeliverySchedules();
	const { data: pendingDeliveryPOs, isLoading: loadingPendingDeliveryPOs } = usePurchaseOrders(0, 1, { status: 'approved', hasPendingQty: true });
	const { data: recentDraftPOs, isLoading: loadingRecentPOs } = usePurchaseOrders(0, 6, { status: 'draft' });
	const { data: invSummary, isLoading: loadingInvSummary, isError: errInvSummary } = useInventoryDashboardSummary();
	const { data: supplierOutstanding, isLoading: loadingSupplierOutstanding, isError: errSupplierOutstanding } = useSupplierOutstandingReport();
	const { data: draftReturns, isLoading: loadingDraftReturns } = usePurchaseReturns({ status: 'draft', page: 0, page_size: 1 });
	const { data: draftDebitNotes, isLoading: loadingDraftDebitNotes } = useDebitNotes({ status: 'draft', page: 0, page_size: 1 });
	const { data: deliverySummary, isLoading: loadingDeliverySummary, isError: errDeliverySummary } = useDeliveryDashboardSummary();
	const { data: pipelineSummary, isLoading: loadingPipelineSummary, isError: errPipelineSummary } = usePipelineSummary();
	const { data: purchaseInvoiceSummary, isLoading: loadingPurchaseInvoiceSummary, isError: errInvoiceSummary } = usePurchaseInvoiceDashboardSummary();
	const { data: salesOrderSummary, isLoading: loadingSalesOrderSummary, isError: errSalesOrderSummary } = useSalesOrderDashboardSummary();
	const { data: autoPOSummary, isLoading: loadingAutoPOSummary, isError: errAutoPOSummary } = useAutoPOSummary();

	const hasError = [errInvSummary, errSupplierOutstanding, errDeliverySummary, errPipelineSummary, errInvoiceSummary, errSalesOrderSummary, errAutoPOSummary].some(Boolean);

	/* -------- Action items -------- */
	const pendingQtyLabel =
		pendingGRNSummary && pendingGRNSummary.total_pending_qty > 0
			? `${pendingGRNSummary.total_pending_qty.toLocaleString()} units pending`
			: undefined;

	const actionItems = [
		{ key: 'approve-po', show: canApprovePO, label: 'POs to Approve', sublabel: 'Draft purchase orders awaiting your approval', icon: 'lucide:file-clock', color: 'warning' as CardColor, count: draftPOs?.count, isLoading: loadingDraftPOs, path: '/apps/purchases/orders?status=draft' },
		{ key: 'pending-delivery', show: canCreateGRN || canViewGRN, label: 'Pending Deliveries', sublabel: 'Approved POs with pending GRN quantity', icon: 'lucide:truck', color: 'error' as CardColor, count: pendingDeliveryPOs?.count, isLoading: loadingPendingDeliveryPOs, path: '/apps/purchases/orders?status=approved&has_pending_qty=true' },
		{ key: 'confirm-grn', show: canViewGRN, label: 'GRNs Pending', sublabel: 'Draft goods receipts needing confirmation', detail: loadingGRNSummary ? undefined : pendingQtyLabel, icon: 'lucide:package', color: 'info' as CardColor, count: draftGRNs?.count, isLoading: loadingGRNs, path: '/apps/purchases/goods-receipt?status=draft' },
		{ key: 'verify-invoice', show: canVerifyInvoice, label: 'Invoices to Verify', sublabel: 'Draft invoices awaiting your verification', icon: 'lucide:shield-check', color: 'info' as CardColor, count: draftInvoices?.count, isLoading: loadingDraftInvoices, path: '/apps/purchases/invoices?status=draft' },
		{ key: 'approve-payment', show: canApprovePayment, label: 'Payments to Approve', sublabel: 'Verified invoices pending payment approval', icon: 'lucide:check-circle', color: 'primary' as CardColor, count: pendingPayments?.count, isLoading: loadingPendingPayments, path: '/apps/purchases/invoices?status=verified&payment_approval_status=pending' },
		{ key: 'record-payment', show: canRecordPayment, label: 'Payments to Record', sublabel: 'Approved invoices with outstanding balance', icon: 'lucide:banknote', color: 'success' as CardColor, count: outstandingPayments?.count, isLoading: loadingOutstanding, path: '/apps/accounting/approved-purchase-invoices' },
		{ key: 'create-grn', show: canCreateGRN, label: 'GRNs to Create', sublabel: 'Ordered POs ready for goods receipt', detail: loadingGRNSummary ? undefined : pendingQtyLabel, icon: 'lucide:package-open', color: 'secondary' as CardColor, count: orderedPOs?.count, isLoading: loadingOrderedPOs || loadingGRNSummary, path: '/apps/purchases/orders?status=ordered' },
		{ key: 'confirm-return', show: canCreateGRN || canViewGRN, label: 'Returns to Confirm', sublabel: 'Draft purchase returns awaiting confirmation', icon: 'lucide:package-x', color: 'warning' as CardColor, count: draftReturns?.count, isLoading: loadingDraftReturns, path: '/apps/purchases/returns?status=draft' },
		{ key: 'approve-debit-note', show: canApprovePayment || canRecordPayment, label: 'Debit Notes to Approve', sublabel: 'Draft debit notes pending approval', icon: 'lucide:file-minus-2', color: 'secondary' as CardColor, count: draftDebitNotes?.count, isLoading: loadingDraftDebitNotes, path: '/apps/purchases/debit-notes?status=draft' }
	].filter((item) => item.show);

	/* -------- Derived values -------- */
	const totalPending = actionItems.reduce((sum, i) => sum + (i.count ?? 0), 0);
	const allLoading = actionItems.some((i) => i.isLoading);
	const allCaughtUp = !allLoading && totalPending === 0 && actionItems.length > 0;

	const roles = (Array.isArray(userRole) ? userRole : userRole ? [userRole] : []).filter((r) => r !== 'authenticated');
	const fullName = (user as any)?.full_name || (user as any)?.displayName || user?.email?.split('@')[0] || 'there';
	const firstName = fullName.split(' ')[0];
	const todayStr = format(new Date(), 'EEEE, MMMM d, yyyy');

	const quickActions = [
		{ key: 'new-po', show: canCreatePO, label: 'New Purchase Order', icon: 'lucide:plus', to: '/apps/purchases/orders/new', primary: true },
		{ key: 'new-invoice', show: canCreateInvoice, label: 'New Invoice', icon: 'lucide:file-text', to: '/apps/purchases/invoices/new', primary: false }
	].filter((a) => a.show);

	const recentPOs = recentDraftPOs?.results ?? [];
	const supplierCount = supplierOutstanding?.length ?? 0;
	const totalOutstanding = (supplierOutstanding ?? []).reduce((sum, s) => sum + Number(s.outstanding), 0);
	const totalInvoiceCount = purchaseInvoiceSummary?.total ?? 0;
	const paidCount = purchaseInvoiceSummary?.payment_status_counts.paid ?? 0;
	const unpaidCount = purchaseInvoiceSummary?.payment_status_counts.unpaid ?? 0;
	const stockValue = Number(invSummary?.stock_in_hand_value ?? 0);
	const oldStockValue = Number(invSummary?.old_stock_value ?? 0);
	const freshPct = stockValue > 0 ? Math.round((1 - oldStockValue / stockValue) * 100) : 0;
	const totalPendingDeliveries = pendingDeliveries?.length ?? 0;
	const pipelineTotal = (pipelineSummary?.pre_delivery.count ?? 0) + (pipelineSummary?.delivery.count ?? 0) + (pipelineSummary?.sales_invoice.count ?? 0);

	/* -------- Chart data -------- */
	const s = purchaseInvoiceSummary?.status_counts;
	const invoiceSlices: Datum[] = [
		{ label: 'Draft', value: s?.draft ?? 0, color: COLORS.amber },
		{ label: 'Verified', value: s?.verified ?? 0, color: COLORS.cyan },
		{ label: 'Approved', value: s?.approved ?? 0, color: COLORS.green },
		{ label: 'Rejected', value: s?.rejected ?? 0, color: COLORS.red },
		{ label: 'Cancelled', value: s?.cancelled ?? 0, color: COLORS.slate }
	];
	const soBars: Datum[] = [
		{ label: 'Pending', value: salesOrderSummary?.pending.count ?? 0, color: COLORS.amber },
		{ label: 'Approved', value: salesOrderSummary?.approved.count ?? 0, color: COLORS.green }
	];
	const autoPOBars: Datum[] = [
		{ label: 'Pending', value: autoPOSummary?.pending.po_count ?? 0, color: COLORS.amber },
		{ label: 'Approved', value: autoPOSummary?.approved.po_count ?? 0, color: COLORS.green }
	];
	const pipelineBars: Datum[] = [
		{ label: 'Pre-Delivery', value: pipelineSummary?.pre_delivery.count ?? 0, color: COLORS.amber },
		{ label: 'Delivery', value: pipelineSummary?.delivery.count ?? 0, color: COLORS.cyan },
		{ label: 'Invoices', value: pipelineSummary?.sales_invoice.count ?? 0, color: COLORS.green }
	];
	const boxSlices: Datum[] = [
		{ label: 'Open', value: deliverySummary?.packing.status_counts.open ?? 0, color: COLORS.amber },
		{ label: 'Packed', value: deliverySummary?.packing.status_counts.packed ?? 0, color: COLORS.cyan },
		{ label: 'Partial', value: deliverySummary?.packing.status_counts.partial_dispatch ?? 0, color: COLORS.violet }
	];
	const cdcBars: Datum[] = [
		{ label: 'Draft', value: deliverySummary?.cdc.draft ?? 0, color: COLORS.amber },
		{ label: 'Awaiting', value: deliverySummary?.cdc.confirmed_not_dispatched ?? 0, color: COLORS.cyan },
		{ label: 'Dispatched', value: Math.max((deliverySummary?.cdc.confirmed ?? 0) - (deliverySummary?.cdc.confirmed_not_dispatched ?? 0), 0), color: COLORS.green }
	];
	const transferBars: Datum[] = [
		{ label: 'Pending', value: invSummary?.transfers.pending ?? 0, color: COLORS.amber },
		{ label: 'Completed', value: invSummary?.transfers.completed ?? 0, color: COLORS.green },
		{ label: 'Cancelled', value: invSummary?.transfers.cancelled ?? 0, color: COLORS.slate }
	];
	const upcomingBuckets = (() => {
		const b = [0, 0, 0, 0, 0];
		(upcomingSchedules ?? []).forEach((sch) => {
			const d = differenceInCalendarDays(parseISO(sch.expected_date), new Date());
			if (d <= 3) b[0]++;
			else if (d <= 7) b[1]++;
			else if (d <= 14) b[2]++;
			else if (d <= 21) b[3]++;
			else b[4]++;
		});
		return b;
	})();

	const chartSkeleton = <Skeleton variant="rounded" height={170} />;
	const ringSkeleton = <Skeleton variant="circular" width={150} height={150} sx={{ alignSelf: 'center' }} />;

	return (
		<Root
			scroll={isPhone ? 'page' : 'content'}
			content={
				<Box sx={{ position: 'relative', isolation: 'isolate', minHeight: '100%', width: '100%' }}>
					{/* soft colour glow behind the top of the page; scrolls with the content */}
					<Box
						aria-hidden="true"
						sx={(t) => {
							const dark = t.palette.mode === 'dark';
							return {
								pointerEvents: 'none',
								position: 'absolute',
								top: 0,
								left: 0,
								right: 0,
								height: 480,
								zIndex: 0,
								background: `radial-gradient(720px 380px at 8% 0%, ${dark ? 'rgba(37,99,235,0.22)' : 'rgba(37,99,235,0.12)'}, transparent 70%), radial-gradient(680px 360px at 94% 0%, ${dark ? 'rgba(79,70,229,0.20)' : 'rgba(79,70,229,0.10)'}, transparent 70%)`,
								maskImage: 'linear-gradient(to bottom, #000 55%, transparent)',
								WebkitMaskImage: 'linear-gradient(to bottom, #000 55%, transparent)'
							};
						}}
					/>
					<Box sx={{ position: 'relative', zIndex: 1, px: { xs: 2, md: 3 }, py: { xs: 2, md: 3 }, display: 'flex', flexDirection: 'column', gap: 3, width: '100%', maxWidth: 1680, mx: 'auto', minWidth: 0 }}>
					{/* ── Hero ── */}
					<Box
						sx={{
							position: 'relative',
							overflow: 'hidden',
							borderRadius: '24px',
							color: '#fff',
							px: { xs: 2.5, md: 4 },
							py: { xs: 3, md: 3.5 },
							background: `linear-gradient(125deg, ${BRAND.navy} 0%, #112a52 58%, #1a2f7c 100%)`,
							border: '1px solid rgba(255,255,255,0.08)',
							boxShadow: '0 30px 60px -32px rgba(11,31,58,0.8)'
						}}
					>
						<Box aria-hidden="true" sx={{ pointerEvents: 'none', position: 'absolute', inset: 0, opacity: 0.07, backgroundImage: 'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
						<Box aria-hidden="true" sx={{ pointerEvents: 'none', position: 'absolute', top: -140, right: -100, width: 380, height: 380, borderRadius: '50%', bgcolor: 'rgba(59,130,246,0.32)', filter: 'blur(70px)' }} />
						<Box aria-hidden="true" sx={{ pointerEvents: 'none', position: 'absolute', bottom: -180, left: -80, width: 340, height: 340, borderRadius: '50%', bgcolor: 'rgba(99,102,241,0.26)', filter: 'blur(70px)' }} />

						<Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
							<Avatar sx={{ width: 60, height: 60, borderRadius: '18px', background: `linear-gradient(135deg, ${BRAND.blue} 0%, ${BRAND.indigo} 100%)`, boxShadow: '0 10px 22px -6px rgba(37,99,235,0.65)', fontWeight: 800, fontSize: '1.6rem', flexShrink: 0 }}>
								{firstName[0]?.toUpperCase() ?? 'U'}
							</Avatar>

							<Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
								<Typography variant="h5" fontWeight={800} sx={{ letterSpacing: '-0.02em' }} noWrap>
									{getGreeting()}, {firstName}!
								</Typography>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75, flexWrap: 'wrap' }}>
									<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.68)' }}>
										{todayStr}
									</Typography>
									{roles.map((r) => (
										<Chip key={r} label={r} size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600, textTransform: 'capitalize', color: '#bfdbfe', bgcolor: 'rgba(96,165,250,0.16)', border: '1px solid rgba(96,165,250,0.35)' }} />
									))}
								</Box>
								<Typography variant="body2" sx={{ mt: 1.25, color: 'rgba(255,255,255,0.74)' }}>
									{allLoading
										? 'Checking your workspace\u2026'
										: totalPending > 0
											? `You have ${totalPending} item${totalPending !== 1 ? 's' : ''} waiting for your action.`
											: 'Everything is up to date. Nothing needs your attention.'}
								</Typography>
							</Box>

							<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
								{totalPending > 0 && (
									<Tooltip title={`You have ${totalPending} pending action${totalPending !== 1 ? 's' : ''}`} placement="left">
										<Chip icon={<FuseSvgIcon size={14} className="text-red-200">lucide:bell</FuseSvgIcon>} label={`${totalPending} pending`} sx={{ fontWeight: 700, color: '#fecaca', bgcolor: 'rgba(239,68,68,0.18)', border: '1px solid rgba(248,113,113,0.4)' }} />
									</Tooltip>
								)}
								{quickActions.map((a) => (
									<Button
										key={a.key}
										component={NavLinkAdapter}
										to={a.to}
										disableElevation
										startIcon={<FuseSvgIcon size={16}>{a.icon}</FuseSvgIcon>}
										sx={{
											textTransform: 'none',
											fontWeight: 600,
											borderRadius: '10px',
											px: 2,
											height: 40,
											...(a.primary
												? { bgcolor: '#fff', color: BRAND.navy, '&:hover': { bgcolor: '#e2e8f0' } }
												: { color: '#fff', border: '1px solid rgba(255,255,255,0.35)', '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } })
										}}
									>
										{a.label}
									</Button>
								))}
							</Box>
						</Box>
					</Box>

					{hasError && (
						<Alert
							severity="warning"
							sx={{ borderRadius: '12px' }}
							action={
								<Button color="inherit" size="small" sx={{ fontWeight: 700 }} onClick={() => queryClient.invalidateQueries()}>
									Retry
								</Button>
							}
						>
							Some dashboard data could not be loaded. The numbers below may be incomplete.
						</Alert>
					)}

					{/* ── KPI tiles ── */}
					<Box sx={grid4}>
						<KpiCard label="Purchase Invoices" value={totalInvoiceCount.toLocaleString()} icon="lucide:file-text" color="primary" subtitle={`${paidCount} paid ${DOT} ${unpaidCount} unpaid`} onClick={() => navigate('/apps/purchases/invoices')} isLoading={loadingPurchaseInvoiceSummary} />
						<KpiCard label="Stock Value" value={inr(stockValue)} icon="lucide:package-check" color="success" subtitle={`${(invSummary?.stock_item_count ?? 0).toLocaleString()} items in hand`} onClick={() => navigate('/apps/inventory/reports/wh-stock')} isLoading={loadingInvSummary} />
						<KpiCard label="Supplier Outstanding" value={inr(totalOutstanding)} icon="lucide:indian-rupee" color={totalOutstanding > 0 ? 'error' : 'success'} subtitle={`Across ${supplierCount} supplier${supplierCount !== 1 ? 's' : ''}`} onClick={() => navigate('/apps/accounting/supplier-outstanding-report')} isLoading={loadingSupplierOutstanding} />
						<KpiCard label="Pending Deliveries" value={totalPendingDeliveries.toLocaleString()} icon="lucide:truck" color="warning" subtitle={`${upcomingSchedules?.length ?? 0} scheduled in next 30 days`} onClick={() => navigate('/apps/purchases/orders?status=approved&has_pending_qty=true')} isLoading={loadingPendingDeliveries} />
					</Box>

					{/* ── Action items ── */}
					{actionItems.length > 0 ? (
						<SectionCard icon="lucide:zap" color="warning" title="My Action Items" badge={totalPending > 0 && <Chip label={totalPending} color="error" size="small" sx={{ height: 20, fontWeight: 700 }} />}>
							{allCaughtUp ? (
								<Alert icon={<FuseSvgIcon size={20}>lucide:circle-check-big</FuseSvgIcon>} severity="success" sx={{ borderRadius: '12px' }}>
									<Typography variant="body2" fontWeight={600}>You&apos;re all caught up!</Typography>
									<Typography variant="caption" color="text.secondary">No pending actions require your attention right now.</Typography>
								</Alert>
							) : (
								<Box sx={actionGrid}>
									{actionItems.map((item) => (
										<ActionCard key={item.key} label={item.label} sublabel={item.sublabel} detail={(item as any).detail} count={item.count} isLoading={item.isLoading} icon={item.icon} color={item.color} onClick={() => navigate(item.path)} />
									))}
								</Box>
							)}
						</SectionCard>
					) : (
						<Alert severity="info" icon={<FuseSvgIcon size={20}>lucide:info</FuseSvgIcon>} sx={{ borderRadius: '12px' }}>
							<Typography variant="body2">Welcome to the dashboard. Use the navigation menu to access your modules.</Typography>
						</Alert>
					)}

					{/* ── Analytics ── */}
					<SectionHeading title="Business overview" subtitle="Hover any bar, slice or point for exact values" />

					{/* Row 1: purchasing and sales */}
					<Box sx={grid3}>
						<ChartCard
							icon="lucide:pie-chart"
							title="Invoice Status"
							accent={BRAND.blue}
							headline={totalInvoiceCount.toLocaleString()}
							headlineLabel="purchase invoices"
							onView={() => navigate('/apps/purchases/invoices')}
							footer={
								<>
									<StatRow label="Paid" color="success.main" value={paidCount.toLocaleString()} />
									<StatRow label="Unpaid" color="error.main" value={unpaidCount.toLocaleString()} />
								</>
							}
						>
							{loadingPurchaseInvoiceSummary ? ringSkeleton : <DonutChart slices={invoiceSlices} centerValue={totalInvoiceCount} centerLabel="invoices" />}
						</ChartCard>

						<ChartCard
							icon="lucide:clipboard-list"
							title="Sales Orders"
							accent={COLORS.green}
							headline={((salesOrderSummary?.pending.count ?? 0) + (salesOrderSummary?.approved.count ?? 0)).toLocaleString()}
							headlineLabel="open orders"
							onView={() => navigate('/apps/sales-orders/list')}
							footer={
								<>
									<StatRow label="Pending value" value={inr(salesOrderSummary?.pending.total_value ?? 0)} />
									<StatRow label="Approved value" color="success.main" value={inr(salesOrderSummary?.approved.total_value ?? 0)} />
								</>
							}
						>
							{loadingSalesOrderSummary ? chartSkeleton : <BarChart data={soBars} />}
						</ChartCard>

						<ChartCard
							icon="lucide:bot"
							title="Auto Purchase Orders"
							accent={COLORS.violet}
							headline={((autoPOSummary?.pending.po_count ?? 0) + (autoPOSummary?.approved.po_count ?? 0)).toLocaleString()}
							headlineLabel="auto-generated POs"
							onView={() => navigate('/apps/purchases/orders?source=sales_order')}
							footer={
								<>
									<StatRow label="Pending value" value={inr(autoPOSummary?.pending.total_value ?? 0)} />
									<StatRow label="Approved value" color="success.main" value={inr(autoPOSummary?.approved.total_value ?? 0)} />
								</>
							}
						>
							{loadingAutoPOSummary ? chartSkeleton : <BarChart data={autoPOBars} />}
						</ChartCard>
					</Box>

					{/* Row 2: delivery */}
					<Box sx={grid3}>
						<ChartCard icon="lucide:route" title="Sales Pipeline" accent="#06b6d4" headline={pipelineTotal.toLocaleString()} headlineLabel="challans & invoices" onView={() => navigate('/apps/delivery/pre-delivery')}>
							{loadingPipelineSummary ? chartSkeleton : <HBarChart data={pipelineBars} />}
						</ChartCard>

						<ChartCard icon="lucide:box" title="Packed Boxes" accent={COLORS.amber} headline={(deliverySummary?.packing.packed_box_count ?? 0).toLocaleString()} headlineLabel="active boxes" onView={() => navigate('/apps/delivery/packing-boxes')}>
							{loadingDeliverySummary ? ringSkeleton : <DonutChart slices={boxSlices} size={150} thickness={18} centerValue={deliverySummary?.packing.packed_box_count ?? 0} centerLabel="boxes" />}
						</ChartCard>

						<ChartCard icon="lucide:truck" title="Delivery Challans" accent={COLORS.green} headline={cdcBars.reduce((a, b) => a + b.value, 0).toLocaleString()} headlineLabel="customer challans" onView={() => navigate('/apps/delivery/customer-dc')}>
							{loadingDeliverySummary ? chartSkeleton : <BarChart data={cdcBars} />}
						</ChartCard>
					</Box>

					{/* Row 3: inventory and schedule */}
					<Box sx={grid3}>
						<ChartCard
							icon="lucide:warehouse"
							title="Inventory Health"
							accent={COLORS.green}
							headline={inr(stockValue)}
							headlineLabel="stock in hand"
							onView={() => navigate('/apps/inventory/reports/wh-stock')}
							footer={
								<>
									<StatRow label="Warehouse" value={`${Number(invSummary?.warehouse_stock_qty ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} qty`} />
									<StatRow label="Departments" value={`${Number(invSummary?.department_stock_qty ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} qty`} />
								</>
							}
						>
							{loadingInvSummary ? (
								ringSkeleton
							) : (
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, flexWrap: 'wrap' }}>
									<RingGauge value={freshPct} color={COLORS.green} size={150} thickness={16} centerValue={`${freshPct}%`} centerLabel="fresh" />
									<Box sx={{ flex: '1 1 120px', minWidth: 120 }}>
										<Typography variant="caption" color="text.secondary">
											Old stock (&gt;100 days)
										</Typography>
										<Typography variant="h6" fontWeight={800} sx={{ color: 'warning.main', fontVariantNumeric: 'tabular-nums' }}>
											{inr(oldStockValue)}
										</Typography>
										<Typography variant="caption" color="text.secondary">
											{(invSummary?.old_stock_item_count ?? 0).toLocaleString()} items
										</Typography>
									</Box>
								</Box>
							)}
						</ChartCard>

						<ChartCard icon="lucide:arrow-left-right" title="Stock Transfers" accent={BRAND.indigo} headline={(invSummary?.transfers.total ?? 0).toLocaleString()} headlineLabel="transfers" onView={() => navigate('/apps/inventory/transfers')}>
							{loadingInvSummary ? chartSkeleton : <HBarChart data={transferBars} />}
						</ChartCard>

						<ChartCard
							icon="lucide:calendar-clock"
							title="Upcoming Deliveries (30d)"
							accent={BRAND.blue}
							headline={(upcomingSchedules?.length ?? 0).toLocaleString()}
							headlineLabel="scheduled"
							onView={() => navigate('/apps/purchases/orders')}
							footer={<StatRow label="Overdue schedules" color={totalPendingDeliveries > 0 ? 'error.main' : 'success.main'} value={totalPendingDeliveries.toLocaleString()} />}
						>
							{loadingSchedules ? chartSkeleton : <AreaChart points={upcomingBuckets} labels={['0\u20133d', '4\u20137d', '8\u201314d', '15\u201321d', '22\u201330d']} color={BRAND.blue} />}
						</ChartCard>
					</Box>

					{/* ── Operations ── */}
					<SectionHeading title="Operations" subtitle="Stock to reorder and deliveries to follow up" />

					{/* Low stock */}
					<Card sx={{ ...cardSx, minWidth: 0 }}>
						<Box sx={{ p: 2.5 }}>
							<LowStockPanel />
						</Box>
					</Card>

					{/* Recent draft POs */}
					{canApprovePO && (
						<SectionCard
							icon="lucide:clock"
							title="Recent Draft Purchase Orders"
							action={
								<Button size="small" sx={{ textTransform: 'none', fontWeight: 600 }} endIcon={<FuseSvgIcon size={14}>lucide:arrow-right</FuseSvgIcon>} onClick={() => navigate('/apps/purchases/orders')}>
									View all
								</Button>
							}
						>
							{loadingRecentPOs ? (
								[...Array(3)].map((_, i) => <Skeleton key={i} height={60} variant="rounded" sx={{ mb: 1 }} />)
							) : recentPOs.length === 0 ? (
								<EmptyState icon="lucide:inbox" text="No draft purchase orders." />
							) : (
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
									{recentPOs.map((po) => (
										<Box
											key={po.id}
											{...clickableProps(() => navigate(`/apps/purchases/orders/${po.id}`))}
											sx={{
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'space-between',
												gap: 1.5,
												px: 2,
												py: 1.5,
												border: 1,
												borderColor: 'divider',
												borderRadius: '12px',
												cursor: 'pointer',
												transition: 'background-color 0.15s, border-color 0.15s',
												'&:hover': { bgcolor: 'action.hover', borderColor: BRAND.blue },
												'&:focus-visible': { outline: `2px solid ${BRAND.blue}`, outlineOffset: 2 }
											}}
										>
											<Box sx={{ minWidth: 0 }}>
												<Typography variant="body2" fontWeight={700} noWrap>{po.order_number}</Typography>
												<Typography variant="caption" color="text.secondary" noWrap display="block">
													{po.supplier_detail?.name}
													{po.order_date && <> &bull; {formatDistanceToNow(new Date(po.order_date), { addSuffix: true })}</>}
												</Typography>
											</Box>
											<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
												<Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
													{po.total_amount != null ? po.total_amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) : '\u2014'}
												</Typography>
												<StatusChip status="draft" size="small" />
											</Box>
										</Box>
									))}
								</Box>
							)}
						</SectionCard>
					)}

					{/* Overdue + upcoming deliveries */}
					{(canCreateGRN || canViewGRN) && (
						<Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0,1fr)', xl: 'repeat(2, minmax(0,1fr))' }, alignItems: 'start' }}>
							<SectionCard icon="lucide:truck" color="error" title="Pending Deliveries (Overdue)" badge={!loadingPendingDeliveries && totalPendingDeliveries > 0 && <Chip label={totalPendingDeliveries} size="small" color="error" sx={{ height: 20, fontWeight: 700 }} />}>
								{loadingPendingDeliveries ? (
									[...Array(3)].map((_, i) => <Skeleton key={i} height={52} variant="rounded" sx={{ mb: 1 }} />)
								) : !pendingDeliveries || pendingDeliveries.length === 0 ? (
									<EmptyState icon="lucide:package-check" text="No overdue deliveries. All schedules are on track." />
								) : (
									<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
										{pendingDeliveries.map((sch) => (
											<DeliveryRow key={sch.id} sch={sch} mode="overdue" onClick={() => navigate(`/apps/purchases/orders/${sch.po_id}`)} />
										))}
									</Box>
								)}
							</SectionCard>

							<SectionCard icon="lucide:calendar-clock" color="primary" title="Upcoming Deliveries (next 30 days)" badge={!loadingSchedules && (upcomingSchedules?.length ?? 0) > 0 && <Chip label={upcomingSchedules?.length} size="small" color="primary" sx={{ height: 20, fontWeight: 700 }} />}>
								{loadingSchedules ? (
									[...Array(3)].map((_, i) => <Skeleton key={i} height={52} variant="rounded" sx={{ mb: 1 }} />)
								) : !upcomingSchedules || upcomingSchedules.length === 0 ? (
									<EmptyState icon="lucide:calendar-check" text="No scheduled deliveries in the next 30 days." />
								) : (
									<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
										{upcomingSchedules.map((sch) => (
											<DeliveryRow key={sch.id} sch={sch} mode="upcoming" onClick={() => navigate(`/apps/purchases/orders/${sch.po_id}`)} />
										))}
									</Box>
								)}
							</SectionCard>
						</Box>
					)}

					{/* Payment alerts */}
					{canApprovePayment && !canApprovePO && (
						<SectionCard icon="lucide:receipt" color="primary" title="Invoices Awaiting Payment Approval">
							<Alert severity="info" sx={{ borderRadius: '12px' }}>
								<Typography variant="body2">
									{loadingPendingPayments ? (
										<Skeleton width={200} />
									) : (
										<>
											<strong>{pendingPayments?.count ?? 0}</strong> invoice{(pendingPayments?.count ?? 0) !== 1 ? 's' : ''} waiting for your payment approval.{' '}
											<Button size="small" onClick={() => navigate('/apps/purchases/invoices')} sx={{ p: 0, minWidth: 0, verticalAlign: 'baseline', fontWeight: 700 }}>
												Review now &rarr;
											</Button>
										</>
									)}
								</Typography>
							</Alert>
						</SectionCard>
					)}

					{canRecordPayment && !canApprovePayment && (
						<SectionCard icon="lucide:banknote" color="success" title="Payments Due">
							<Alert severity={outstandingPayments?.count ? 'warning' : 'success'} sx={{ borderRadius: '12px' }}>
								<Typography variant="body2">
									{loadingOutstanding ? (
										<Skeleton width={200} />
									) : outstandingPayments?.count ? (
										<>
											<strong>{outstandingPayments.count}</strong> invoice{outstandingPayments.count !== 1 ? 's' : ''} approved with outstanding balance.{' '}
											<Button size="small" onClick={() => navigate('/apps/accounting/approved-purchase-invoices')} sx={{ p: 0, minWidth: 0, verticalAlign: 'baseline', fontWeight: 700 }}>
												Record payments &rarr;
											</Button>
										</>
									) : (
										'All approved invoices have been paid. Nothing outstanding.'
									)}
								</Typography>
							</Alert>
						</SectionCard>
					)}
					</Box>
				</Box>
			}
		/>
	);
}

export default DashboardView;