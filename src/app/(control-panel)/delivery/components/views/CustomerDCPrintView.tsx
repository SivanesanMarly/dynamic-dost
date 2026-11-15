import { useRef, useState } from 'react';
import { useParams, Link } from 'react-router';
import {
	Button, ButtonGroup, ClickAwayListener, Grow,
	MenuItem, MenuList, Paper, Popper, Typography,
} from '@mui/material';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useCustomerDC } from '../../api/hooks/useDelivery';
import { useCompany } from 'src/app/(control-panel)/companies/api/hooks/useCompany';

// ── Print types ────────────────────────────────────────────────────────────

const DC_PRINT_TYPES = [
	{ key: 'original',  label: 'Original',          copyLabel: 'ORIGINAL',        isGatePass: false },
	{ key: 'duplicate', label: 'Duplicate',          copyLabel: 'DUPLICATE',       isGatePass: false },
	{ key: 'transport', label: 'Transport Copy',     copyLabel: 'TRANSPORT COPY',  isGatePass: false },
	{ key: 'driver',    label: 'Driver Copy',        copyLabel: 'DRIVER COPY',     isGatePass: false },
	{ key: 'gate_pass', label: 'Gate Pass',          copyLabel: 'GATE PASS',       isGatePass: true  },
] as const;

type DCPrintType = (typeof DC_PRINT_TYPES)[number]['key'];

