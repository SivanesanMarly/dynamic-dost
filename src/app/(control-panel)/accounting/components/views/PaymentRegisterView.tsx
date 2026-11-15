'use client';

import { useMemo, useRef, useState } from 'react';
import {
	Autocomplete, Box, Button, Chip, Divider, Stack, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import type { Supplier } from '@/app/(control-panel)/suppliers/api/types';
import type { PurchasePayment } from '@/app/(control-panel)/purchases/api/types';
import { usePaymentRegister } from '../../api/hooks/usePaymentRegister';

const accent = ADMIN_ACCENTS.accounts;

function fmt(n: number | string | undefined): string {
	return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d?: string): string {
	if (!d) return '—';
	try {
		const [y, m, day] = d.split('-');
		return `${day}.${m}.${y}`;
	} catch {
		return d;
	}
}

function amountInWords(amount: number): string {
	const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
		'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
	const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
	function lt1000(n: number): string {
		if (n < 20) return ones[n];
		if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
		return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + lt1000(n % 100) : '');
	}
	const n = Math.round(amount);
	if (n === 0) return 'Zero Rupees Only';
	const crore = Math.floor(n / 10_000_000);
	const lakh = Math.floor((n % 10_000_000) / 100_000);
	const thousand = Math.floor((n % 100_000) / 1_000);
	const rest = n % 1_000;
	const parts: string[] = [];
	if (crore) parts.push(lt1000(crore) + ' Crore');
	if (lakh) parts.push(lt1000(lakh) + ' Lakh');
	if (thousand) parts.push(lt1000(thousand) + ' Thousand');
	if (rest) parts.push(lt1000(rest));
	return parts.join(' ') + ' Rupees Only';
}

const cell = (extra?: React.CSSProperties): React.CSSProperties => ({
	border: '1px solid #3333cc',
	padding: '4px 8px',
	...extra,
});

