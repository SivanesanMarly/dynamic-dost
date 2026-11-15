import { useRef, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router';
import {
	Button, ButtonGroup, ClickAwayListener, Grow,
	MenuItem, MenuList, Paper, Popper, Typography,
} from '@mui/material';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useSalesInvoice } from '../../api/hooks/useSales';
import { useCompany } from 'src/app/(control-panel)/companies/api/hooks/useCompany';
import { convertToRupeesWords } from '@/utils/number_to_rupees';
import type { SalesInvoiceItem } from '../../api/types';

// ── Print types ────────────────────────────────────────────────────────────

const INV_PRINT_TYPES = [
	{ key: 'original',    label: 'Original for Customer',  copyLabel: 'ORIGINAL COPY FOR CUSTOMER', showAmounts: true,  showRemarks: true  },
	{ key: 'accounts',    label: 'Accounts Copy',           copyLabel: 'ACCOUNTS COPY',              showAmounts: true,  showRemarks: true  },
	{ key: 'transport',   label: 'Transport Invoice',       copyLabel: 'TRANSPORT COPY',             showAmounts: false, showRemarks: false },
	{ key: 'duplicate',   label: 'Duplicate',               copyLabel: 'DUPLICATE',                  showAmounts: true,  showRemarks: true  },
	{ key: 'pre_printed', label: 'Pre Printed Invoice',     copyLabel: 'PRE PRINTED INVOICE',        showAmounts: true,  showRemarks: true  },
] as const;

type InvPrintType = (typeof INV_PRINT_TYPES)[number]['key'];

function InvPrintTypeButton({ onPrint }: { onPrint: (type: InvPrintType) => void }) {
	const [open, setOpen]       = useState(false);
	const [selectedIdx, setIdx] = useState(0);
	const anchorRef             = useRef<HTMLDivElement>(null);

	return (
		<>
			<ButtonGroup variant="contained" size="small" ref={anchorRef}>
				<Button
					onClick={() => onPrint(INV_PRINT_TYPES[selectedIdx].key)}
					startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}
				>
					{INV_PRINT_TYPES[selectedIdx].label}
				</Button>
				<Button size="small" onClick={() => setOpen(o => !o)} sx={{ px: 0.5 }}>
					<FuseSvgIcon size={14}>lucide:chevron-down</FuseSvgIcon>
				</Button>
			</ButtonGroup>

			<Popper open={open} anchorEl={anchorRef.current} placement="bottom-end" transition disablePortal style={{ zIndex: 1300 }}>
				{({ TransitionProps }) => (
					<Grow {...TransitionProps}>
						<Paper elevation={8}>
							<ClickAwayListener onClickAway={() => setOpen(false)}>
								<MenuList dense>
									{INV_PRINT_TYPES.map((pt, idx) => (
										<MenuItem key={pt.key} selected={idx === selectedIdx}
											onClick={() => { setIdx(idx); setOpen(false); }}>
											{pt.label}
										</MenuItem>
									))}
								</MenuList>
							</ClickAwayListener>
						</Paper>
					</Grow>
				)}
			</Popper>
		</>
	);
}

// ── Helpers ────────────────────────────────────────────────────────────────

function fmtDate(d?: string | null) {
	if (!d) return '—';
	const [y, m, day] = d.split('-');
	return `${day}-${m}-${y}`;
}

function fmtNum(n: string | number | undefined, dec = 2) {
	return Number(n ?? 0).toFixed(dec);
}

// ── Shared styles ──────────────────────────────────────────────────────────

const TD: React.CSSProperties = { border: '1px solid #555', padding: '5px 8px' };
const TH: React.CSSProperties = { border: '1px solid #555', padding: '5px 8px', background: '#f5f5f5', fontWeight: 700, fontSize: 11 };
const OT: React.CSSProperties = { border: '1px solid #555' };

// ── Component ──────────────────────────────────────────────────────────────

