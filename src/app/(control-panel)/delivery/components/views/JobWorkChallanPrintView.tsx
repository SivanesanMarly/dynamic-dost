import { useRef } from 'react';
import { useParams, Link } from 'react-router';
import { motion } from 'motion/react';
import { Button, Typography } from '@mui/material';
import FuseLoading from '@fuse/core/FuseLoading';
import { useJobWorkDC } from '../../api/hooks/useDelivery';
import { useCompany } from 'src/app/(control-panel)/companies/api/hooks/useCompany';

const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
	draft:              { label: 'Draft',               bg: '#F3F4F6', color: '#6B7280' },
	sent:               { label: 'Sent',                bg: '#FEF3C7', color: '#D97706' },
	partially_received: { label: 'Partially Received',  bg: '#DBEAFE', color: '#2563EB' },
	received:           { label: 'Received',            bg: '#D1FAE5', color: '#059669' },
	cancelled:          { label: 'Cancelled',           bg: '#FEE2E2', color: '#DC2626' },
};

function Label({ children }: { children: React.ReactNode }) {
	return (
		<p style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>
			{children}
		</p>
	);
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
	if (!value) return null;
	return (
		<div style={{ display: 'flex', gap: 12, alignItems: 'baseline', marginBottom: 3 }}>
			<span style={{ fontSize: 10, color: '#9CA3AF', minWidth: 110 }}>{label}</span>
			<span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{value}</span>
		</div>
	);
}