export default function PaymentRegisterView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [supplier, setSupplier] = useState<Supplier | null>(null);
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');
	const [billNo, setBillNo] = useState('');

	const printRef = useRef<HTMLDivElement>(null);
	const { data: suppliers = [] } = useSuppliers();

	const filters = {
		supplier: supplier?.id,
		date_from: dateFrom || undefined,
		date_to: dateTo || undefined,
		bill_no: billNo || undefined,
		page: pageIndex,
		page_size: pageSize
	};

	const { data, isLoading, refetch, isFetching } = usePaymentRegister(filters);
	const payments = data?.results ?? [];
	const totalCount = data?.count ?? 0;

	const totals = useMemo(() => {
		const totalGross = payments.reduce((s, p) => s + Number((p as any).invoice_detail?.grand_total || 0), 0);
		const totalTds = payments.reduce((s, p) => s + Number(p.tds_amount || 0), 0);
		const totalCash = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
		return { totalGross, totalTds, totalCash, totalNet: totalCash + totalTds };
	}, [payments]);

	const activeFilterCount =
		(supplier ? 1 : 0) + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0) + (billNo ? 1 : 0);

	function clearFilters() {
		setSupplier(null); setDateFrom(''); setDateTo(''); setBillNo(''); setPageIndex(0);
	}

	const columns = useMemo<MRT_ColumnDef<PurchasePayment>[]>(() => [
		{ id: 'sno', header: '#', size: 55, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{pageIndex * pageSize + row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'payment_date', header: 'Payment date', size: 140,
			Cell: ({ cell }) => fmtDate(cell.getValue<string>()) },
		{ accessorKey: 'reference_number', header: 'UTR / Reference', size: 170,
			Cell: ({ cell }) => cell.getValue<string>() || '—' },
		{ id: 'supplier_name', header: 'Supplier', size: 200,
			Cell: ({ row }) => (row.original as any).supplier_detail?.name ?? '—' },
		{ id: 'bill_no', header: 'Bill No', size: 140,
			Cell: ({ row }) => (row.original as any).invoice_detail?.invoice_number ?? '—' },
		{ id: 'bill_date', header: 'Bill date', size: 120,
			Cell: ({ row }) => fmtDate((row.original as any).invoice_detail?.invoice_date) },
		{ id: 'gross', header: 'Gross', size: 130,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" textAlign="right">
					₹ {fmt((row.original as any).invoice_detail?.grand_total)}
				</Typography>
			) },
		{ accessorKey: 'tds_amount', header: 'TDS', size: 120,
			Cell: ({ cell }) => (
				<Typography variant="body2" fontFamily="monospace" textAlign="right">
					₹ {fmt(cell.getValue<string>())}
				</Typography>
			) },
		{ accessorKey: 'amount', header: 'Net (cash)', size: 120,
			Cell: ({ cell }) => (
				<Typography variant="body2" fontFamily="monospace" textAlign="right">
					₹ {fmt(cell.getValue<string>())}
				</Typography>
			) },
		{ id: 'total', header: 'Total paid', size: 130,
			Cell: ({ row }) => {
				const total = Number(row.original.amount || 0) + Number(row.original.tds_amount || 0);
				return (
					<Typography variant="body2" fontFamily="monospace" fontWeight={700} textAlign="right">
						₹ {fmt(total)}
					</Typography>
				);
			} },
		{ accessorKey: 'payment_mode', header: 'Mode', size: 100,
			Cell: ({ cell }) => {
				const v = cell.getValue<string>();
				const color = v === 'bank' ? 'info' : v === 'cash' ? 'success' : 'warning';
				return <Chip label={v} size="small" color={color} sx={{ textTransform: 'capitalize' }} />;
			} },
	], [pageIndex, pageSize]);

	function handlePrint() {
		if (!printRef.current) return;
		const contents = printRef.current.innerHTML;
		const orig = document.body.innerHTML;
		document.body.innerHTML = `
			<style>
				body { font-family: 'Courier New', monospace; color: #00008B; font-size: 12px; padding: 24px; }
				table { border-collapse: collapse; width: 100%; }
				@media print { @page { margin: 15mm; size: A4 landscape; } }
			</style>
			${contents}`;
		window.print();
		document.body.innerHTML = orig;
		window.location.reload();
	}

	const companyInfo = (payments[0] as any)?.invoice_detail?.company;
	const billingAddr = companyInfo?.billing_address;

	const printDoc = (
		<div ref={printRef} style={{ fontFamily: "'Courier New', monospace", color: '#00008B', fontSize: 12, padding: 16 }}>
			<div style={{ textAlign: 'center', marginBottom: 16 }}>
				<div style={{ fontSize: 15, fontWeight: 700, textDecoration: 'underline', letterSpacing: 2 }}>PAYMENT REGISTER</div>
				{companyInfo && (<div style={{ marginTop: 4, fontSize: 14, fontWeight: 700 }}>{companyInfo.name}</div>)}
				{billingAddr && (
					<div style={{ fontSize: 11 }}>
						{[billingAddr.address_line1, billingAddr.city, billingAddr.state].filter(Boolean).join(', ')}
						{billingAddr.postal_code ? ` - ${billingAddr.postal_code}` : ''}
					</div>
				)}
				<div style={{ marginTop: 6, fontSize: 11 }}>
					{supplier ? `Supplier: ${supplier.name}` : 'All Suppliers'}
					{dateFrom && dateTo ? ` | Period: ${fmtDate(dateFrom)} to ${fmtDate(dateTo)}` :
						dateFrom ? ` | From: ${fmtDate(dateFrom)}` :
						dateTo ? ` | To: ${fmtDate(dateTo)}` : ''}
				</div>
			</div>
			<table>
				<thead>
					<tr style={{ background: '#E8E8FF' }}>
						{['SN', 'Date', 'UTR / Ref', 'Supplier', 'Bill No', 'Bill Date', 'Gross', 'TDS', 'Net (Cash)', 'Total Paid', 'Mode'].map((h, i) => (
							<th key={h} style={cell({ textAlign: i >= 6 && i <= 9 ? 'right' : 'left', whiteSpace: 'nowrap', fontSize: 11 })}>
								{h}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{payments.map((p, idx) => {
						const inv = (p as any).invoice_detail;
						const sup = (p as any).supplier_detail;
						const gross = Number(inv?.grand_total || 0);
						const tds = Number(p.tds_amount || 0);
						const cash = Number(p.amount || 0);
						const total = cash + tds;
						return (
							<tr key={p.id}>
								<td style={cell({ textAlign: 'center' })}>{idx + 1 + pageIndex * pageSize}</td>
								<td style={cell({ whiteSpace: 'nowrap' })}>{fmtDate(p.payment_date)}</td>
								<td style={cell()}>{p.reference_number || '—'}</td>
								<td style={cell()}>{sup?.name ?? '—'}</td>
								<td style={cell()}>{inv?.invoice_number ?? '—'}</td>
								<td style={cell({ textAlign: 'center', whiteSpace: 'nowrap' })}>{fmtDate(inv?.invoice_date)}</td>
								<td style={cell({ textAlign: 'right' })}>{fmt(gross)}</td>
								<td style={cell({ textAlign: 'right' })}>{fmt(tds)}</td>
								<td style={cell({ textAlign: 'right' })}>{fmt(cash)}</td>
								<td style={cell({ textAlign: 'right', fontWeight: 700 })}>{fmt(total)}</td>
								<td style={cell({ textTransform: 'capitalize' })}>{p.payment_mode}</td>
							</tr>
						);
					})}
					<tr style={{ background: '#E8E8FF', fontWeight: 700 }}>
						<td colSpan={6} style={cell({ textAlign: 'right' })}>TOTAL</td>
						<td style={cell({ textAlign: 'right' })}>{fmt(totals.totalGross)}</td>
						<td style={cell({ textAlign: 'right' })}>{fmt(totals.totalTds)}</td>
						<td style={cell({ textAlign: 'right' })}>{fmt(totals.totalCash)}</td>
						<td style={cell({ textAlign: 'right' })}>{fmt(totals.totalNet)}</td>
						<td style={cell()} />
					</tr>
				</tbody>
			</table>
			<div style={{ marginTop: 12, marginBottom: 24 }}>
				Total Amount in Words: {amountInWords(totals.totalNet).toUpperCase()}
			</div>
			{companyInfo && (<div style={{ textAlign: 'right', fontWeight: 700, marginTop: 32 }}>{companyInfo.name}</div>)}
		</div>
	);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))' }
				}}>
					<Autocomplete size="small" options={suppliers}
						getOptionLabel={(s: Supplier) => s.name}
						isOptionEqualToValue={(o, v) => o.id === v.id}
						value={supplier}
						onChange={(_, val) => { setSupplier(val); setPageIndex(0); }}
						renderInput={params => <TextField {...params} label="Supplier" />} />
					<TextField size="small" label="Date from" type="date" value={dateFrom}
						onChange={e => { setDateFrom(e.target.value); setPageIndex(0); }}
						InputLabelProps={{ shrink: true }} />
					<TextField size="small" label="Date to" type="date" value={dateTo}
						onChange={e => { setDateTo(e.target.value); setPageIndex(0); }}
						InputLabelProps={{ shrink: true }} />
					<TextField size="small" label="Bill No" value={billNo}
						onChange={e => { setBillNo(e.target.value); setPageIndex(0); }} />
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={clearFilters}
							startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
							sx={{ ml: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}>
							Clear filters ({activeFilterCount})
						</Button>
					</Stack>
				)}
			</Box>
			<Divider />
		</>
	);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:list"
			title="Payment Register"
			subtitle="All supplier payments with reference, TDS and totals"
			actions={
				<GradientButton accent={accent}
					onClick={handlePrint}
					disabled={payments.length === 0}
					startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}>
					Print
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			dense
			accent={accent}
			title="All payments"
			totalCount={totalCount}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={payments.length === 0}
			emptyIcon="lucide:list"
			emptyTitle={activeFilterCount > 0 ? 'No payments match your filters' : 'No payments yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different supplier, bill or date range.' : 'Payments recorded against invoices will appear here.'}
			kpis={
				<>
					<KpiTile icon="lucide:list" label="Records" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-dollar-sign" label="Gross" hint="On this page"
						value={`₹ ${fmt(totals.totalGross)}`} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:circle-minus" label="TDS" hint="On this page"
						value={`₹ ${fmt(totals.totalTds)}`} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check-big" label="Net paid" hint="On this page"
						value={`₹ ${fmt(totals.totalNet)}`} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex, onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); } }}
			desktop={
				<AdminDataTable<PurchasePayment> minTableWidth={1200} enableColumnPinning
					data={payments}
					columns={columns}
					muiTableBodyRowProps={{ sx: { '&:hover td': { bgcolor: 'action.hover' } } }}
				/>
			}
			mobile={
				<>
					{payments.map((p) => {
						const inv = (p as any).invoice_detail;
						const sup = (p as any).supplier_detail;
						const total = Number(p.amount || 0) + Number(p.tds_amount || 0);
						return (
							<MobileListItem key={p.id}
								leading={<TileAvatar label={sup?.name ?? 'S'} color={accent.solid} size={40} icon="lucide:receipt" />}
								ariaLabel={sup?.name}>
								<Typography noWrap sx={{ fontSize: 14, fontWeight: 700 }}>
									{sup?.name ?? '—'}
								</Typography>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
									{inv?.invoice_number ?? '—'} · {fmtDate(p.payment_date)} · {p.reference_number || '—'}
								</Typography>
								<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
									<Chip label={`Gross ₹ ${fmt(inv?.grand_total)}`} size="small" variant="outlined"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
									<Chip label={`TDS ₹ ${fmt(p.tds_amount)}`} size="small" variant="outlined"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
									<Chip label={`Net ₹ ${fmt(total)}`} size="small" color="success"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								</Stack>
							</MobileListItem>
						);
					})}
				</>
			}
		/>
	);

	return (
		<>
			<AdminPageCarded
				header={pageHeader}
				content={content}
				scroll={isMobile ? 'page' : 'content'}
			/>
			<Box sx={{ display: 'none' }}>{printDoc}</Box>
		</>
	);
}