export default function SalesInvoicePrintView() {
	const { invoiceId } = useParams() as { invoiceId: string };
	const [searchParams] = useSearchParams();
	const { data: invoice, isLoading, isError } = useSalesInvoice(Number(invoiceId));
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);
	const printRef = useRef<HTMLDivElement>(null);
	const [activePrintType, setActivePrintType] = useState<typeof INV_PRINT_TYPES[number]>(() => {
		const urlType = searchParams.get('type');
		return INV_PRINT_TYPES.find(p => p.key === urlType) ?? INV_PRINT_TYPES[0];
	});

	function handlePrint(type: InvPrintType) {
		const pt = INV_PRINT_TYPES.find(p => p.key === type)!;
		setActivePrintType(pt);
		requestAnimationFrame(() => {
			const style = document.createElement('style');
			style.textContent = `@media print { body > *:not(#inv-print-root) { display:none !important; } #inv-print-root { position:fixed; inset:0; background:white; z-index:9999; overflow:auto; padding:16px; } }`;
			document.head.appendChild(style);
			const root = document.createElement('div');
			root.id = 'inv-print-root';
			root.innerHTML = printRef.current?.innerHTML ?? '';
			document.body.appendChild(root);
			window.print();
			document.body.removeChild(root);
			document.head.removeChild(style);
		});
	}

	if (isLoading) return <FuseLoading />;

	if (isError || !invoice) {
		return (
			<div className="flex h-full flex-col items-center justify-center">
				<Typography color="text.secondary" variant="h5">Invoice not found.</Typography>
				<Button className="mt-6" component={Link} to="/apps/sales/invoices" variant="outlined">Back</Button>
			</div>
		);
	}

	const addr        = company?.billing_address;
	const subtotal    = parseFloat(invoice.subtotal    ?? '0');
	const taxTotal    = parseFloat(invoice.tax_total   ?? '0');
	const discount    = parseFloat(invoice.discount_amount ?? '0');
	const roundOff    = parseFloat(invoice.round_off   ?? '0');
	const grandTotal  = parseFloat(invoice.grand_total ?? '0');
	const finalAmount = grandTotal;

	// Collect unique customer PO numbers from items
	const customerPOs = [...new Set(invoice.items.map(it => it.customer_po_number).filter(Boolean))].join(', ');

	const { showAmounts, showRemarks } = activePrintType;

	return (
		<div style={{ minHeight: '100vh', background: '#F1F5F9', padding: '24px 16px' }} className="print:bg-white print:p-0">

			{/* ── Action bar ── */}
			<div className="print:hidden" style={{ maxWidth: 940, margin: '0 auto 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
				<Typography variant="h6" fontWeight={700}>Invoice Preview</Typography>
				<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
					<Button component={Link} to="/apps/sales/invoices" variant="outlined" size="small">← Back</Button>
					<InvPrintTypeButton onPrint={handlePrint} />
				</div>
			</div>

			{/* ── Document ── */}
			<div ref={printRef} style={{ maxWidth: 940, margin: '0 auto', background: 'white', padding: 16 }} className="print:max-w-none print:p-4">
				<table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #555', fontSize: 12, fontFamily: 'Arial, sans-serif', color: '#111' }}>
					<tbody>

						{/* Copy label */}
						<tr>
							<td colSpan={2} style={{ textAlign: 'right', padding: '2px 10px', fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', borderBottom: '1px solid #ccc' }}>
								{activePrintType.copyLabel}
							</td>
						</tr>

						{/* Title */}
						<tr>
							<td colSpan={2} style={{ textAlign: 'center', fontWeight: 700, fontSize: 15, padding: '8px 0', borderBottom: '1px solid #555' }}>
								{showAmounts ? 'Invoice' : 'Delivery Challan'}
							</td>
						</tr>

						{/* FROM / TO */}
						<tr>
							<td style={{ ...OT, width: '50%', verticalAlign: 'top', padding: '8px 12px' }}>
								<div style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>FROM:</div>
								<div style={{ fontWeight: 700, fontSize: 13 }}>{company?.name ?? '—'}</div>
								{addr && (
									<div style={{ lineHeight: 1.6, marginTop: 3 }}>
										{addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ''},&nbsp;
										{addr.city}, {addr.state}.{addr.postal_code}
										{addr.gst_no && <div>GST: {addr.gst_no}</div>}
									</div>
								)}
								{company?.gst_no && !addr?.gst_no && <div>GST: {company.gst_no}</div>}
							</td>
							<td style={{ ...OT, width: '50%', verticalAlign: 'top', padding: '8px 12px' }}>
								<div style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>TO:</div>
								<div style={{ fontWeight: 700, fontSize: 13 }}>{invoice.customer_name}</div>
								{invoice.customer_address && (
									<div style={{ lineHeight: 1.6, marginTop: 3, whiteSpace: 'pre-line' }}>{invoice.customer_address}</div>
								)}
								{invoice.customer_gstin && (
									<div style={{ marginTop: 3 }}>GST No: {invoice.customer_gstin}</div>
								)}
							</td>
						</tr>

						{/* Invoice No + Date */}
						<tr>
							<td style={{ ...OT, padding: '6px 12px', fontWeight: 700 }}>
								Invoice No &nbsp;:&nbsp; {invoice.invoice_number}
							</td>
							<td style={{ ...OT, padding: '6px 12px', textAlign: 'right', fontWeight: 700 }}>
								Date &nbsp;{fmtDate(invoice.invoice_date)}
							</td>
						</tr>

						{/* Items table */}
						<tr>
							<td colSpan={2} style={{ padding: 0 }}>
								<table style={{ width: '100%', borderCollapse: 'collapse' }}>
									<thead>
										<tr>
											<th style={{ ...TH, width: 32, textAlign: 'center' }}>Sno</th>
											<th style={{ ...TH, width: 100, textAlign: 'left' }}>Art No</th>
											<th style={{ ...TH, textAlign: 'left' }}>Item Name</th>
											<th style={{ ...TH, width: 70, textAlign: 'right' }}>Size</th>
											<th style={{ ...TH, width: 70, textAlign: 'right' }}>Qty</th>
											<th style={{ ...TH, width: 50, textAlign: 'right' }}>UOM</th>
											{showAmounts && <>
												<th style={{ ...TH, width: 80, textAlign: 'right' }}>Rate</th>
												<th style={{ ...TH, width: 90, textAlign: 'right' }}>Amount</th>
											</>}
										</tr>
									</thead>
									<tbody>
										{invoice.items.map((item: SalesInvoiceItem, i: number) => {
											const qty = parseFloat(item.quantity) || 0;
											const rate = parseFloat(item.rate) || 0;
											const disc = parseFloat(item.discount_percent) || 0;
											const lineAmt = qty * rate * (1 - disc / 100);
											return (
												<tr key={item.id ?? i}>
													<td style={{ ...TD, textAlign: 'center' }}>{i + 1}</td>
													<td style={{ ...TD }}>
														{item.customer_product_code || item.product_code || '—'}
													</td>
													<td style={{ ...TD, fontWeight: 600 }}>{item.product_name}</td>
													<td style={{ ...TD, textAlign: 'right' }}>{item.uom_code}</td>
													<td style={{ ...TD, textAlign: 'right' }}>{fmtNum(item.quantity, 3)}</td>
													<td style={{ ...TD, textAlign: 'right' }}>{item.uom_code}</td>
													{showAmounts && <>
														<td style={{ ...TD, textAlign: 'right' }}>{fmtNum(item.rate, 4)}</td>
														<td style={{ ...TD, textAlign: 'right' }}>{fmtNum(item.amount ?? String(lineAmt))}</td>
													</>}
												</tr>
											);
										})}
									</tbody>
									{showAmounts && (
										<tfoot>
											<tr style={{ fontWeight: 700 }}>
												<td colSpan={showAmounts ? 6 : 5} style={{ ...TD, textAlign: 'right' }}>
													Total Amount Before Tax &nbsp;:
												</td>
												<td style={{ ...TD, textAlign: 'right', fontWeight: 700 }}>
													{fmtNum(subtotal)}
												</td>
											</tr>
										</tfoot>
									)}
								</table>
							</td>
						</tr>

						{/* Bottom section: left info + right totals */}
						{showAmounts && (
							<tr>
								<td colSpan={2} style={{ padding: 0 }}>
									<table style={{ width: '100%', borderCollapse: 'collapse' }}>
										<tbody>
											<tr>
												{/* Left: PO / LR / Remarks */}
												<td style={{ ...OT, width: '55%', verticalAlign: 'top', padding: '8px 12px', fontSize: 11 }}>
													<div style={{ marginBottom: 4 }}>
														<b>Gross Weight:</b> 0.000
													</div>
													{customerPOs && (
														<div style={{ marginBottom: 4 }}>
															<b>Customer PO No.:</b> {customerPOs}
														</div>
													)}
													<div style={{ marginBottom: 4 }}>
														<b>Goods Sent through as per LR No.:</b>
													</div>
													{showRemarks && invoice.remarks && (
														<div style={{ marginBottom: 4 }}>
															<b>Remarks:</b> {invoice.remarks}
														</div>
													)}
													{invoice.posted_by_name && (
														<div>
															<b>Mkt.By:</b> {invoice.posted_by_name}
														</div>
													)}
												</td>
												{/* Right: Totals */}
												<td style={{ ...OT, width: '45%', verticalAlign: 'top', padding: 0 }}>
													<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
														<tbody>
															{taxTotal > 0 && (
																<tr>
																	<td style={{ ...TD, textAlign: 'left' }}>Tax Amount</td>
																	<td style={{ ...TD, textAlign: 'right' }}>{fmtNum(taxTotal)}</td>
																</tr>
															)}
															<tr>
																<td style={{ ...TD, textAlign: 'left' }}>Sub Total</td>
																<td style={{ ...TD, textAlign: 'right' }}>{fmtNum(subtotal + taxTotal)}</td>
															</tr>
															{discount > 0 && (
																<tr>
																	<td style={{ ...TD, textAlign: 'left' }}>Discount</td>
																	<td style={{ ...TD, textAlign: 'right' }}>({fmtNum(discount)})</td>
																</tr>
															)}
															{Math.abs(roundOff) > 0 && (
																<tr>
																	<td style={{ ...TD, textAlign: 'left' }}>Round Off {roundOff > 0 ? '(+)' : '(-)'}</td>
																	<td style={{ ...TD, textAlign: 'right' }}>{roundOff > 0 ? '+' : ''}{fmtNum(roundOff)}</td>
																</tr>
															)}
															<tr style={{ fontWeight: 700 }}>
																<td style={{ ...TD, textAlign: 'left' }}>Net Amount After Tax</td>
																<td style={{ ...TD, textAlign: 'right' }}>{finalAmount.toFixed(2)}</td>
															</tr>
														</tbody>
													</table>
												</td>
											</tr>
										</tbody>
									</table>
								</td>
							</tr>
						)}

						{/* Amount in words */}
						{showAmounts && (
							<tr>
								<td colSpan={2} style={{ ...OT, padding: '5px 12px', fontSize: 11 }}>
									<b>Amount in Words:</b>&nbsp;
									{convertToRupeesWords ? convertToRupeesWords(finalAmount) : `₹ ${finalAmount.toFixed(2)}`}
								</td>
							</tr>
						)}

						{/* Qty total for transport copy */}
						{!showAmounts && (
							<tr>
								<td colSpan={2} style={{ ...OT, padding: '5px 12px', textAlign: 'right', fontWeight: 700, fontSize: 11 }}>
									Total Qty:&nbsp;
									{invoice.items.reduce((s, it) => s + parseFloat(it.quantity), 0).toFixed(3)}
								</td>
							</tr>
						)}

						{/* Signature */}
						<tr>
							<td colSpan={2} style={{ padding: 0 }}>
								<table style={{ width: '100%', borderCollapse: 'collapse' }}>
									<tbody>
										<tr>
											{[
												{ label: 'Received By',  name: '' },
												{ label: 'Prepared By',  name: '' },
												{ label: 'Checked By',   name: '' },
											].map(({ label, name }) => (
												<td key={label} style={{ ...OT, width: '25%', textAlign: 'center', padding: '32px 8px 8px', verticalAlign: 'bottom' }}>
													{name && <div style={{ fontWeight: 600, marginBottom: 4 }}>{name}</div>}
													<div style={{ borderTop: '1px solid #777', paddingTop: 4, fontSize: 10, color: '#555' }}>{label}</div>
												</td>
											))}
											<td style={{ ...OT, width: '25%', textAlign: 'center', padding: '8px', verticalAlign: 'top' }}>
												<div style={{ fontWeight: 700, fontSize: 12, lineHeight: 1.4 }}>
													For {company?.name ?? '—'}
												</div>
												<div style={{ marginTop: 32, borderTop: '1px solid #777', paddingTop: 4, fontSize: 10, color: '#555' }}>
													Auth.Signatory
												</div>
											</td>
										</tr>
									</tbody>
								</table>
							</td>
						</tr>

					</tbody>
				</table>
			</div>
		</div>
	);
}