export default function JobWorkChallanPrintView() {
	const { jwcId } = useParams() as { jwcId: string };
	const { data: challan, isLoading, isError } = useJobWorkDC(Number(jwcId));
	const companyId = localStorage.getItem('company_id');
	const { data: company } = useCompany(companyId);
	const printRef = useRef<HTMLDivElement>(null);

	const handlePrint = () => {
		const style = document.createElement('style');
		style.textContent = `@media print { body > *:not(#jwc-print-root) { display: none !important; } #jwc-print-root { position: fixed; inset: 0; background: white; z-index: 9999; overflow: auto; } }`;
		document.head.appendChild(style);
		const root = document.createElement('div');
		root.id = 'jwc-print-root';
		root.innerHTML = printRef.current?.innerHTML ?? '';
		document.body.appendChild(root);
		window.print();
		document.body.removeChild(root);
		document.head.removeChild(style);
	};

	if (isLoading) return <FuseLoading />;

	if (isError || !challan) {
		return (
			<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
				className="flex h-full flex-col items-center justify-center">
				<Typography color="text.secondary" variant="h5">Job Work Challan not found.</Typography>
				<Button className="mt-6" component={Link} to="/apps/delivery/job-work" variant="outlined">
					Back to List
				</Button>
			</motion.div>
		);
	}

	const statusMeta = STATUS_META[challan.status ?? 'draft'] ?? STATUS_META.draft;
	const companyAddr = company?.billing_address;

	const totalSent = challan.items.reduce((s, it) => s + Number(it.quantity_sent), 0);
	const totalReceived = challan.items.reduce((s, it) => s + Number(it.quantity_received ?? 0), 0);
	const totalPending = totalSent - totalReceived;

	return (
		<div style={{ minHeight: '100vh', background: '#F1F5F9', padding: '32px 24px' }}
			className="print:bg-white print:p-0">

			{/* Action bar — hidden in print */}
			<div className="print:hidden" style={{ maxWidth: 860, margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
				<div>
					<p style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
						Job Work Challan
					</p>
					<p style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>{challan.dc_number}</p>
				</div>
				<div style={{ display: 'flex', gap: 8 }}>
					<Button component={Link} to="/apps/delivery/job-work" variant="outlined" size="small">
						← Back
					</Button>
					<Button variant="contained" size="small" onClick={handlePrint}>
						Print / Save PDF
					</Button>
				</div>
			</div>

			{/* Paper */}
			<motion.div
				ref={printRef}
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0, transition: { duration: 0.25 } }}
				style={{
					maxWidth: 860,
					margin: '0 auto',
					background: 'white',
					borderRadius: 12,
					boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
					fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
					color: '#111827',
					overflow: 'hidden',
				}}
				className="print:max-w-none print:rounded-none print:shadow-none"
			>
				{/* HEADER BAND */}
				<div style={{ padding: '28px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 24, borderBottom: '1px solid #F3F4F6' }}>
					{/* Left: company */}
					<div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
						<div style={{ width: 40, height: 40, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
							<img src="/assets/images/logo/logo.svg" alt="Logo" style={{ width: 26, height: 26, objectFit: 'contain' }} />
						</div>
						<div>
							<p style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', lineHeight: 1.2 }}>{company?.name ?? '—'}</p>
							{companyAddr && (
								<p style={{ fontSize: 11, color: '#6B7280', marginTop: 4, lineHeight: 1.7 }}>
									{companyAddr.address_line1}{companyAddr.address_line2 ? `, ${companyAddr.address_line2}` : ''}<br />
									{companyAddr.city}, {companyAddr.state} {companyAddr.postal_code}<br />
									{companyAddr.gst_no && <>GSTIN: {companyAddr.gst_no}</>}
								</p>
							)}
							{company?.gst_no && !companyAddr && (
								<p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>GSTIN: {company.gst_no}</p>
							)}
						</div>
					</div>
					{/* Right: document info */}
					<div style={{ textAlign: 'right', flexShrink: 0 }}>
						<p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#94A3B8' }}>
							Job Work Challan
						</p>
						<p style={{ fontSize: 22, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em', marginTop: 2 }}>
							{challan.dc_number}
						</p>
						<div style={{ display: 'inline-block', marginTop: 6, padding: '3px 10px', borderRadius: 20, background: statusMeta.bg, color: statusMeta.color, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
							{statusMeta.label.replace('_', ' ')}
						</div>
						<div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-end' }}>
							<InfoRow label="Date" value={challan.dc_date} />
							{challan.sent_at && <InfoRow label="Sent At" value={new Date(challan.sent_at).toLocaleDateString()} />}
						</div>
					</div>
				</div>

				{/* FROM / TO */}
				<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid #F3F4F6' }}>
					<div style={{ padding: '20px 40px', borderRight: '1px solid #F3F4F6' }}>
						<Label>From (Dispatch Point)</Label>
						<p style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 4 }}>{challan.warehouse_name}</p>
						{challan.department_name && <p style={{ fontSize: 12, color: '#6B7280' }}>Dept: {challan.department_name}</p>}
					</div>
					<div style={{ padding: '20px 40px' }}>
						<Label>To (Supplier / Job Worker)</Label>
						<p style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 4 }}>{challan.supplier_name}</p>
					</div>
				</div>

				{/* ITEMS TABLE */}
				<div style={{ padding: '24px 40px 0' }}>
					<p style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 12 }}>
						Materials Sent for Job Work
					</p>
					<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
						<thead>
							<tr style={{ borderBottom: '2px solid #E5E7EB' }}>
								{['#', 'Product Code', 'Product Name', 'UOM', 'Qty Sent', 'Qty Received', 'Pending', 'Remarks'].map((h, i) => (
									<th key={h} style={{ padding: '6px 8px 9px', fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9CA3AF', textAlign: i <= 2 ? 'left' : 'right', whiteSpace: 'nowrap' }}>
										{h}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{challan.items.map((item, i) => {
								const pending = Number(item.quantity_sent) - Number(item.quantity_received ?? 0);
								return (
									<tr key={item.id ?? i} style={{ borderBottom: '1px solid #F9FAFB' }}>
										<td style={{ padding: '10px 8px', textAlign: 'right', color: '#D1D5DB', fontSize: 11, width: 24 }}>{i + 1}</td>
										<td style={{ padding: '10px 8px', color: '#6B7280', fontSize: 11 }}>{item.product_code ?? '—'}</td>
										<td style={{ padding: '10px 8px', fontWeight: 600, color: '#111827' }}>{item.product_name ?? '—'}</td>
										<td style={{ padding: '10px 8px', textAlign: 'right', color: '#6B7280' }}>{item.uom_code}</td>
										<td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: '#111827' }}>{Number(item.quantity_sent).toFixed(3)}</td>
										<td style={{ padding: '10px 8px', textAlign: 'right', color: '#059669', fontWeight: 500 }}>{Number(item.quantity_received ?? 0).toFixed(3)}</td>
										<td style={{ padding: '10px 8px', textAlign: 'right', color: pending > 0 ? '#D97706' : '#9CA3AF', fontWeight: pending > 0 ? 600 : 400 }}>{pending.toFixed(3)}</td>
										<td style={{ padding: '10px 8px', textAlign: 'right', color: '#9CA3AF', fontSize: 11 }}>{item.remarks || '—'}</td>
									</tr>
								);
							})}
						</tbody>
					</table>
					{/* Summary row */}
					<div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '2px solid #E5E7EB', padding: '10px 8px', gap: 24 }}>
						<span style={{ fontSize: 11, color: '#6B7280' }}>Total Items: {challan.items.length}</span>
						<span style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>Total Sent: {totalSent.toFixed(3)}</span>
						<span style={{ fontSize: 12, fontWeight: 600, color: '#059669' }}>Received: {totalReceived.toFixed(3)}</span>
						<span style={{ fontSize: 12, fontWeight: 600, color: totalPending > 0 ? '#D97706' : '#9CA3AF' }}>Pending: {totalPending.toFixed(3)}</span>
					</div>
				</div>

				{/* TRANSPORT */}
				{(challan.transport_name || challan.lr_number || challan.driver_name || challan.mbl_number) && (
					<div style={{ borderTop: '1px solid #F3F4F6', padding: '16px 40px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
						{challan.transport_name && <div><Label>Transport</Label><p style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{challan.transport_name}</p></div>}
						{challan.driver_name && <div><Label>Driver</Label><p style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{challan.driver_name}</p></div>}
						{challan.lr_number && <div><Label>LR No.</Label><p style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{challan.lr_number}</p></div>}
						{challan.mbl_number && <div><Label>MBL No.</Label><p style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{challan.mbl_number}</p></div>}
					</div>
				)}

				{/* SENT INFO */}
				{(challan.sent_by_name || challan.sent_at) && (
					<div style={{ borderTop: '1px solid #F3F4F6', padding: '12px 40px', display: 'flex', gap: 32 }}>
						{challan.sent_by_name && <div><Label>Sent By</Label><p style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{challan.sent_by_name}</p></div>}
						{challan.sent_at && <div><Label>Sent At</Label><p style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{new Date(challan.sent_at).toLocaleString()}</p></div>}
					</div>
				)}

				{/* REMARKS */}
				{challan.remarks && (
					<div style={{ borderTop: '1px solid #F3F4F6', padding: '16px 40px' }}>
						<Label>Remarks</Label>
						<p style={{ fontSize: 12, color: '#4B5563', lineHeight: 1.6 }}>{challan.remarks}</p>
					</div>
				)}

				{/* SIGNATURE BLOCKS */}
				<div style={{ borderTop: '1px solid #E5E7EB', padding: '32px 40px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
					{['Prepared By', 'Sent By', "Receiver's Signature (Supplier)"].map(label => (
						<div key={label} style={{ textAlign: 'center' }}>
							<div style={{ height: 48, borderBottom: '1px solid #D1D5DB', marginBottom: 6 }} />
							<p style={{ fontSize: 10, color: '#9CA3AF', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{label}</p>
						</div>
					))}
				</div>

				{/* FOOTER */}
				<div style={{ background: '#0F172A', padding: '12px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
					<p style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.04em' }}>
						This is a computer-generated job work challan. Materials remain the property of {company?.name ?? 'our company'}.
					</p>
					<p style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>{challan.dc_number}</p>
				</div>
			</motion.div>
		</div>
	);
}