function DCPrintTypeButton({ onPrint }: { onPrint: (type: DCPrintType) => void }) {
	const [open, setOpen]         = useState(false);
	const [selectedIdx, setIdx]   = useState(0);
	const anchorRef               = useRef<HTMLDivElement>(null);

	return (
		<>
			<ButtonGroup variant="contained" size="small" ref={anchorRef}>
				<Button
					onClick={() => onPrint(DC_PRINT_TYPES[selectedIdx].key)}
					startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}
				>
					{DC_PRINT_TYPES[selectedIdx].label}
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
									{DC_PRINT_TYPES.map((pt, idx) => (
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

// ── Shared cell styles ─────────────────────────────────────────────────────

const TD: React.CSSProperties  = { border: '1px solid #555', padding: '5px 8px' };
const TH: React.CSSProperties  = { border: '1px solid #555', padding: '5px 8px', background: '#f5f5f5', fontWeight: 700, fontSize: 11 };
const OUTER: React.CSSProperties = { border: '1px solid #555' };

// ── Component ──────────────────────────────────────────────────────────────

export default function CustomerDCPrintView() {
	const { dcId } = useParams() as { dcId: string };
	const { data: challan, isLoading, isError } = useCustomerDC(Number(dcId));
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);
	const printRef  = useRef<HTMLDivElement>(null);
	const [activePT, setActivePT] = useState<typeof DC_PRINT_TYPES[number]>(DC_PRINT_TYPES[0]);

	function handlePrint(type: DCPrintType) {
		const pt = DC_PRINT_TYPES.find(p => p.key === type)!;
		setActivePT(pt);
		requestAnimationFrame(() => {
			const style = document.createElement('style');
			style.textContent = `@media print { body > *:not(#dc-print-root) { display:none !important; } #dc-print-root { position:fixed; inset:0; background:white; z-index:9999; overflow:auto; padding:16px; } }`;
			document.head.appendChild(style);
			const root = document.createElement('div');
			root.id = 'dc-print-root';
			root.innerHTML = printRef.current?.innerHTML ?? '';
			document.body.appendChild(root);
			window.print();
			document.body.removeChild(root);
			document.head.removeChild(style);
		});
	}

	if (isLoading) return <FuseLoading />;

	if (isError || !challan) {
		return (
			<div className="flex h-full flex-col items-center justify-center">
				<Typography color="text.secondary" variant="h5">Delivery Challan not found.</Typography>
				<Button className="mt-6" component={Link} to="/apps/delivery/customer-dc" variant="outlined">Back</Button>
			</div>
		);
	}

	const addr       = company?.billing_address;
	const totalBoxes = challan.items.reduce((s, it) => s + (it.num_boxes ?? 0), 0);
	const totalQty   = challan.items.reduce((s, it) => s + Number(it.dc_quantity), 0);
	const isGatePass = activePT.isGatePass;

	// ── Shared signature footer ──────────────────────────────────────────────
	const SignatureRow = () => (
		<tr>
			<td colSpan={2} style={{ padding: 0 }}>
				<table style={{ width: '100%', borderCollapse: 'collapse' }}>
					<tbody>
						<tr>
							{[
								{ label: 'Received By',  name: '' },
								{ label: 'Prepared By',  name: challan.dispatched_by_name ?? challan.created_by_name ?? '' },
								{ label: 'Checked By',   name: '' },
							].map(({ label, name }) => (
								<td key={label} style={{ ...OUTER, width: '25%', textAlign: 'center', padding: '32px 8px 8px', verticalAlign: 'bottom' }}>
									{name && <div style={{ fontWeight: 600, marginBottom: 4 }}>{name}</div>}
									<div style={{ borderTop: '1px solid #777', paddingTop: 4, fontSize: 10, color: '#555' }}>{label}</div>
								</td>
							))}
							<td style={{ ...OUTER, width: '25%', textAlign: 'center', padding: '8px', verticalAlign: 'top' }}>
								<div style={{ fontWeight: 700, fontSize: 12, lineHeight: 1.4 }}>For {company?.name ?? '—'}</div>
								<div style={{ marginTop: 32, borderTop: '1px solid #777', paddingTop: 4, fontSize: 10, color: '#555' }}>Auth.Signatory</div>
							</td>
						</tr>
					</tbody>
				</table>
			</td>
		</tr>
	);

	return (
		<div style={{ minHeight: '100vh', background: '#F1F5F9', padding: '24px 16px' }} className="print:bg-white print:p-0">

			{/* ── Action bar ── */}
			<div className="print:hidden" style={{ maxWidth: 860, margin: '0 auto 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
				<Typography variant="h6" fontWeight={700}>{isGatePass ? 'Gate Pass' : 'Print Delivery'}</Typography>
				<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
					<Button component={Link} to="/apps/delivery/customer-dc" variant="outlined" size="small">← Back</Button>
					<DCPrintTypeButton onPrint={handlePrint} />
				</div>
			</div>

			{/* ── Document ── */}
			<div ref={printRef} style={{ maxWidth: 860, margin: '0 auto', background: 'white', padding: 16 }} className="print:max-w-none print:p-4">
				<table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #555', fontSize: 12, fontFamily: 'Arial, sans-serif', color: '#111' }}>
					<tbody>

						{/* Copy label */}
						<tr>
							<td colSpan={2} style={{ textAlign: 'right', padding: '2px 10px', fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', borderBottom: '1px solid #ccc' }}>
								{activePT.copyLabel}
							</td>
						</tr>

						{/* Title */}
						<tr>
							<td colSpan={2} style={{ textAlign: 'center', fontWeight: 700, fontSize: 15, padding: '8px 0', borderBottom: '1px solid #555' }}>
								{isGatePass ? 'Gate Pass' : 'Delivery'}
							</td>
						</tr>

						{/* FROM / TO */}
						<tr>
							<td style={{ ...OUTER, width: '50%', verticalAlign: 'top', padding: '8px 12px' }}>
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
								{isGatePass && challan.warehouse_name && (
									<div style={{ marginTop: 4 }}>Warehouse: <b>{challan.warehouse_name}</b></div>
								)}
							</td>
							<td style={{ ...OUTER, width: '50%', verticalAlign: 'top', padding: '8px 12px' }}>
								<div style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>TO:</div>
								<div style={{ fontWeight: 700, fontSize: 13 }}>{challan.customer_name}</div>
								{challan.delivery_address_text && (
									<div style={{ lineHeight: 1.6, marginTop: 3, whiteSpace: 'pre-line' }}>{challan.delivery_address_text}</div>
								)}
							</td>
						</tr>

						{/* ── GATE PASS layout ── */}
						{isGatePass ? (
							<>
								{/* Gate Pass No + Date */}
								<tr>
									<td style={{ ...OUTER, padding: '6px 12px', fontWeight: 700 }}>
										Gate Pass No: {challan.dc_number}
									</td>
									<td style={{ ...OUTER, padding: '6px 12px', textAlign: 'right', fontWeight: 700 }}>
										Date: {fmtDate(challan.dc_date)}
									</td>
								</tr>

								{/* Vehicle / Transport info */}
								<tr>
									<td style={{ ...OUTER, padding: '5px 12px', fontSize: 11 }}>
										<b>Vehicle / Transport:</b>&nbsp;{challan.transport_name ?? '—'}
									</td>
									<td style={{ ...OUTER, padding: '5px 12px', fontSize: 11 }}>
										<b>Driver:</b>&nbsp;{challan.driver_name ?? '—'}
										{challan.mbl_number && <>&ensp;<b>Mobile:</b>&nbsp;{challan.mbl_number}</>}
									</td>
								</tr>

								{/* Purpose row */}
								<tr>
									<td colSpan={2} style={{ ...OUTER, padding: '5px 12px', fontSize: 11 }}>
										<b>Purpose:</b>&nbsp;Delivery of goods to customer
										{challan.lr_number && <>&ensp;<b>LR No.:</b>&nbsp;{challan.lr_number}</>}
									</td>
								</tr>

								{/* Items */}
								<tr>
									<td colSpan={2} style={{ padding: 0 }}>
										<table style={{ width: '100%', borderCollapse: 'collapse' }}>
											<thead>
												<tr>
													<th style={{ ...TH, width: 32, textAlign: 'center' }}>#</th>
													<th style={{ ...TH, width: 130, textAlign: 'left' }}>Item Code</th>
													<th style={{ ...TH, textAlign: 'left' }}>Item Description</th>
													<th style={{ ...TH, width: 90, textAlign: 'right' }}>Quantity</th>
													<th style={{ ...TH, width: 70, textAlign: 'center' }}>UOM</th>
													<th style={{ ...TH, width: 80, textAlign: 'right' }}>Boxes</th>
												</tr>
											</thead>
											<tbody>
												{challan.items.map((item, i) => (
													<tr key={item.id ?? i}>
														<td style={{ ...TD, textAlign: 'center' }}>{i + 1}</td>
														<td style={{ ...TD }}>{item.customer_product_code || item.product_code || '—'}</td>
														<td style={{ ...TD, fontWeight: 600 }}>{item.product_name}</td>
														<td style={{ ...TD, textAlign: 'right', fontWeight: 700 }}>{Number(item.dc_quantity).toFixed(3)}</td>
														<td style={{ ...TD, textAlign: 'center' }}>{item.uom_code}</td>
														<td style={{ ...TD, textAlign: 'right' }}>{item.num_boxes ?? 0}</td>
													</tr>
												))}
											</tbody>
											<tfoot>
												<tr style={{ fontWeight: 700 }}>
													<td colSpan={3} style={{ ...TD, textAlign: 'center' }}>Total</td>
													<td style={{ ...TD, textAlign: 'right' }}>{totalQty.toFixed(3)}</td>
													<td style={{ ...TD }}></td>
													<td style={{ ...TD, textAlign: 'right' }}>{totalBoxes} Boxes</td>
												</tr>
											</tfoot>
										</table>
									</td>
								</tr>

								{/* Remarks */}
								<tr>
									<td colSpan={2} style={{ ...OUTER, padding: '5px 12px', fontSize: 11 }}>
										<b>Remarks:</b>&nbsp;{challan.remarks || '—'}
									</td>
								</tr>

								{/* Security signature */}
								<tr>
									<td colSpan={2} style={{ padding: 0 }}>
										<table style={{ width: '100%', borderCollapse: 'collapse' }}>
											<tbody>
												<tr>
													{[
														{ label: 'Prepared By',       name: challan.created_by_name ?? '' },
														{ label: 'Security In-Charge', name: '' },
														{ label: 'Dispatched By',      name: challan.dispatched_by_name ?? '' },
													].map(({ label, name }) => (
														<td key={label} style={{ ...OUTER, width: '25%', textAlign: 'center', padding: '32px 8px 8px', verticalAlign: 'bottom' }}>
															{name && <div style={{ fontWeight: 600, marginBottom: 4 }}>{name}</div>}
															<div style={{ borderTop: '1px solid #777', paddingTop: 4, fontSize: 10, color: '#555' }}>{label}</div>
														</td>
													))}
													<td style={{ ...OUTER, width: '25%', textAlign: 'center', padding: '8px', verticalAlign: 'top' }}>
														<div style={{ fontWeight: 700, fontSize: 12, lineHeight: 1.4 }}>For {company?.name ?? '—'}</div>
														<div style={{ marginTop: 32, borderTop: '1px solid #777', paddingTop: 4, fontSize: 10, color: '#555' }}>Auth.Signatory</div>
													</td>
												</tr>
											</tbody>
										</table>
									</td>
								</tr>
							</>
						) : (
							/* ── Standard Delivery layout ── */
							<>
								{/* DC Number + Date */}
								<tr>
									<td style={{ ...OUTER, padding: '6px 12px', fontWeight: 700 }}>
										Delivery No: {challan.dc_number}
									</td>
									<td style={{ ...OUTER, padding: '6px 12px', textAlign: 'right', fontWeight: 700 }}>
										Date: {fmtDate(challan.dc_date)}
									</td>
								</tr>

								{/* Items */}
								<tr>
									<td colSpan={2} style={{ padding: 0 }}>
										<table style={{ width: '100%', borderCollapse: 'collapse' }}>
											<thead>
												<tr>
													<th style={{ ...TH, width: 32, textAlign: 'center' }}>#</th>
													<th style={{ ...TH, width: 130, textAlign: 'left' }}>Item Code</th>
													<th style={{ ...TH, textAlign: 'left' }}>Item</th>
													<th style={{ ...TH, width: 80, textAlign: 'right' }}>Box No</th>
													<th style={{ ...TH, width: 130, textAlign: 'right' }}>Size/Qty</th>
													<th style={{ ...TH, width: 80, textAlign: 'right' }}>Gr.Weight</th>
													<th style={{ ...TH, width: 90, textAlign: 'right' }}>Total Qty</th>
												</tr>
											</thead>
											<tbody>
												{challan.items.map((item, i) => (
													<tr key={item.id ?? i}>
														<td style={{ ...TD, textAlign: 'center' }}>{i + 1}</td>
														<td style={{ ...TD }}>{item.customer_product_code || item.product_code || '—'}</td>
														<td style={{ ...TD, fontWeight: 600 }}>{item.product_name}</td>
														<td style={{ ...TD, textAlign: 'right' }}>{item.box_number ?? (item.num_boxes ?? '—')}</td>
														<td style={{ ...TD, textAlign: 'right' }}>{item.uom_code}={Number(item.dc_quantity).toFixed(3)},</td>
														<td style={{ ...TD, textAlign: 'right' }}>0</td>
														<td style={{ ...TD, textAlign: 'right', fontWeight: 700 }}>{Number(item.dc_quantity).toFixed(3)}</td>
													</tr>
												))}
											</tbody>
											<tfoot>
												<tr style={{ fontWeight: 700 }}>
													<td colSpan={3} style={{ ...TD, textAlign: 'center' }}>Total</td>
													<td style={{ ...TD, textAlign: 'right' }}>{totalBoxes} Boxes</td>
													<td style={{ ...TD }}></td>
													<td style={{ ...TD, textAlign: 'right' }}>0</td>
													<td style={{ ...TD, textAlign: 'right' }}>{totalQty.toFixed(3)}</td>
												</tr>
											</tfoot>
										</table>
									</td>
								</tr>

								{/* Transport */}
								{(challan.transport_name || challan.lr_number || challan.driver_name || challan.mbl_number) && (
									<tr>
										<td colSpan={2} style={{ ...OUTER, padding: '4px 12px', fontSize: 11 }}>
											{challan.transport_name && <span>Transport: <b>{challan.transport_name}</b>&ensp;</span>}
											{challan.lr_number     && <span>LR No.: <b>{challan.lr_number}</b>&ensp;</span>}
											{challan.driver_name   && <span>Driver: <b>{challan.driver_name}</b>&ensp;</span>}
											{challan.mbl_number    && <span>MBL: <b>{challan.mbl_number}</b></span>}
										</td>
									</tr>
								)}

								{/* Remarks */}
								{challan.remarks && (
									<tr>
										<td colSpan={2} style={{ ...OUTER, padding: '4px 12px', fontSize: 11 }}>
											Remarks: {challan.remarks}
										</td>
									</tr>
								)}

								<SignatureRow />
							</>
						)}

					</tbody>
				</table>
			</div>
		</div>
	);
}
